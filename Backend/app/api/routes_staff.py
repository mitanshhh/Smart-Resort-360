from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

from app.database import get_db
from app.models import (
    ServiceRequest, 
    Room, 
    Stay, 
    Guest, 
    ServiceRequestStatus, 
    AuditLog, 
    AuditAction, 
    AuditResult
)

from app.core.auth_guards import get_current_staff_user

router = APIRouter(dependencies=[Depends(get_current_staff_user)])

@router.get("/requests")
async def get_staff_requests(
    type: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = select(ServiceRequest).order_by(ServiceRequest.createdAt.desc())
    
    # Filter by department/type if provided and not ALL
    if type and type.upper() != "ALL":
        query = query.where(ServiceRequest.type == type.upper())
        
    if status and status.upper() != "ALL":
        query = query.where(ServiceRequest.status == status.upper())
        
    requests = db.exec(query).all()
    
    result = []
    for req in requests:
        room = db.get(Room, req.roomId) if req.roomId else None
        guest_name = "Unknown"
        if req.guestId:
            guest = db.get(Guest, req.guestId)
            if guest:
                guest_name = f"{guest.firstName} {guest.lastName}"
        elif req.stayId:
            stay = db.get(Stay, req.stayId)
            if stay and stay.guestId:
                guest = db.get(Guest, stay.guestId)
                if guest:
                    guest_name = f"{guest.firstName} {guest.lastName}"

        room_number = room.number if room else "101"
        type_str = req.type.value if hasattr(req.type, "value") else str(req.type)
        status_str = req.status.value if hasattr(req.status, "value") else str(req.status)
        priority_str = req.priority.value if hasattr(req.priority, "value") else str(req.priority)

        result.append({
            "id": req.id,
            "stayId": req.stayId,
            "roomId": req.roomId,
            "guestId": req.guestId,
            "assignedStaffId": req.assignedStaffId,
            "type": type_str,
            "status": status_str,
            "priority": priority_str,
            "description": req.description,
            "source": req.source or "CHAT",
            "roomNumber": room_number,
            "guestName": guest_name,
            "createdAt": req.createdAt.isoformat() if req.createdAt else None,
            "acceptedAt": req.acceptedAt.isoformat() if req.acceptedAt else None,
            "startedAt": req.startedAt.isoformat() if req.startedAt else None,
            "completedAt": req.completedAt.isoformat() if req.completedAt else None,
            "cancelledAt": req.cancelledAt.isoformat() if req.cancelledAt else None,
            "cancelledReason": req.cancelledReason,
            "room": {
                "number": room_number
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
    notes: Optional[str] = None
    assignedStaffId: Optional[str] = None

@router.patch("/requests/{id}")
@router.put("/requests/{id}")
async def update_staff_request(
    id: str, 
    payload: UpdateRequestStatus, 
    db: Session = Depends(get_db)
):
    req = db.get(ServiceRequest, id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
        
    old_status = req.status
    new_status_str = payload.status.upper()
    
    # Validate against enum
    try:
        req.status = ServiceRequestStatus[new_status_str]
    except KeyError:
        req.status = new_status_str

    now = datetime.utcnow()
    if new_status_str in ["IN_PROGRESS", "ACCEPTED"]:
        if not req.acceptedAt:
            req.acceptedAt = now
        if not req.startedAt:
            req.startedAt = now
    elif new_status_str == "COMPLETED":
        req.completedAt = now
    elif new_status_str == "CANCELLED":
        req.cancelledAt = now
        if payload.notes:
            req.cancelledReason = payload.notes

    if payload.assignedStaffId:
        req.assignedStaffId = payload.assignedStaffId

    db.add(req)

    # Log audit entry
    try:
        audit = AuditLog(
            actorType="STAFF",
            action=AuditAction.SERVICE_REQUEST_UPDATED,
            resource="ServiceRequest",
            resourceId=req.id,
            result=AuditResult.SUCCESS,
            metadata_={"oldStatus": str(old_status), "newStatus": new_status_str}
        )
        db.add(audit)
    except:
        pass

    db.commit()
    db.refresh(req)
    
    room = db.get(Room, req.roomId) if req.roomId else None
    guest_name = "Unknown"
    if req.guestId:
        g = db.get(Guest, req.guestId)
        if g:
            guest_name = f"{g.firstName} {g.lastName}"

    return {
        "success": True,
        "data": {
            "request": {
                "id": req.id,
                "type": req.type.value if hasattr(req.type, "value") else str(req.type),
                "status": req.status.value if hasattr(req.status, "value") else str(req.status),
                "priority": req.priority.value if hasattr(req.priority, "value") else str(req.priority),
                "description": req.description,
                "source": req.source,
                "roomNumber": room.number if room else "101",
                "guestName": guest_name,
                "createdAt": req.createdAt.isoformat() if req.createdAt else None,
                "acceptedAt": req.acceptedAt.isoformat() if req.acceptedAt else None,
                "startedAt": req.startedAt.isoformat() if req.startedAt else None,
                "completedAt": req.completedAt.isoformat() if req.completedAt else None
            }
        }
    }
