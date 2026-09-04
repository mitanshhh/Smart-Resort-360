from fastapi import APIRouter, Response, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import Optional
from sqlmodel import Session, select
from app.database import get_db
from app.models import User, Room, Stay, Guest, GuestSession, StaffProfile
from app.core.security import verify_password
import uuid
from datetime import datetime, timedelta, timezone

router = APIRouter()

class LoginRequest(BaseModel):
    email: str
    password: str

@router.post("/login")
async def login(req: LoginRequest, response: Response, db: Session = Depends(get_db)):
    statement = select(User).where(User.email == req.email)
    user = db.exec(statement).first()

    if user and verify_password(req.password, user.passwordHash):
        # Set a dummy cookie so frontend middleware thinks we are authenticated
        response.set_cookie(
            key="session", 
            value=f"dummy_session_token_{user.id}", 
            httponly=True, 
            samesite="lax",
            path="/"
        )
        
        profile = db.exec(select(StaffProfile).where(StaffProfile.userId == user.id)).first()
        role_str = user.role.value if hasattr(user.role, "value") else str(user.role)

        return {
            "success": True,
            "data": {
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "role": role_str,
                    "name": profile.name if profile else user.email.split("@")[0],
                    "department": profile.department if profile else "Operations",
                    "phone": profile.phone if profile else None,
                }
            }
        }
    
    return {
        "success": False,
        "error": {
            "message": "Invalid credentials"
        }
    }

@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(key="session", path="/")
    return {"success": True}

@router.get("/me")
async def get_me(request: Request, db: Session = Depends(get_db)):
    cookie = request.cookies.get("session")
    if not cookie or not cookie.startswith("dummy_session_token_"):
        return {"success": False, "error": {"message": "Unauthorized"}}
    
    user_id = cookie.replace("dummy_session_token_", "")
    user = db.get(User, user_id)
    if not user:
        return {"success": False, "error": {"message": "User not found"}}

    profile = db.exec(select(StaffProfile).where(StaffProfile.userId == user.id)).first()
    role_str = user.role.value if hasattr(user.role, "value") else str(user.role)

    return {
        "success": True,
        "data": {
            "user": {
                "id": user.id,
                "email": user.email,
                "role": role_str,
                "name": profile.name if profile else user.email.split("@")[0],
                "department": profile.department if profile else "Operations",
                "phone": profile.phone if profile else None,
            }
        }
    }

@router.get("/session")
async def get_session(request: Request, type: str = "staff", db: Session = Depends(get_db)):
    if type == "guest":
        cookie = request.cookies.get("guest_session")
        session_id = None
        if cookie and cookie.startswith("guest_session_"):
            session_id = cookie.replace("guest_session_", "")
        elif cookie:
            session_id = cookie

        if not session_id:
            session_id = request.headers.get("x-guest-session")

        if not session_id:
            return {"success": False, "error": {"message": "No active guest session found"}}

        guest_sess = db.get(GuestSession, session_id)
        if not guest_sess:
            guest_sess = db.exec(select(GuestSession).where(GuestSession.tokenHash == session_id)).first()

        if not guest_sess:
            return {"success": False, "error": {"message": "Invalid or expired guest session"}}

        # Check session expiry
        now = datetime.now(timezone.utc)
        exp = guest_sess.expiresAt
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < now:
            return {"success": False, "error": {"message": "Guest session has expired"}}

        stay = db.get(Stay, guest_sess.stayId)
        if not stay:
            return {"success": False, "error": {"message": "No active stay associated with session"}}

        room = db.get(Room, stay.roomId)
        target_room_code = request.query_params.get("roomCode") or request.query_params.get("room") or request.headers.get("x-room-code")
        if target_room_code and room:
            clean_code = str(target_room_code).strip().replace("room_", "").replace("Room ", "")
            if clean_code != room.number and clean_code != room.qrIdentifier:
                return {
                    "success": False,
                    "error": {
                        "message": f"Room mismatch: Your authenticated session is for Room {room.number}.",
                        "code": "ROOM_MISMATCH",
                        "actualRoom": room.number
                    }
                }
        
        guest = db.get(Guest, stay.guestId)
        return {
            "success": True,
            "data": {
                "stay": {
                    "id": stay.id,
                    "roomNumber": room.number if room else "Unknown",
                    "roomType": room.type.value if (room and hasattr(room.type, "value")) else (str(room.type) if room else "DELUXE"),
                    "checkIn": stay.checkInAt or stay.createdAt,
                    "checkOut": stay.checkOutAt or stay.createdAt,
                    "status": stay.status.value if hasattr(stay.status, "value") else str(stay.status),
                },
                "guest": {
                    "id": guest.id if guest else None,
                    "firstName": guest.firstName if guest else "Valued",
                    "lastName": guest.lastName if guest else "Guest",
                    "name": f"{guest.firstName} {guest.lastName}" if guest else "Guest"
                },
                "resort": {
                    "name": "Celestial Resort & Spa",
                    "wifiSsid": "CelestialResort_5G",
                    "wifiPassword": "WelcomeGuest2024"
                }
            }
        }
    
    # Default to staff session logic
    return await get_me(request, db)

