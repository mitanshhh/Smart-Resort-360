from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.models import ServiceRequest, Room, Stay
from app.api.routes_auth import get_me

router = APIRouter()

@router.get("/requests")
async def get_staff_requests(db: Session = Depends(get_db)):
    # In a real app we'd verify staff session here, but doing it via UI is fine for demo
    statement = select(ServiceRequest).order_by(ServiceRequest.createdAt.desc())
    requests = db.exec(statement).all()
    
    result = []
    for req in requests:
        room = db.get(Room, req.roomId) if req.roomId else None
        guest_name = "Unknown"
        if req.stayId:
            stay = db.get(Stay, req.stayId)
            if stay and stay.guestId:
                from app.models import Guest
                guest = db.get(Guest, stay.guestId)
                if guest:
                    guest_name = f"{guest.firstName} {guest.lastName}"

        result.append({
            "id": req.id,
            "type": req.type,
            "status": req.status,
            "priority": req.priority,
            "title": req.title,
            "description": req.description,
            "createdAt": req.createdAt,
            "room": {
                "number": room.number if room else "Unknown"
            },
            "guest": {
                "name": guest_name
            }
        })

    return {
        "success": True,
        "data": {
            "requests": result
        }
    }

class UpdateRequestStatus(BaseModel):
    status: str

@router.put("/requests/{id}")
async def update_staff_request(id: str, payload: UpdateRequestStatus, db: Session = Depends(get_db)):
    req = db.get(ServiceRequest, id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
        
    req.status = payload.status
    db.add(req)
    db.commit()
    db.refresh(req)
    
    return {
        "success": True,
        "data": {
            "request": req
        }
    }
