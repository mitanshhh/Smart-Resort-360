from fastapi import APIRouter, Depends, Request, HTTPException
from typing import Optional
from sqlmodel import Session, select
from pydantic import BaseModel
from app.database import get_db
from app.models import Stay, Room, ServiceRequest, Guest
from datetime import datetime

router = APIRouter()

def get_current_guest_stay(request: Request, db: Session = Depends(get_db)) -> Stay:
    # TODO: In a real app, this reads the 'guest_session' cookie.
    # For now, since we have seeded data, let's just pick the first active Stay.
    statement = select(Stay).where(Stay.status == "ACTIVE")
    stay = db.exec(statement).first()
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
                "roomNumber": room.number if room else "Unknown",
                "checkIn": stay.checkIn,
                "checkOut": stay.checkOut,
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
                    "title": req.title,
                    "description": req.description,
                    "createdAt": req.createdAt
                } for req in requests
            ]
        }
    }

class CreateRequest(BaseModel):
    type: str
    title: str
    description: Optional[str] = None

@router.post("/requests")
async def create_guest_request(req: CreateRequest, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    new_req = ServiceRequest(
        stayId=stay.id,
        roomId=stay.roomId,
        type=req.type,
        title=req.title,
        description=req.description,
        status="TODO",
        priority="NORMAL"
    )
    db.add(new_req)
    db.commit()
    db.refresh(new_req)
    
    return {
        "success": True,
        "data": {
            "request": new_req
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
