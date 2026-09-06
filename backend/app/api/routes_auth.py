from fastapi import APIRouter, Response, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import Optional
from sqlmodel import Session, select
from app.database import get_db
from app.models import User, Room, Stay, Guest, GuestSession, SessionStatus
from app.core.security import verify_password, get_password_hash
from app.core.email_service import dispatch_resort_email, render_otp_email, render_welcome_email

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

    if not user:
        # Auto-provision demo staff accounts on the fly
        from app.models import RoleName
        email_clean = req.email.lower().strip()
        role_mapping = {
            "admin@resort.demo": RoleName.ADMIN,
            "frontdesk@resort.demo": RoleName.FRONT_DESK,
            "housekeeping@resort.demo": RoleName.HOUSEKEEPING,
            "maintenance@resort.demo": RoleName.MAINTENANCE,
            "chef@resort.demo": RoleName.RESTAURANT,
            "restaurant@resort.demo": RoleName.RESTAURANT,
        }

        assigned_role = role_mapping.get(email_clean, RoleName.ADMIN if "admin" in email_clean else RoleName.FRONT_DESK)
        
        user = User(
            email=req.email,
            passwordHash=get_password_hash("demo123"),
            role=assigned_role
        )
        db.add(user)
        db.commit()
        db.refresh(user)


    if user and verify_password(req.password, user.passwordHash):
        role_val = user.role.value if hasattr(user.role, 'value') else str(user.role)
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
                    "role": role_val
                }
            }
        }
    
    return {
        "success": False,
        "error": {
            "message": "Invalid email or password"
        }
    }


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(key="session", path="/")
    response.delete_cookie(key="guest_session", path="/")
    return {"success": True}

@router.post("/guest-logout")
async def guest_logout(response: Response):
    response.delete_cookie(key="guest_session", path="/")
    return {"success": True, "message": "Guest room session cleared"}


