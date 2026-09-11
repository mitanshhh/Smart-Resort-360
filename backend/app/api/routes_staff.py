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
    user_role_str = ""

    if staff_user:
        user_role_str = staff_user.role.value if hasattr(staff_user.role, 'value') else str(staff_user.role)

    # Role-based restriction:
    # Non-admin staff can ONLY view requests assigned to their respective department
    if user_role_str and user_role_str not in ["ADMIN", "SUPER_ADMIN", "MANAGER"]:
        if user_role_str == RoleName.HOUSEKEEPING.value:
            statement = statement.where(ServiceRequest.type == ServiceRequestType.HOUSEKEEPING)
        elif user_role_str == RoleName.MAINTENANCE.value:
            statement = statement.where(ServiceRequest.type == ServiceRequestType.MAINTENANCE)
        elif user_role_str == RoleName.RESTAURANT.value:
            statement = statement.where(ServiceRequest.type == ServiceRequestType.ROOM_SERVICE)
        elif user_role_str == RoleName.FRONT_DESK.value:
            statement = statement.where(ServiceRequest.type.in_([ServiceRequestType.RECEPTION, ServiceRequestType.TRANSPORT]))
        elif user_role_str in ["CONCIERGE", "BELLHOP", "SECURITY", "TRAVEL_DESK"]:
            statement = statement.where(ServiceRequest.type.in_([ServiceRequestType.TRANSPORT, ServiceRequestType.SPA, ServiceRequestType.OTHER]))
    else:
        # Admins & Managers can filter by requested type or view all
        if type and type.upper() != "ALL":
            type_upper = type.upper()
            if type_upper in ServiceRequestType.__members__:
                statement = statement.where(ServiceRequest.type == ServiceRequestType[type_upper])


    statement = statement.order_by(ServiceRequest.createdAt.desc())
    requests = db.exec(statement).all()
    
    result = []
    for req in requests:
        room = db.get(Room, req.roomId) if req.roomId else None
        guest_name = "Guest"
        if req.stayId:
            stay = db.get(Stay, req.stayId)
            if stay and stay.guestId:
                from app.models import Guest
                guest = db.get(Guest, stay.guestId)
                if guest:
                    guest_name = f"{guest.firstName} {guest.lastName}".strip()

        meta = req.metadata_ or {}
        room_num = (
            room.number if room 
            else meta.get("roomNumber") or "101"
        )
        if guest_name == "Guest" and meta.get("guestName"):
            guest_name = meta.get("guestName")

        result.append({
            "id": req.id,
            "stayId": req.stayId,
            "roomId": req.roomId,
            "guestId": req.guestId,
            "type": req.type.value if hasattr(req.type, 'value') else str(req.type),
            "status": req.status.value if hasattr(req.status, 'value') else str(req.status),
            "priority": req.priority.value if hasattr(req.priority, 'value') else str(req.priority),
            "title": req.description[:35] if req.description else str(req.type),
            "description": req.description,
            "createdAt": req.createdAt.isoformat() if req.createdAt else None,
            "roomNumber": room_num,
            "guestName": guest_name,
            "metadata": meta,
            "room": {
                "number": room_num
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

