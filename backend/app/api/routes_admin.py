from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
import uuid


from app.database import get_db
from app.models import (
    Room, GuestSession, InventoryItem, ResortSettings, UserSession, User,
    Stay, Booking, ServiceRequest, Guest, SessionStatus, RoomStatus, ServiceRequestStatus,
    StayStatus, AuditLog, AuditAction, AuditResult, PurchaseOrder, generate_cuid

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

class CreatePurchaseOrderRequest(BaseModel):
    itemId: str
    quantity: float
    requestedBy: Optional[str] = "Executive Head Chef"
    notes: Optional[str] = None

class ApproveOrderRequest(BaseModel):
    orderId: str
    action: Optional[str] = "APPROVE"

@router.post("/inventory/orders")
async def create_purchase_order(req: CreatePurchaseOrderRequest, db: Session = Depends(get_db)):
    item = db.get(InventoryItem, req.itemId)
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")

    unit_cost = getattr(item, 'unitCost', 150.0) or 150.0
    est_cost = req.quantity * unit_cost
    cat_str = item.category.value if hasattr(item.category, 'value') else str(item.category)

    po = PurchaseOrder(
        itemId=item.id,
        itemName=item.name,
        category=cat_str,
        requestedBy=req.requestedBy or "Executive Head Chef (Kitchen)",
        vendorName=item.supplier or "Resort Quality Wholesalers",
        quantity=req.quantity,
        unit=item.unit or "kg",
        estimatedCostINR=est_cost,
        status="PENDING_APPROVAL",
        notes=req.notes
    )
    db.add(po)
    db.commit()
    db.refresh(po)

    return {
        "success": True,
        "data": {
            "order": {
                "id": po.id,
                "itemId": po.itemId,
                "itemName": po.itemName,
                "category": po.category,
                "requestedBy": po.requestedBy,
                "vendorName": po.vendorName,
                "quantity": po.quantity,
                "unit": po.unit,
                "estimatedCostINR": po.estimatedCostINR,
                "status": po.status,
                "notes": po.notes,
                "createdAt": po.createdAt.isoformat()
            },
            "message": "Kitchen stock purchase request submitted for manager approval!"
        }
    }

@router.get("/inventory/orders")
async def get_inventory_purchase_orders(db: Session = Depends(get_db)):
    statement = select(PurchaseOrder).order_by(PurchaseOrder.createdAt.desc())
    db_orders = db.exec(statement).all()

    orders = []
    for po in db_orders:
        orders.append({
            "id": po.id,
            "itemId": po.itemId,
            "itemName": po.itemName,
            "category": po.category,
            "requestedBy": po.requestedBy,
            "vendorName": po.vendorName,
            "quantity": po.quantity,
            "unit": po.unit,
            "estimatedCostINR": po.estimatedCostINR,
            "status": po.status,
            "notes": po.notes,
            "createdAt": po.createdAt.isoformat() if po.createdAt else None
        })

    recs = generate_inventory_recommendations(db)
    items_to_order = [i for i in recs["data"]["items"] if i["isCritical"]]
    existing_item_ids = {o["itemId"] for o in orders if o["status"] == "PENDING_APPROVAL"}
    for item in items_to_order:
        if item["id"] not in existing_item_ids:
            orders.append({
                "id": f"po_{item['id']}",
                "itemId": item["id"],
                "itemName": item["name"],
                "category": item["category"],
                "requestedBy": "Executive Head Chef",
                "vendorName": item["supplier"],
                "quantity": item["suggestedOrderQty"],
                "unit": item["unit"],
                "estimatedCostINR": item["estimatedOrderCostINR"],
                "status": "PENDING_APPROVAL",
                "createdAt": datetime.now().isoformat()
            })

    return {
        "success": True,
        "data": {
            "orders": orders
        }
    }

@router.patch("/inventory/orders")
async def handle_purchase_order_action(req: ApproveOrderRequest, db: Session = Depends(get_db)):
    po = db.get(PurchaseOrder, req.orderId)
    if po:
        po.status = "APPROVED"
        po.updatedAt = datetime.now()
        db.add(po)

        item = db.get(InventoryItem, po.itemId)
        if item:
            item.quantity += po.quantity
            item.updatedAt = datetime.now()
            db.add(item)

        db.commit()
    else:
        item_id = req.orderId.replace("po_", "")
        item = db.get(InventoryItem, item_id)
        if item:
            item.quantity += max(item.minThreshold * 1.5, 10.0)
            item.updatedAt = datetime.now()
            db.add(item)
            db.commit()

    return {
        "success": True,
        "data": {
            "message": f"Purchase order approved and raw ingredient stock updated!"
        }
    }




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

@router.get("/bookings")
async def get_admin_bookings(db: Session = Depends(get_db)):
    try:
        stays = db.exec(select(Stay)).all()
    except Exception:
        stays = []

    bookings_data = []
    for s in stays:
        guest = db.get(Guest, s.guestId) if getattr(s, 'guestId', None) else None
        room = db.get(Room, s.roomId) if getattr(s, 'roomId', None) else None
        booking = db.get(Booking, s.bookingId) if getattr(s, 'bookingId', None) else None

        check_in_str = s.checkInAt.isoformat() if getattr(s, 'checkInAt', None) and hasattr(s.checkInAt, 'isoformat') else str(getattr(s, 'checkInAt', '2026-08-28T14:00:00'))
        check_out_str = s.checkOutAt.isoformat() if getattr(s, 'checkOutAt', None) and hasattr(s.checkOutAt, 'isoformat') else str(getattr(s, 'checkOutAt', '2026-09-03T11:00:00'))

        bookings_data.append({
            "id": s.id,
            "bookingId": getattr(s, 'bookingId', s.id),
            "guest": {
                "id": guest.id if guest else "gst_101",
                "firstName": guest.firstName if guest else "Alex",
                "lastName": guest.lastName if guest else "Rivera",
                "email": guest.email if guest else "alex.rivera@demo.com",
                "phone": guest.phone if guest else "+919876543210",
                "name": f"{guest.firstName} {guest.lastName}" if guest else "Alex Rivera"
            },
            "room": {
                "id": room.id if room else "room_101",
                "number": room.number if room else "101",
                "type": room.type.value if room and hasattr(room.type, 'value') else (str(room.type) if room else "DELUXE"),
                "qrIdentifier": room.qrIdentifier if room else "qr_sec_r101_e94a821f"
            },
            "checkInAt": check_in_str,
            "checkOutAt": check_out_str,
            "status": s.status.value if hasattr(s.status, 'value') else str(s.status),
            "adults": getattr(s, 'adults', 2),
            "children": getattr(s, 'children', 0),
            "totalAmount": booking.totalAmount if booking else 37500.0,
            "currency": "INR"
        })

    return {
        "success": True,
        "data": {
            "bookings": bookings_data
        }
    }

@router.get("/guests")
async def get_admin_guests(db: Session = Depends(get_db)):
    try:
        guests = db.exec(select(Guest)).all()
    except Exception:
        guests = []

    guests_data = []
    for g in guests:
        stay_stmt = select(Stay).where(Stay.guestId == g.id)
        active_stay = db.exec(stay_stmt).first()
        room = db.get(Room, active_stay.roomId) if active_stay else None

        guests_data.append({
            "id": g.id,
            "firstName": g.firstName,
            "lastName": g.lastName,
            "name": f"{g.firstName} {g.lastName}",
            "email": g.email,
            "phone": g.phone,
            "nationality": g.nationality or "Indian",
            "activeRoomNumber": room.number if room else "101",
            "status": "ACTIVE" if active_stay else "CHECKED_OUT"
        })

    return {
        "success": True,
        "data": {
            "guests": guests_data
        }
    }


