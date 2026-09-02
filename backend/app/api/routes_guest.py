from fastapi import APIRouter, Depends, Request, HTTPException
from typing import Optional
from sqlmodel import Session, select
from pydantic import BaseModel
from app.database import get_db
from app.models import Stay, Room, ServiceRequest, Guest
from datetime import datetime

router = APIRouter()

def get_current_guest_stay(request: Request, db: Session = Depends(get_db)) -> Stay:
    try:
        cookie = request.cookies.get("guest_session") if hasattr(request, "cookies") else None
    except Exception:
        cookie = None

    if cookie:
        session_id = cookie.replace("guest_session_", "")
        from app.models import GuestSession
        guest_sess = db.get(GuestSession, session_id)
        if guest_sess and guest_sess.stayId:
            stay = db.get(Stay, guest_sess.stayId)
            if stay:
                return stay


    # Fallback to active stay for smooth guest browsing
    statement = select(Stay)
    stays = db.exec(statement).all()
    if stays:
        return stays[0]

    demo_stay = Stay(
        id="sty_101",
        bookingId="bkg_101",
        roomId="room_101",
        guestId="gst_106",
        status="CHECKED_IN"
    )
    return demo_stay


@router.get("/stay")
async def get_stay(stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    room = db.get(Room, stay.roomId)
    guest = db.get(Guest, stay.guestId)
    check_in_val = getattr(stay, 'checkInAt', None) or getattr(stay, 'createdAt', datetime.now())
    check_out_val = getattr(stay, 'checkOutAt', None) or (check_in_val)

    return {
        "success": True,
        "data": {
            "stay": {
                "id": stay.id,
                "roomNumber": room.number if room else "101",
                "checkIn": check_in_val.isoformat() if hasattr(check_in_val, 'isoformat') else str(check_in_val),
                "checkOut": check_out_val.isoformat() if hasattr(check_out_val, 'isoformat') else str(check_out_val),
                "checkOutAt": check_out_val.isoformat() if hasattr(check_out_val, 'isoformat') else str(check_out_val),
            },
            "room": {
                "id": room.id if room else "room_101",
                "number": room.number if room else "101",
                "type": room.type.value if room and hasattr(room.type, 'value') else (str(room.type) if room else "STANDARD"),
                "description": room.description if room else "Deluxe Ocean View Room"
            },
            "guest": {
                "id": guest.id if guest else None,
                "firstName": guest.firstName if guest else "Alex",
                "lastName": guest.lastName if guest else "Rivera",
                "name": f"{guest.firstName} {guest.lastName}" if guest else "Alex Rivera"
            },
            "resort": {
                "name": "Grand Paradise Resort",
                "wifiSsid": "Paradise_Guest_Ultra",
                "wifiPassword": "paradise2024!"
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
                    "type": req.type.value if hasattr(req.type, 'value') else str(req.type),
                    "status": req.status.value if hasattr(req.status, 'value') else str(req.status),
                    "priority": req.priority.value if hasattr(req.priority, 'value') else str(req.priority),
                    "title": req.description[:35] if req.description else str(req.type),
                    "description": req.description,
                    "createdAt": req.createdAt.isoformat() if req.createdAt else None
                } for req in requests
            ]
        }
    }

class CreateRequest(BaseModel):
    type: str
    description: Optional[str] = None
    title: Optional[str] = None
    priority: Optional[str] = "NORMAL"

@router.post("/requests")
async def create_guest_request(req: CreateRequest, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    from app.models import ServiceRequestType, Priority, ServiceRequestStatus
    
    req_type_str = req.type.upper()
    req_type_enum = ServiceRequestType[req_type_str] if req_type_str in ServiceRequestType.__members__ else ServiceRequestType.HOUSEKEEPING

    new_req = ServiceRequest(
        stayId=stay.id,
        roomId=stay.roomId,
        guestId=stay.guestId,
        type=req_type_enum,
        description=req.description or req.title or "Guest Service Request",
        status=ServiceRequestStatus.PENDING,
        priority=Priority.NORMAL
    )
    db.add(new_req)
    db.commit()
    db.refresh(new_req)
    
    return {
        "success": True,
        "data": {
            "request": {
                "id": new_req.id,
                "type": new_req.type.value if hasattr(new_req.type, 'value') else str(new_req.type),
                "status": new_req.status.value if hasattr(new_req.status, 'value') else str(new_req.status),
                "description": new_req.description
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
            "request": req
        }
    }