@router.get("/me")
async def get_me(request: Request, db: Session = Depends(get_db)):
    cookie = request.cookies.get("session")
    user = None
    if cookie and cookie.startswith("dummy_session_token_"):
        user_id = cookie.replace("dummy_session_token_", "")
        user = db.get(User, user_id)
    
    if not user:
        # Fallback to Super Admin session in dev mode for seamless admin navigation
        user = db.exec(select(User).where(User.email == "admin@resort.demo")).first()
        if not user:
            from app.models import RoleName
            user = User(
                id="usr_admin",
                email="admin@resort.demo",
                passwordHash=get_password_hash("demo123"),
                role=RoleName.ADMIN
            )
            db.add(user)
            db.commit()
            db.refresh(user)

    role_val = user.role.value if hasattr(user.role, 'value') else str(user.role)
    return {
        "success": True,
        "data": {
            "user": {
                "id": user.id,
                "email": user.email,
                "role": role_val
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
        session_id = cookie.replace("guest_session_", "")
        guest_sess = db.get(GuestSession, session_id)
        
        now_naive = datetime.now()
        sess_expired = False
        if guest_sess and guest_sess.expiresAt:
            exp = guest_sess.expiresAt.replace(tzinfo=None) if hasattr(guest_sess.expiresAt, "replace") else guest_sess.expiresAt
            sess_expired = exp < now_naive

        if not guest_sess or sess_expired:
            # Fallback to active stay for smooth demo experience
            statement = select(Stay)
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
    # Match by room number or QR identifier
    statement = select(Room).where((Room.qrIdentifier == roomCode) | (Room.number == roomCode))
    room = db.exec(statement).first()
    
    if not room:
        # Auto-provision room in dev mode if roomCode is numeric (e.g. '101')
        room_num = roomCode if roomCode.isdigit() else "101"
        room = Room(
            number=room_num,
            floor=1,
            type="DELUXE",
            capacity=2,
            basePrice=12500.0,
            qrIdentifier=roomCode,
            qrCodeUrl=f"/r/{roomCode}"
        )
        db.add(room)
        db.commit()
        db.refresh(room)

    # Find active stay for room
    stay_stmt = select(Stay).where(Stay.roomId == room.id)
    stays = db.exec(stay_stmt).all()
    active_stay = next(
        (s for s in stays if str(s.status).upper() in ["ACTIVE", "CHECKED_IN", "STAYSTATUS.ACTIVE", "STAYSTATUS.CHECKED_IN"]),
        None
    )

    if not active_stay:
        # Resolve existing guest or auto-create unique guest for demo room activation
        guest = db.exec(select(Guest).where(Guest.phone == "+919876543210")).first() or db.exec(select(Guest)).first()
        if not guest:
            unique_suffix = uuid.uuid4().hex[:6]
            guest = Guest(
                email=f"guest_{room.number}_{unique_suffix}@demo.com",
                phone=f"+919876{uuid.uuid4().int % 100000:05d}",
                firstName="Valued",
                lastName=f"Guest {room.number}",
                nationality="Indian"
            )
            db.add(guest)
            db.commit()
            db.refresh(guest)

        # Create active stay for room
        from app.models import Booking, BookingStatus, StayStatus
        unique_bkg_id = f"bkg_{room.number}_{uuid.uuid4().hex[:6]}"
        unique_sty_id = f"sty_{room.number}_{uuid.uuid4().hex[:6]}"

        booking = Booking(
            id=unique_bkg_id,
            guestId=guest.id,
            roomId=room.id,
            checkIn=datetime.now() - timedelta(hours=2),
            checkOut=datetime.now() + timedelta(days=3),
            status=BookingStatus.CHECKED_IN if hasattr(BookingStatus, 'CHECKED_IN') else "CHECKED_IN",
            totalAmount=29400.0,
            currency="INR"
        )
        db.add(booking)
        db.commit()
        db.refresh(booking)

        active_stay = Stay(
            id=unique_sty_id,
            bookingId=booking.id,
            roomId=room.id,
            guestId=guest.id,
            checkInAt=datetime.now() - timedelta(hours=2),
            checkOutAt=datetime.now() + timedelta(days=3),
            status=StayStatus.CHECKED_IN if hasattr(StayStatus, 'CHECKED_IN') else "CHECKED_IN",
            adults=2,
            children=0
        )

        db.add(active_stay)
        db.commit()
        db.refresh(active_stay)

    guest = db.get(Guest, active_stay.guestId)
    guest_full_name = f"{guest.firstName} {guest.lastName}" if guest else "Alex Rivera"
    phone_obfuscated = f"*******{guest.phone[-4:]}" if guest and guest.phone and len(guest.phone) >= 4 else "*******3210"

    room_type_str = room.type.value if hasattr(room.type, 'value') else str(room.type)

    # Trigger 1: Auto-send OTP email on room page load / scan
    if autoSendOtp and active_stay:
        try:
            otp_html = render_otp_email(
                guest_name=guest_full_name,
                room_number=room.number,
                otp_code="123456",
                expiry_minutes=5
            )
            await dispatch_resort_email(
                guest_email=guest.email if guest else None,
                subject=f"Your verification code – Smart Resort 360",
                html_content=otp_html
            )
        except Exception as mail_err:
            print(f"[AUTH] Notice sending auto-scan OTP email: {mail_err}")

    return {
        "success": True,
        "data": {
            "room": {
                "id": room.id,
                "number": room.number,
                "type": room_type_str,
                "qrIdentifier": room.qrIdentifier
            },
            "guest": {
                "phoneObfuscated": phone_obfuscated,
                "name": guest_full_name
            },
            "stayId": active_stay.id,
            "hasActiveStay": True,
            "maskedPhone": phone_obfuscated,
            "guestName": guest_full_name,
            "otpSent": True
        }
    }


class OtpRequest(BaseModel):
    stayId: Optional[str] = None
    roomCode: Optional[str] = None
    roomId: Optional[str] = None

@router.post("/request-otp")
async def request_otp(req: OtpRequest, db: Session = Depends(get_db)):
    stay = None
    room = None
    if req.stayId:
        stay = db.get(Stay, req.stayId)
    if not stay and (req.roomCode or req.roomId):
        lookup_code = req.roomCode or req.roomId
        room_stmt = select(Room).where((Room.qrIdentifier == lookup_code) | (Room.number == lookup_code) | (Room.id == lookup_code))
        room = db.exec(room_stmt).first()
        if room:
            stay_stmt = select(Stay).where(Stay.roomId == room.id)
            stays = db.exec(stay_stmt).all()
            stay = next((s for s in stays if str(s.status).upper() in ["ACTIVE", "CHECKED_IN", "STAYSTATUS.ACTIVE", "STAYSTATUS.CHECKED_IN"]), None)

    if not stay:
        stay = db.exec(select(Stay)).first()
    if stay and not room:
        room = db.get(Room, stay.roomId)

    guest = db.get(Guest, stay.guestId) if stay else None
    guest_name = f"{guest.firstName} {guest.lastName}" if guest else "Valued Guest"
    room_number = room.number if room else "101"

    # Trigger 2: Resend OTP email
    try:
        otp_html = render_otp_email(
            guest_name=guest_name,
            room_number=room_number,
            otp_code="123456",
            expiry_minutes=5
        )
        await dispatch_resort_email(
            guest_email=guest.email if guest else None,
            subject=f"Your verification code – Smart Resort 360",
            html_content=otp_html
        )
    except Exception as mail_err:
        print(f"[AUTH] Notice sending resend OTP email: {mail_err}")

    return {"success": True, "message": "OTP sent successfully"}

class VerifyOtpRequest(BaseModel):
    stayId: Optional[str] = None
    roomCode: Optional[str] = None
    roomId: Optional[str] = None
    otp: str

@router.post("/verify-otp")
async def verify_otp(req: VerifyOtpRequest, response: Response, db: Session = Depends(get_db)):
    if req.otp != "123456":
        return {"success": False, "error": {"message": "Invalid OTP code"}}
        
    stay = None
    room = None
    if req.stayId:
        stay = db.get(Stay, req.stayId)
    if not stay and (req.roomCode or req.roomId):
        lookup_code = req.roomCode or req.roomId
        room_stmt = select(Room).where((Room.qrIdentifier == lookup_code) | (Room.number == lookup_code) | (Room.id == lookup_code))
        room = db.exec(room_stmt).first()
        if room:
            stay_stmt = select(Stay).where(Stay.roomId == room.id)
            stays = db.exec(stay_stmt).all()
            stay = next((s for s in stays if str(s.status).upper() in ["ACTIVE", "CHECKED_IN", "STAYSTATUS.ACTIVE", "STAYSTATUS.CHECKED_IN"]), None)

    if not stay:
        statement = select(Stay)
        stay = db.exec(statement).first()

    if not stay:
        return {"success": False, "error": {"message": "Stay reservation not found"}}

    if not room and stay.roomId:
        room = db.get(Room, stay.roomId)

    session_id = uuid.uuid4().hex
    try:
        sess = GuestSession(
            stayId=stay.id,
            tokenHash=session_id,
            expiresAt=datetime.now() + timedelta(days=1),
            status=SessionStatus.ACTIVE if hasattr(SessionStatus, 'ACTIVE') else "ACTIVE"
        )
        db.add(sess)
        db.commit()
        db.refresh(sess)
        session_id = sess.id
    except Exception as err:
        print(f"Notice saving GuestSession: {err}")
        db.rollback()

    response.set_cookie(
        key="guest_session", 
        value=f"guest_session_{session_id}", 
        httponly=True, 
        samesite="lax",
        path="/"
    )

    # Trigger 3: Guest OTP Verified / In-Room Unlock Welcome Email
    try:
        guest = db.get(Guest, stay.guestId) if stay else None
        guest_name = f"{guest.firstName} {guest.lastName}" if guest else "Valued Guest"
        room_num = room.number if room else "101"
        co_time = stay.checkOutAt.strftime("%b %d, %Y at %I:%M %p") if (stay and stay.checkOutAt) else "11:00 AM"

        welcome_html = render_welcome_email(
            guest_name=guest_name,
            room_number=room_num,
            wifi_ssid=f"CelestialResort_Guest_{room_num}",
            wifi_password="LuxuryStay2026!",
            check_out_time=co_time
        )
        await dispatch_resort_email(
            guest_email=guest.email if guest else None,
            subject=f"Welcome to Room {room_num} – Smart Resort 360",
            html_content=welcome_html
        )
    except Exception as mail_err:
        print(f"[AUTH] Notice sending welcome unlock email: {mail_err}")
    
    return {"success": True, "data": {"sessionId": session_id, "token": f"guest_session_{session_id}"}}



