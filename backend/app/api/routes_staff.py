from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.models import ServiceRequest, Room, Stay
from app.api.routes_auth import get_me

router = APIRouter()

@router.get("/requests")
async def get_staff_requests(request: Request, type: Optional[str] = None, db: Session = Depends(get_db)):
    staff_user = None
    cookie = request.cookies.get("session")
    if cookie and cookie.startswith("dummy_session_token_"):
        user_id = cookie.replace("dummy_session_token_", "")
        from app.models import User
        staff_user = db.get(User, user_id)

    from app.models import ServiceRequestType, RoleName

    statement = select(ServiceRequest)

    if type and type.upper() != "ALL":
        type_upper = type.upper()
        if type_upper in ServiceRequestType.__members__:
            statement = statement.where(ServiceRequest.type == ServiceRequestType[type_upper])
    elif staff_user:
        role_val = staff_user.role.value if hasattr(staff_user.role, 'value') else str(staff_user.role)
        if role_val == RoleName.HOUSEKEEPING.value:
            statement = statement.where(ServiceRequest.type == ServiceRequestType.HOUSEKEEPING)
        elif role_val == RoleName.MAINTENANCE.value:
            statement = statement.where(ServiceRequest.type == ServiceRequestType.MAINTENANCE)
        elif role_val == RoleName.RESTAURANT.value:
            statement = statement.where(ServiceRequest.type.in_([ServiceRequestType.ROOM_SERVICE, ServiceRequestType.DINING]))
        elif role_val == RoleName.FRONT_DESK.value:
            statement = statement.where(ServiceRequest.type == ServiceRequestType.RECEPTION)

    statement = statement.order_by(ServiceRequest.createdAt.desc())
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
            "type": req.type.value if hasattr(req.type, 'value') else str(req.type),
            "status": req.status.value if hasattr(req.status, 'value') else str(req.status),
            "priority": req.priority.value if hasattr(req.priority, 'value') else str(req.priority),
            "title": req.description[:35] if req.description else str(req.type),
            "description": req.description,
            "createdAt": req.createdAt.isoformat() if req.createdAt else None,
            "room": {
                "number": room.number if room else "101"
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
@router.post("/requests/{id}")
@router.patch("/requests/{id}")
async def update_staff_request(id: str, payload: UpdateRequestStatus, db: Session = Depends(get_db)):
    req = db.get(ServiceRequest, id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    from app.models import ServiceRequestStatus
    status_str = payload.status.upper()
    status_enum = ServiceRequestStatus[status_str] if status_str in ServiceRequestStatus.__members__ else req.status
        
    req.status = status_enum
    db.add(req)
    db.commit()
    db.refresh(req)
    
    return {
        "success": True,
        "data": {
            "request": {
                "id": req.id,
                "status": req.status.value if hasattr(req.status, 'value') else str(req.status)
            }
        }
    }

