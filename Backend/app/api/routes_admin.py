from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from app.database import get_db
from app.models import Room, GuestSession, InventoryItem, ResortSettings, UserSession, User, Stay, ServiceRequest, Guest, SessionStatus, RoomStatus, ServiceRequestStatus, StayStatus
from app.api.routes_auth import get_me

router = APIRouter()

@router.get("/dashboard")
async def get_admin_dashboard(db: Session = Depends(get_db)):
    # Rooms stats
    total_rooms = db.exec(select(Room)).all()
    total_rooms_count = len(total_rooms)
    occupied_rooms_count = sum(1 for r in total_rooms if r.status == RoomStatus.OCCUPIED)
    occupancy_rate = int((occupied_rooms_count / total_rooms_count * 100)) if total_rooms_count > 0 else 0

    # Active Stays
    active_stays = db.exec(select(Stay).where(Stay.status.in_([StayStatus.CHECKED_IN, StayStatus.ACTIVE]))).all()
    active_stays_count = len(active_stays)

    # Requests
    requests = db.exec(select(ServiceRequest)).all()
    pending_requests_count = sum(1 for r in requests if r.status == ServiceRequestStatus.PENDING)
    in_progress_requests_count = sum(1 for r in requests if r.status == ServiceRequestStatus.IN_PROGRESS)

    # Active Sessions
    active_sessions_count = len(db.exec(select(UserSession).where(UserSession.status == SessionStatus.ACTIVE)).all())

    # Recent Stays
    recent_stays = db.exec(select(Stay).order_by(Stay.createdAt.desc()).limit(5)).all()
    recent_stays_data = []
    for s in recent_stays:
        guest = db.get(Guest, s.guestId)
        room = db.get(Room, s.roomId)
        recent_stays_data.append({
            "id": s.id,
            "guestName": f"{guest.firstName} {guest.lastName}" if guest else "Unknown",
            "roomNumber": room.number if room else "Unknown",
            "status": s.status
        })

    # Recent Requests
    recent_reqs = db.exec(select(ServiceRequest).order_by(ServiceRequest.createdAt.desc()).limit(5)).all()
    recent_reqs_data = []
    for r in recent_reqs:
        room = db.get(Room, r.roomId)
        recent_reqs_data.append({
            "id": r.id,
            "roomNumber": room.number if room else "Unknown",
            "type": r.type,
            "description": r.description,
            "status": r.status
        })

    return {
        "success": True,
        "data": {
            "stats": {
                "occupancyRate": occupancy_rate,
                "occupiedRooms": occupied_rooms_count,
                "totalRooms": total_rooms_count,
                "activeStays": active_stays_count,
                "pendingRequests": pending_requests_count,
                "inProgressRequests": in_progress_requests_count,
                "activeSessions": active_sessions_count
            },
            "recentStays": recent_stays_data,
            "recentRequests": recent_reqs_data
        }
    }

@router.get("/rooms")
async def get_admin_rooms(db: Session = Depends(get_db)):
    statement = select(Room)
    rooms = db.exec(statement).all()
    
    return {
        "success": True,
        "data": {
            "rooms": [
                {
                    "id": room.id,
                    "number": room.number,
                    "type": room.type,
                    "status": room.status,
                    "qrIdentifier": room.qrIdentifier,
                    "isActive": room.isActive
                } for room in rooms
            ]
        }
    }

@router.get("/sessions")
async def get_admin_sessions(db: Session = Depends(get_db)):
    statement = select(UserSession).order_by(UserSession.createdAt.desc())
    sessions = db.exec(statement).all()
    
    result = []
    for s in sessions:
        user = db.get(User, s.userId)
        result.append({
            "id": s.id,
            "deviceInfo": s.deviceInfo,
            "ipAddress": s.ipAddress,
            "lastActive": s.lastActive,
            "expiresAt": s.expiresAt,
            "user": {
                "email": user.email if user else "Unknown",
                "role": user.role if user else "Unknown"
            }
        })

    return {
        "success": True,
        "data": {
            "sessions": result
        }
    }

@router.get("/inventory")
async def get_admin_inventory(db: Session = Depends(get_db)):
    statement = select(InventoryItem)
    items = db.exec(statement).all()
    
    return {
        "success": True,
        "data": {
            "items": [
                {
                    "id": item.id,
                    "name": item.name,
                    "category": item.category,
                    "quantity": item.quantity,
                    "unit": item.unit,
                    "minThreshold": item.minThreshold,
                    "location": item.location
                } for item in items
            ]
        }
    }

@router.get("/settings")
async def get_admin_settings(db: Session = Depends(get_db)):
    statement = select(ResortSettings)
    settings = db.exec(statement).all()
    
    return {
        "success": True,
        "data": {
            "settings": [
                {
                    "id": setting.id,
                    "key": setting.key,
                    "value": setting.value,
                    "category": setting.category,
                    "isPublic": setting.isPublic
                } for setting in settings
            ]
        }
    }