@router.get("/room-info")
async def get_room_info(roomCode: str, autoSendOtp: bool = False, db: Session = Depends(get_db)):
    clean_code = str(roomCode).strip().replace("room_", "").replace("Room ", "")
    # Find room by qrIdentifier first, then fall back to room number
    statement = select(Room).where(Room.qrIdentifier == clean_code)
    room = db.exec(statement).first()
    if not room:
        statement = select(Room).where(Room.number == clean_code)
        room = db.exec(statement).first()
    if not room:
        # Also try raw roomCode
        room = db.exec(select(Room).where(Room.qrIdentifier == roomCode)).first()
    if not room:
        return {"success": False, "error": {"message": f"Room {roomCode} not found in resort inventory"}}

    statement = select(Stay).where(Stay.roomId == room.id).where(Stay.status.in_(["ACTIVE", "CHECKED_IN"]))
    stay = db.exec(statement).first()

    if not stay:
        return {
            "success": True,
            "data": {
                "room": {"id": room.id, "number": room.number, "type": room.type, "qrIdentifier": room.qrIdentifier},
                "hasActiveStay": False,
            }
        }

    guest = db.get(Guest, stay.guestId)
    masked_phone = f"*******{guest.phone[-4:]}" if guest and guest.phone else "*******1234"
    guest_name = f"{guest.firstName} {guest.lastName}" if guest else "Valued Guest"

    # Auto-send OTP if requested (hardcoded 123456 for demo)
    otp_sent = autoSendOtp

    return {
        "success": True,
        "data": {
            "room": {"id": room.id, "number": room.number, "type": room.type, "qrIdentifier": room.qrIdentifier},
            "hasActiveStay": True,
            "maskedPhone": masked_phone,
            "guestName": guest_name,
            "stayId": stay.id,
            "otpSent": otp_sent,
        }
    }

class OtpRequest(BaseModel):
    stayId: Optional[str] = None
    roomCode: Optional[str] = None
    roomId: Optional[str] = None

@router.post("/request-otp")
async def request_otp(req: OtpRequest, db: Session = Depends(get_db)):
    # Resolve stayId from roomCode/roomId if not provided directly
    stay_id = req.stayId
    if not stay_id and (req.roomCode or req.roomId):
        room = None
        if req.roomId:
            room = db.get(Room, req.roomId)
        if not room and req.roomCode:
            room = db.exec(select(Room).where(Room.qrIdentifier == req.roomCode)).first()
        if not room and req.roomCode:
            room = db.exec(select(Room).where(Room.number == req.roomCode)).first()
        if room:
            stay = db.exec(select(Stay).where(Stay.roomId == room.id).where(Stay.status.in_(["ACTIVE", "CHECKED_IN"]))).first()
            if stay:
                stay_id = stay.id
    # In a real app, generate OTP and send via SMS
    # For demo, OTP is always 123456
    return {"success": True, "message": "OTP sent successfully", "data": {"stayId": stay_id}}

class VerifyOtpRequest(BaseModel):
    stayId: Optional[str] = None
    roomCode: Optional[str] = None
    roomId: Optional[str] = None
    otp: str

@router.post("/verify-otp")
async def verify_otp(req: VerifyOtpRequest, response: Response, db: Session = Depends(get_db)):
    if req.otp != "123456":
        return {"success": False, "error": {"message": "Invalid OTP code. Demo code is 123456"}}

    # Resolve stayId from roomCode/roomId if not provided directly
    stay_id = req.stayId
    if not stay_id and (req.roomCode or req.roomId):
        room = None
        if req.roomId:
            room = db.get(Room, req.roomId)
        if not room and req.roomCode:
            room = db.exec(select(Room).where(Room.qrIdentifier == req.roomCode)).first()
        if not room and req.roomCode:
            room = db.exec(select(Room).where(Room.number == req.roomCode)).first()
        if room:
            stay = db.exec(select(Stay).where(Stay.roomId == room.id).where(Stay.status.in_(["ACTIVE", "CHECKED_IN"]))).first()
            if stay:
                stay_id = stay.id

    if not stay_id:
        return {"success": False, "error": {"message": "Could not resolve active stay for this room"}}

    # Create guest session
    sess = GuestSession(
        stayId=stay_id,
        tokenHash=uuid.uuid4().hex,
        expiresAt=datetime.now(timezone.utc) + timedelta(days=1)
    )
    db.add(sess)
    db.commit()
    db.refresh(sess)

    response.set_cookie(
        key="guest_session",
        value=f"guest_session_{sess.id}",
        httponly=True,
        samesite="lax",
        path="/"
    )

    resolved_room_num = room.number if room else None
    return {
        "success": True, 
        "data": {
            "sessionId": sess.id,
            "stayId": stay_id,
            "roomNumber": resolved_room_num,
            "token": sess.id
        }
    }
