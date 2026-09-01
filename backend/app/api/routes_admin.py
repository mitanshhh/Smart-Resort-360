from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta

from app.database import get_db
from app.models import (
    Room, GuestSession, InventoryItem, ResortSettings, UserSession, User,
    Stay, ServiceRequest, Guest, SessionStatus, RoomStatus, ServiceRequestStatus,
    StayStatus, AuditLog, AuditAction, AuditResult, generate_cuid
)
from app.api.routes_auth import get_me
from app.api.routes_revenue import router as revenue_router
from app.api.routes_staff_schedule import router as staff_schedule_router
from app.ai.inventory_optimizer import (
    generate_inventory_recommendations,
    process_inventory_restock,
    create_bulk_reorder_purchase_order
)
from app.ai.staff_forecaster import generate_staff_schedule_forecast

router = APIRouter()
router.include_router(revenue_router, prefix="/revenue", tags=["revenue"])
router.include_router(staff_schedule_router, prefix="/staff", tags=["staff"])


@router.get("/dashboard")
async def get_admin_dashboard(db: Session = Depends(get_db)):
    total_rooms = db.exec(select(Room)).all()
    total_rooms_count = len(total_rooms)
    occupied_rooms_count = sum(1 for r in total_rooms if r.status == RoomStatus.OCCUPIED)
    occupancy_rate = int((occupied_rooms_count / total_rooms_count * 100)) if total_rooms_count > 0 else 0

    active_stays = db.exec(select(Stay).where(Stay.status.in_([StayStatus.CHECKED_IN, StayStatus.ACTIVE]))).all()
    active_stays_count = len(active_stays)

    requests = db.exec(select(ServiceRequest)).all()
    pending_requests_count = sum(1 for r in requests if r.status == ServiceRequestStatus.PENDING)
    in_progress_requests_count = sum(1 for r in requests if r.status == ServiceRequestStatus.IN_PROGRESS)

    active_sessions_count = len(db.exec(select(GuestSession).where(GuestSession.status == SessionStatus.ACTIVE)).all())

    recent_stays = db.exec(select(Stay).order_by(Stay.createdAt.desc()).limit(5)).all()
    recent_stays_data = []
    for s in recent_stays:
        guest = db.get(Guest, s.guestId)
        room = db.get(Room, s.roomId)
        recent_stays_data.append({
            "id": s.id,
            "guestName": f"{guest.firstName} {guest.lastName}" if guest else "Unknown",
            "roomNumber": room.number if room else "Unknown",
            "status": s.status.value if hasattr(s.status, 'value') else str(s.status)
        })

    recent_reqs = db.exec(select(ServiceRequest).order_by(ServiceRequest.createdAt.desc()).limit(5)).all()
    recent_reqs_data = []
    for r in recent_reqs:
        room = db.get(Room, r.roomId)
        recent_reqs_data.append({
            "id": r.id,
            "roomNumber": room.number if room else "Unknown",
            "type": r.type.value if hasattr(r.type, 'value') else str(r.type),
            "description": r.description,
            "status": r.status.value if hasattr(r.status, 'value') else str(r.status)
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
                    "type": room.type.value if hasattr(room.type, 'value') else str(room.type),
                    "status": room.status.value if hasattr(room.status, 'value') else str(room.status),
                    "basePrice": room.basePrice,
                    "currency": room.currency,
                    "qrIdentifier": room.qrIdentifier,
                    "qrCodeUrl": room.qrCodeUrl
                } for room in rooms
            ]
        }
    }

@router.get("/rooms/{id}/qr")
async def get_room_qr(id: str, db: Session = Depends(get_db)):
    room = db.get(Room, id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return {
        "success": True,
        "data": {
            "roomId": room.id,
            "number": room.number,
            "qrIdentifier": room.qrIdentifier,
            "qrCodeUrl": room.qrCodeUrl or f"/r/{room.qrIdentifier}"
        }
    }

@router.post("/rooms/{id}/regenerate-qr")
async def regenerate_room_qr(id: str, db: Session = Depends(get_db)):
    room = db.get(Room, id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    room.qrIdentifier = generate_cuid()
    room.qrCodeUrl = f"/r/{room.qrIdentifier}"
    room.updatedAt = datetime.now()
    db.add(room)
    db.commit()

    return {
        "success": True,
        "data": {
            "roomId": room.id,
            "qrIdentifier": room.qrIdentifier,
            "qrCodeUrl": room.qrCodeUrl,
            "message": f"QR Code regenerated for Room {room.number}."
        }
    }

@router.get("/sessions")
async def get_admin_sessions(db: Session = Depends(get_db)):
    statement = select(GuestSession).order_by(GuestSession.createdAt.desc())
    sessions = db.exec(statement).all()
    
    result = []
    for s in sessions:
        stay = db.get(Stay, s.stayId) if s.stayId else None
        guest = db.get(Guest, stay.guestId) if stay else None
        room = db.get(Room, stay.roomId) if stay else None
        result.append({
            "id": s.id,
            "stayId": s.stayId,
            "guestName": f"{guest.firstName} {guest.lastName}" if guest else "Guest",
            "roomNumber": room.number if room else "N/A",
            "deviceInfo": s.deviceInfo,
            "ipAddress": s.ipAddress,
            "status": s.status.value if hasattr(s.status, 'value') else str(s.status),
            "lastActiveAt": s.lastActiveAt.isoformat() if s.lastActiveAt else None,
            "expiresAt": s.expiresAt.isoformat() if s.expiresAt else None
        })

    return {
        "success": True,
        "data": {
            "sessions": result
        }
    }

@router.post("/sessions/{id}/revoke")
async def revoke_session(id: str, db: Session = Depends(get_db)):
    sess = db.get(GuestSession, id)
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")

    sess.status = SessionStatus.REVOKED
    sess.revokedAt = datetime.now()
    sess.revokedReason = "ADMIN_REVOKED"
    db.add(sess)
    db.commit()

    return {
        "success": True,
        "message": "Session revoked successfully."
    }

@router.get("/inventory")
async def get_admin_inventory(db: Session = Depends(get_db)):
    intel = generate_inventory_recommendations(db)
    return intel

class RestockRequest(BaseModel):
    itemId: str
    quantity: float

@router.post("/inventory/restock")
async def restock_inventory(req: RestockRequest, db: Session = Depends(get_db)):
    res = process_inventory_restock(db, req.itemId, req.quantity)
    return res

@router.post("/inventory/orders")
async def create_inventory_bulk_order(db: Session = Depends(get_db)):
    res = create_bulk_reorder_purchase_order(db)
    return res

@router.get("/staff/schedule-forecast")
async def get_staff_schedule_forecast(db: Session = Depends(get_db)):
    forecast = generate_staff_schedule_forecast(db)
    return forecast

@router.get("/audit-logs")
async def get_audit_logs(limit: int = 50, db: Session = Depends(get_db)):
    logs = db.exec(select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(limit)).all()
    return {
        "success": True,
        "data": {
            "logs": [
                {
                    "id": l.id,
                    "actorId": l.actorId,
                    "actorType": l.actorType,
                    "action": l.action.value if hasattr(l.action, 'value') else str(l.action),
                    "resource": l.resource,
                    "resourceId": l.resourceId,
                    "timestamp": l.timestamp.isoformat() if l.timestamp else None,
                    "result": l.result.value if hasattr(l.result, 'value') else str(l.result),
                    "metadata": l.metadata_
                } for l in logs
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
                    "description": setting.description,
                    "updatedAt": setting.updatedAt.isoformat() if setting.updatedAt else None
                } for setting in settings
            ]
        }
    }
