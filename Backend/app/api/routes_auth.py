from fastapi import APIRouter, Response, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import Optional
from sqlmodel import Session, select
from app.database import get_db
from app.models import User, Room, Stay, Guest, GuestSession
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
        
        return {
            "success": True,
            "data": {
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "role": user.role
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

    return {
        "success": True,
        "data": {
            "user": {
                "id": user.id,
                "email": user.email,
                "role": user.role
            }
        }
    }

@router.get("/session")
async def get_session(request: Request, type: str = "staff", db: Session = Depends(get_db)):
    if type == "guest":
        cookie = request.cookies.get("guest_session")
        if not cookie:
             return {"success": False, "error": {"message": "No active guest session"}}
        
        # In a real app we lookup the GuestSession, here we mock it by returning the first active stay
        # Wait, let's actually look up the GuestSession!
        session_id = cookie.replace("guest_session_", "")
        guest_sess = db.get(GuestSession, session_id)
        if not guest_sess or guest_sess.expiresAt < datetime.now(timezone.utc):
            # Fallback to mock for testing if no session found but requested
            statement = select(Stay).where(Stay.status == "ACTIVE")
            stay = db.exec(statement).first()
        else:
            stay = db.get(Stay, guest_sess.stayId)

        if not stay:
            return {"success": False, "error": {"message": "No active guest session"}}
        
        room = db.get(Room, stay.roomId)
        guest = db.get(Guest, stay.guestId)
        return {
            "success": True,
            "data": {
                "stay": {
                    "id": stay.id,
                    "roomNumber": room.number if room else "Unknown",
                    "checkIn": stay.checkInAt or stay.createdAt,
                    "checkOut": stay.checkOutAt or stay.createdAt,
                },
                "guest": {
                    "id": guest.id if guest else None,
                    "name": f"{guest.firstName} {guest.lastName}" if guest else "Guest"
                },
                "resort": {
                    "name": "Celestial Resort"
                }
            }
        }
    
    # Default to staff session logic
    return await get_me(request, db)

@router.get("/room-info")
async def get_room_info(roomCode: str, autoSendOtp: bool = False, db: Session = Depends(get_db)):
    # Find room by qrIdentifier
    statement = select(Room).where(Room.qrIdentifier == roomCode)
    room = db.exec(statement).first()
    if not room:
        return {"success": False, "error": {"message": "Invalid room code"}}
        
    statement = select(Stay).where(Stay.roomId == room.id).where(Stay.status == "ACTIVE")
    stay = db.exec(statement).first()
    if not stay:
        return {"success": False, "error": {"message": "Room is not currently occupied"}}
        
    guest = db.get(Guest, stay.guestId)
    
    return {
        "success": True,
        "data": {
            "room": {
                "id": room.id,
                "number": room.number
            },
            "guest": {
                # Obfuscate phone number
                "phoneObfuscated": f"*******{guest.phone[-4:]}" if guest and guest.phone else "*******1234"
            },
            "stayId": stay.id
        }
    }

class OtpRequest(BaseModel):
    stayId: str

@router.post("/request-otp")
async def request_otp(req: OtpRequest):
    # In a real app, generate OTP and send via SMS
    # For now, we hardcode 123456
    return {"success": True, "message": "OTP sent successfully"}

class VerifyOtpRequest(BaseModel):
    stayId: str
    otp: str

@router.post("/verify-otp")
async def verify_otp(req: VerifyOtpRequest, response: Response, db: Session = Depends(get_db)):
    if req.otp != "123456":
        return {"success": False, "error": {"message": "Invalid OTP code"}}
        
    # Create guest session
    sess = GuestSession(
        stayId=req.stayId,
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
    
    return {"success": True, "data": {"sessionId": sess.id}}
