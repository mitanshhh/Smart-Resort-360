from fastapi import APIRouter, Depends, Request, HTTPException
from typing import Optional
from sqlmodel import Session, select
from pydantic import BaseModel
from app.database import get_db
from app.models import Stay, Room, ServiceRequest, Guest, GuestSession, StayStatus, Booking, BookingStatus, RoomStatus
from datetime import datetime, timedelta

router = APIRouter()

def get_current_guest_stay(request: Request, db: Session = Depends(get_db)) -> Stay:
    # 1. Check explicit roomCode / room in query params or headers for dedicated multi-room tabs
    room_param = request.query_params.get("roomCode") or request.query_params.get("room") or request.headers.get("x-room-code")
    if room_param:
        clean_code = str(room_param).strip().replace("room_", "").replace("Room ", "")
        room = db.exec(select(Room).where(Room.number == clean_code)).first()
        if not room:
            room = db.exec(select(Room).where(Room.qrIdentifier == clean_code)).first()
        if room:
            stay = db.exec(
                select(Stay)
                .where(Stay.roomId == room.id)
                .where(Stay.status.in_(["ACTIVE", "CHECKED_IN", StayStatus.ACTIVE, StayStatus.CHECKED_IN]))
            ).first()
            if stay:
                return stay
            # Auto-provision active stay if none exists for this room
            guest = db.exec(select(Guest)).first()
            now = datetime.utcnow()
            booking = Booking(
                guestId=guest.id,
                roomId=room.id,
                checkIn=now,
                checkOut=now + timedelta(days=4),
                status=BookingStatus.CHECKED_IN,
                totalAmount=room.basePrice * 4,
                source="AUTO_GUEST"
            )
            db.add(booking)
            db.commit()
            db.refresh(booking)

            stay = Stay(
                bookingId=booking.id,
                roomId=room.id,
                guestId=guest.id,
                checkInAt=now,
                status=StayStatus.ACTIVE
            )
            room.status = RoomStatus.OCCUPIED
            db.add(stay)
            db.add(room)
            db.commit()
            db.refresh(stay)
            return stay

    # 2. Read the guest_session cookie set by verify-otp
    cookie = request.cookies.get("guest_session")
    if cookie and cookie.startswith("guest_session_"):
        session_id = cookie.replace("guest_session_", "")
        guest_sess = db.get(GuestSession, session_id)
        if guest_sess and guest_sess.expiresAt > datetime.utcnow():
            stay = db.get(Stay, guest_sess.stayId)
            if stay:
                return stay

    # 3. Fallback: pick first ACTIVE/CHECKED_IN stay (for dev/demo)
    stay = db.exec(select(Stay).where(Stay.status.in_(["ACTIVE", "CHECKED_IN"]))).first()
    if not stay:
        raise HTTPException(status_code=401, detail="No active guest session found")
    return stay

@router.get("/stay")
async def get_stay(stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    room = db.get(Room, stay.roomId)
    guest = db.get(Guest, stay.guestId)
    return {
        "success": True,
        "data": {
            "stay": {
                "id": stay.id,
                "checkInAt": stay.checkInAt,
                "checkOutAt": stay.checkOutAt,
            },
            "room": {
                "number": room.number if room else "Unknown",
                "type": room.type if room else "STANDARD",
            },
            "guest": {
                "id": guest.id if guest else None,
                "firstName": guest.firstName if guest else "Valued",
                "lastName": guest.lastName if guest else "Guest",
            },
            "resort": {
                "name": "Celestial Resort",
                "wifiSsid": "CelestialResort_5G",
                "wifiPassword": "WelcomeGuest2024"
            }
        }
    }

@router.get("/requests")
async def get_guest_requests(stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    statement = select(ServiceRequest).where(ServiceRequest.stayId == stay.id).order_by(ServiceRequest.createdAt.desc())
    requests = db.exec(statement).all()
    
    return {
        "success": True,
        "data": {
            "requests": [
                {
                    "id": req.id,
                    "type": req.type,
                    "status": req.status,
                    "priority": req.priority,
                    "description": req.description,
                    "createdAt": req.createdAt
                } for req in requests
            ]
        }
    }

class CreateRequest(BaseModel):
    type: str
    description: str
    priority: Optional[str] = "NORMAL"

@router.post("/requests")
async def create_guest_request(req: CreateRequest, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    new_req = ServiceRequest(
        stayId=stay.id,
        roomId=stay.roomId,
        guestId=stay.guestId,
        type=req.type,
        description=req.description,
        status="PENDING",
        priority=req.priority or "NORMAL"
    )
    db.add(new_req)
    db.commit()
    db.refresh(new_req)
    
    return {
        "success": True,
        "data": {
            "request": {
                "id": new_req.id,
                "type": new_req.type,
                "status": new_req.status,
                "description": new_req.description,
                "createdAt": new_req.createdAt
            }
        }
    }

@router.get("/requests/{id}")
async def get_guest_request_details(id: str, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    req = db.get(ServiceRequest, id)
    if not req or req.stayId != stay.id:
        raise HTTPException(status_code=404, detail="Request not found")
        
    return {
        "success": True,
        "data": {
            "request": {
                "id": req.id,
                "type": req.type,
                "status": req.status,
                "description": req.description,
                "createdAt": req.createdAt
            }
        }
    }

@router.patch("/requests/{id}")
async def update_guest_request(id: str, body: dict, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    req = db.get(ServiceRequest, id)
    if not req or req.stayId != stay.id:
        raise HTTPException(status_code=404, detail="Request not found")
    
    action = body.get("action")
    if action == "CANCEL":
        req.status = "CANCELLED"
        db.add(req)
        db.commit()
    
    return {"success": True}

