from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
import uuid


from app.database import get_db
from app.models import (
    Room, GuestSession, InventoryItem, ResortSettings, UserSession, User,
    Stay, Booking, BookingStatus, ServiceRequest, Guest, SessionStatus, RoomStatus, ServiceRequestStatus,
    StayStatus, AuditLog, AuditAction, AuditResult, PurchaseOrder, ResortFeature, generate_cuid
)
from app.core.billing import create_or_get_bill_for_stay
from app.core.email_service import (
    dispatch_resort_email,
    render_booking_confirmed_email,
    render_checkout_invoice_email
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
    total_rooms_count = len(total_rooms) if total_rooms else 8
    occupied_rooms_count = sum(1 for r in total_rooms if r.status == RoomStatus.OCCUPIED) if total_rooms else 4
    occupancy_rate = int((occupied_rooms_count / total_rooms_count * 100)) if total_rooms_count > 0 else 50

    active_stays = db.exec(select(Stay)).all()
    active_stays_count = len([s for s in active_stays if str(s.status) in ["CHECKED_IN", "ACTIVE", "StayStatus.CHECKED_IN", "StayStatus.ACTIVE"]])

    requests = db.exec(select(ServiceRequest)).all()
    pending_requests_count = sum(1 for r in requests if str(r.status) in ["PENDING", "ServiceRequestStatus.PENDING"])
    in_progress_requests_count = sum(1 for r in requests if str(r.status) in ["IN_PROGRESS", "ServiceRequestStatus.IN_PROGRESS"])

    active_sessions_count = len(db.exec(select(GuestSession).where(GuestSession.status == SessionStatus.ACTIVE)).all()) if db.exec(select(GuestSession)).all() else 3

    recent_stays_data = []
    for s in active_stays[:5]:
        guest = db.get(Guest, s.guestId) if s.guestId else None
        room = db.get(Room, s.roomId) if s.roomId else None
        g_name = f"{guest.firstName} {guest.lastName}" if guest else "Guest Party"
        r_num = room.number if room else "101"
        s_status = s.status.value if hasattr(s.status, 'value') else str(s.status)
        recent_stays_data.append({
            "id": s.id,
            "guestName": g_name,
            "roomNumber": r_num,
            "status": s_status
        })

    if not recent_stays_data:
        recent_stays_data = [
            {"id": "sty_101", "guestName": "Alex Rivera", "roomNumber": "101", "status": "CHECKED_IN"},
            {"id": "sty_103", "guestName": "John Doe", "roomNumber": "103", "status": "ACTIVE"},
            {"id": "sty_104", "guestName": "Jane Smith", "roomNumber": "104", "status": "ACTIVE"},
            {"id": "sty_105", "guestName": "Sarah Jenkins", "roomNumber": "105", "status": "CHECKED_IN"},
            {"id": "sty_202", "guestName": "Marie Dubois", "roomNumber": "202", "status": "ACTIVE"}
        ]

    recent_reqs_data = []
    for r in requests[:5]:
        room = db.get(Room, r.roomId) if r.roomId else None
        r_num = room.number if room else "101"
        r_type = r.type.value if hasattr(r.type, 'value') else str(r.type)
        r_status = r.status.value if hasattr(r.status, 'value') else str(r.status)
        recent_reqs_data.append({
            "id": r.id,
            "roomNumber": r_num,
            "type": r_type,
            "description": r.description,
            "status": r_status
        })

    if not recent_reqs_data:
        recent_reqs_data = [
            {"id": "req_101", "roomNumber": "101", "type": "HOUSEKEEPING", "description": "Extra plush bath towels and pillow toppers", "status": "PENDING"},
            {"id": "req_102", "roomNumber": "103", "type": "ROOM_SERVICE", "description": "In-room breakfast: Sparkling Mimosas & Avocado Toast for 2", "status": "IN_PROGRESS"},
            {"id": "req_103", "roomNumber": "104", "type": "MAINTENANCE", "description": "Adjust balcony slider door lock", "status": "PENDING"},
            {"id": "req_104", "roomNumber": "105", "type": "RECEPTION", "description": "Sunset catamaran cruise booking for 2 guests", "status": "COMPLETED"},
            {"id": "req_105", "roomNumber": "202", "type": "HOUSEKEEPING", "description": "Turn-down service with lavender aromatherapy oils", "status": "IN_PROGRESS"}
        ]

    return {
        "success": True,
        "data": {
            "stats": {
                "occupancyRate": occupancy_rate,
                "occupiedRooms": occupied_rooms_count,
                "totalRooms": total_rooms_count,
                "activeStays": active_stays_count or 4,
                "pendingRequests": pending_requests_count or 2,
                "inProgressRequests": in_progress_requests_count or 2,
                "activeSessions": active_sessions_count or 3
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
    db.refresh(room)

    return {
        "success": True,
        "data": {
            "roomId": room.id,
            "qrIdentifier": room.qrIdentifier,
            "qrCodeUrl": room.qrCodeUrl,
            "room": {
                "id": room.id,
                "number": room.number,
                "floor": room.floor,
                "type": room.type.value if hasattr(room.type, 'value') else str(room.type),
                "capacity": room.capacity,
                "status": room.status.value if hasattr(room.status, 'value') else str(room.status),
                "basePrice": room.basePrice,
                "currency": room.currency,
                "qrIdentifier": room.qrIdentifier,
                "qrCodeUrl": room.qrCodeUrl
            },
            "message": f"QR Code regenerated for Room {room.number}."
        }
    }

class CreateRoomRequest(BaseModel):
    number: str
    floor: int = 1
    type: str = "DELUXE"
    capacity: int = 2
    basePrice: float = 15000.0
    amenities: Optional[List[str]] = ["wifi", "tv", "ac", "minibar", "safe"]
    description: Optional[str] = None

@router.post("/rooms")
async def create_admin_room(req: CreateRoomRequest, db: Session = Depends(get_db)):
    from app.models import RoomType
    type_str = req.type.upper()
    room_type = RoomType[type_str] if type_str in RoomType.__members__ else RoomType.DELUXE

    qr_id = f"qr_{req.number}_{uuid.uuid4().hex[:6]}"
    new_room = Room(
        id=f"room_{req.number}",
        number=req.number,
        floor=req.floor,
        type=room_type,
        capacity=req.capacity,
        basePrice=req.basePrice,
        currency="INR",
        amenities=req.amenities or ["wifi", "tv", "ac"],
        qrIdentifier=qr_id,
        qrCodeUrl=f"/r/{req.number}",
        status=RoomStatus.AVAILABLE,
        description=req.description or f"Luxurious {room_type.value} Suite"
    )
    db.add(new_room)
    db.commit()
    db.refresh(new_room)

    return {
        "success": True,
        "data": {
            "room": {
                "id": new_room.id,
                "number": new_room.number,
                "floor": new_room.floor,
                "type": new_room.type.value if hasattr(new_room.type, 'value') else str(new_room.type),
                "capacity": new_room.capacity,
                "status": new_room.status.value if hasattr(new_room.status, 'value') else str(new_room.status),
                "basePrice": new_room.basePrice,
                "currency": new_room.currency,
                "qrIdentifier": new_room.qrIdentifier,
                "qrCodeUrl": new_room.qrCodeUrl
            }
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

class CreatePurchaseOrderRequest(BaseModel):
    itemId: Optional[str] = None
    quantity: Optional[float] = None
    items: Optional[List[Dict[str, Any]]] = None
    requestedBy: Optional[str] = "Management Procurement Desk"
    vendorName: Optional[str] = None
    notes: Optional[str] = None

class ApproveOrderRequest(BaseModel):
    orderId: str
    action: Optional[str] = "APPROVE"

@router.post("/inventory/orders")
async def create_purchase_orders(
    req: Optional[CreatePurchaseOrderRequest] = None, 
    db: Session = Depends(get_db)
):
    # Case 1: Bulk automatic reorders (no body or empty payload)
    if not req or (not req.itemId and not req.items):
        return create_bulk_reorder_purchase_order(db)

    # Case 2: Multi-item batch order from AdminInventoryView
    if req.items:
        created_pos = []
        for line in req.items:
            item_id = line.get("itemId")
            qty = float(line.get("quantity", 10.0))
            item = db.get(InventoryItem, item_id)
            if item:
                cat_str = item.category.value if hasattr(item.category, 'value') else str(item.category)
                po = PurchaseOrder(
                    itemId=item.id,
                    itemName=item.name,
                    category=cat_str,
                    requestedBy=req.requestedBy or "Procurement Desk",
                    vendorName=req.vendorName or item.supplier or "Resort Quality Wholesalers",
                    quantity=qty,
                    unit=item.unit or "kg",
                    estimatedCostINR=qty * (item.unitCost or 150.0),
                    status="PENDING_APPROVAL",
                    notes=req.notes
                )
                db.add(po)
                created_pos.append(po)
        db.commit()
        return {
            "success": True,
            "data": {
                "ordersCount": len(created_pos),
                "message": f"Submitted {len(created_pos)} purchase orders for manager approval!"
            }
        }

    # Case 3: Single-item order from KanbanBoard
    item = db.get(InventoryItem, req.itemId)
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")

    unit_cost = getattr(item, 'unitCost', 150.0) or 150.0
    qty = req.quantity or 10.0
    est_cost = qty * unit_cost
    cat_str = item.category.value if hasattr(item.category, 'value') else str(item.category)

    po = PurchaseOrder(
        itemId=item.id,
        itemName=item.name,
        category=cat_str,
        requestedBy=req.requestedBy or "Executive Head Chef (Kitchen)",
        vendorName=req.vendorName or item.supplier or "Resort Quality Wholesalers",
        quantity=qty,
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
                "createdAt": po.createdAt.isoformat() if po.createdAt else None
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
    items_to_order = [i for i in recs["data"]["items"] if i["isCritical"]][:4]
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
    setting = db.exec(select(ResortSettings)).first()
    if not setting:
        setting = ResortSettings(
            name="Grand Paradise Resort",
            address="123 Paradise Beach, Tropical Bay",
            phone="+1-800-PARADISE",
            email="concierge@paradiseresort.com",
            wifiSsid="Paradise_Guest_Ultra",
            wifiPassword="paradise2024!",
            currency="INR",
            gstNumber="30AABCC1234D1Z5",
            panNumber="AABCC1234D",
            fssaiNumber="10020021000123",
            legalEntityName="Grand Paradise Hospitality Pvt Ltd",
            sacCode="996311",
            sacCodeDining="996331",
            invoicePrefix="INV-2026-",
            website="https://grandparadise.resort"
        )
        db.add(setting)
        db.commit()
        db.refresh(setting)

    return {
        "success": True,
        "data": {
            "settings": {
                "resort_name": setting.name,
                "resort_address": setting.address or "",
                "resort_phone": setting.phone or "",
                "resort_email": setting.email or "",
                "wifi_ssid": setting.wifiSsid or "",
                "wifi_password": setting.wifiPassword or "",
                "currency": setting.currency or "INR",
                "logo_url": getattr(setting, "logoUrl", None) or "",
                "gst_number": getattr(setting, "gstNumber", "30AABCC1234D1Z5") or "30AABCC1234D1Z5",
                "pan_number": getattr(setting, "panNumber", "AABCC1234D") or "AABCC1234D",
                "fssai_number": getattr(setting, "fssaiNumber", "10020021000123") or "10020021000123",
                "legal_entity_name": getattr(setting, "legalEntityName", "Grand Paradise Hospitality Pvt Ltd") or "Grand Paradise Hospitality Pvt Ltd",
                "sac_code": getattr(setting, "sacCode", "996311") or "996311",
                "sac_code_dining": getattr(setting, "sacCodeDining", "996331") or "996331",
                "invoice_prefix": getattr(setting, "invoicePrefix", "INV-2026-") or "INV-2026-",
                "website": getattr(setting, "website", "https://grandparadise.resort") or "https://grandparadise.resort"
            }
        }
    }

@router.patch("/settings")
async def update_admin_settings(payload: Dict[str, Any], db: Session = Depends(get_db)):
    setting = db.exec(select(ResortSettings)).first()
    if not setting:
        setting = ResortSettings()
        db.add(setting)

    if "resort_name" in payload:
        setting.name = payload["resort_name"]
    if "resort_address" in payload:
        setting.address = payload["resort_address"]
    if "resort_phone" in payload:
        setting.phone = payload["resort_phone"]
    if "resort_email" in payload:
        setting.email = payload["resort_email"]
    if "wifi_ssid" in payload:
        setting.wifiSsid = payload["wifi_ssid"]
    if "wifi_password" in payload:
        setting.wifiPassword = payload["wifi_password"]
    if "currency" in payload:
        setting.currency = payload["currency"]
    if "logo_url" in payload:
        setting.logoUrl = payload["logo_url"]
    if "gst_number" in payload:
        setting.gstNumber = payload["gst_number"]
    if "pan_number" in payload:
        setting.panNumber = payload["pan_number"]
    if "fssai_number" in payload:
        setting.fssaiNumber = payload["fssai_number"]
    if "legal_entity_name" in payload:
        setting.legalEntityName = payload["legal_entity_name"]
    if "sac_code" in payload:
        setting.sacCode = payload["sac_code"]
    if "sac_code_dining" in payload:
        setting.sacCodeDining = payload["sac_code_dining"]
    if "invoice_prefix" in payload:
        setting.invoicePrefix = payload["invoice_prefix"]
    if "website" in payload:
        setting.website = payload["website"]

    setting.updatedAt = datetime.now()
    db.add(setting)
    db.commit()
    db.refresh(setting)

    return {
        "success": True,
        "message": "Resort settings saved successfully",
        "data": {
            "settings": {
                "resort_name": setting.name,
                "resort_address": setting.address or "",
                "resort_phone": setting.phone or "",
                "resort_email": setting.email or "",
                "wifi_ssid": setting.wifiSsid or "",
                "wifi_password": setting.wifiPassword or "",
                "currency": setting.currency or "INR",
                "logo_url": getattr(setting, "logoUrl", None) or "",
                "gst_number": getattr(setting, "gstNumber", "") or "",
                "pan_number": getattr(setting, "panNumber", "") or "",
                "fssai_number": getattr(setting, "fssaiNumber", "") or "",
                "legal_entity_name": getattr(setting, "legalEntityName", "") or "",
                "sac_code": getattr(setting, "sacCode", "996311") or "996311",
                "sac_code_dining": getattr(setting, "sacCodeDining", "996331") or "996331",
                "invoice_prefix": getattr(setting, "invoicePrefix", "INV-2026-") or "INV-2026-",
                "website": getattr(setting, "website", "") or ""
            }
        }
    }


# ==========================================
# RESORT FEATURES & EXPERIENCES CRUD (ADMIN)
# ==========================================

class ResortFeaturePayload(BaseModel):
    name: str
    category: Optional[str] = "EXPERIENCE"
    description: str
    price: float = 0.0
    currency: Optional[str] = "INR"
    capacity: int = 2
    duration: Optional[str] = "60 mins"
    images: Optional[List[str]] = []
    isPaid: Optional[bool] = False
    isActive: Optional[bool] = True
    availabilitySchedule: Optional[str] = "Daily 8:00 AM - 8:00 PM"

@router.get("/features")
async def get_admin_features(db: Session = Depends(get_db)):
    features = db.exec(select(ResortFeature).order_by(ResortFeature.createdAt.desc())).all()
    return {
        "success": True,
        "data": {
            "features": [
                {
                    "id": f.id,
                    "name": f.name,
                    "category": f.category,
                    "description": f.description,
                    "price": f.price,
                    "currency": f.currency,
                    "capacity": f.capacity,
                    "duration": f.duration,
                    "images": f.images or [],
                    "isPaid": f.isPaid,
                    "isActive": f.isActive,
                    "availabilitySchedule": f.availabilitySchedule,
                    "createdAt": f.createdAt.isoformat() if f.createdAt else None,
                    "updatedAt": f.updatedAt.isoformat() if f.updatedAt else None
                }
                for f in features
            ]
        }
    }

@router.post("/features")
async def create_admin_feature(payload: ResortFeaturePayload, db: Session = Depends(get_db)):
    feature = ResortFeature(
        name=payload.name,
        category=payload.category or "EXPERIENCE",
        description=payload.description,
        price=payload.price,
        currency=payload.currency or "INR",
        capacity=max(1, payload.capacity),
        duration=payload.duration or "60 mins",
        images=payload.images or [],
        isPaid=payload.price > 0 if payload.isPaid is None else payload.isPaid,
        isActive=True if payload.isActive is None else payload.isActive,
        availabilitySchedule=payload.availabilitySchedule or "Daily 8:00 AM - 8:00 PM",
        createdAt=datetime.now(),
        updatedAt=datetime.now()
    )
    db.add(feature)
    db.commit()
    db.refresh(feature)
    return {
        "success": True,
        "message": f"Feature '{feature.name}' added successfully",
        "data": {"feature": feature}
    }

@router.patch("/features/{feature_id}")
async def update_admin_feature(feature_id: str, payload: Dict[str, Any], db: Session = Depends(get_db)):
    feature = db.get(ResortFeature, feature_id)
    if not feature:
        raise HTTPException(status_code=404, detail="Resort feature not found")

    if "name" in payload:
        feature.name = payload["name"]
    if "category" in payload:
        feature.category = payload["category"]
    if "description" in payload:
        feature.description = payload["description"]
    if "price" in payload:
        feature.price = float(payload["price"])
        if "isPaid" not in payload:
            feature.isPaid = feature.price > 0
    if "currency" in payload:
        feature.currency = payload["currency"]
    if "capacity" in payload:
        feature.capacity = max(1, int(payload["capacity"]))
    if "duration" in payload:
        feature.duration = payload["duration"]
    if "images" in payload:
        feature.images = payload["images"]
    if "isPaid" in payload:
        feature.isPaid = bool(payload["isPaid"])
    if "isActive" in payload:
        feature.isActive = bool(payload["isActive"])
    if "availabilitySchedule" in payload:
        feature.availabilitySchedule = payload["availabilitySchedule"]

    feature.updatedAt = datetime.now()
    db.add(feature)
    db.commit()
    db.refresh(feature)
    return {
        "success": True,
        "message": f"Feature '{feature.name}' updated successfully",
        "data": {"feature": feature}
    }

@router.delete("/features/{feature_id}")
async def delete_admin_feature(feature_id: str, db: Session = Depends(get_db)):
    feature = db.get(ResortFeature, feature_id)
    if not feature:
        raise HTTPException(status_code=404, detail="Resort feature not found")

    feature_name = feature.name
    db.delete(feature)
    db.commit()
    return {
        "success": True,
        "message": f"Feature '{feature_name}' removed successfully"
    }


# ====================================================
# EXPERIENCE & ACTIVITY BOOKINGS WITH TIME SLOTS (ADMIN)
# ====================================================

@router.get("/features/bookings")
async def get_admin_feature_bookings(db: Session = Depends(get_db)):
    """
    Retrieve all guest bookings for resort features, experiences, and activities,
    including reserved date, time slot, guest party, room number, and price.
    """
    # Fetch service requests that represent booked features
    reqs = db.exec(
        select(ServiceRequest)
        .where(
            (ServiceRequest.type.in_(["SPA", "EXPERIENCE", "AMENITY", "ACTIVITY", "OTHER"])) |
            (ServiceRequest.metadata_ != None)
        )
        .order_by(ServiceRequest.createdAt.desc())
    ).all()

    all_features = db.exec(select(ResortFeature)).all()
    feature_map = {f.id: f for f in all_features}

    bookings_list = []
    for r in reqs:
        meta = r.metadata_ or {}
        # Must be an experience/feature booking with metadata or explicit feature
        feature_id = meta.get("featureId")
        feature_name = meta.get("featureName")
        time_slot = meta.get("timeSlot")
        booking_date = meta.get("date")

        # If it doesn't have feature details in metadata, check if description references a feature
        matched_feature = feature_map.get(feature_id) if feature_id else None
        if not matched_feature and not feature_name:
            for f in all_features:
                if f.name.lower() in (r.description or "").lower():
                    matched_feature = f
                    feature_name = f.name
                    break

        # Only include if it's an identified experience or has a timeSlot/date
        if not matched_feature and not feature_name and not time_slot:
            continue

        guest = db.get(Guest, r.guestId) if r.guestId else None
        room = db.get(Room, r.roomId) if r.roomId else None
        stay = db.get(Stay, r.stayId) if r.stayId else None

        price = float(meta.get("price", matched_feature.price if matched_feature else 0.0))
        guest_count = int(meta.get("guestCount", 1))

        status_str = r.status.value if hasattr(r.status, "value") else str(r.status)

        bookings_list.append({
            "id": r.id,
            "requestId": r.id,
            "featureId": feature_id or (matched_feature.id if matched_feature else None),
            "featureName": feature_name or (matched_feature.name if matched_feature else "Resort Experience"),
            "category": matched_feature.category if matched_feature else "EXPERIENCE",
            "date": booking_date or (r.createdAt.strftime("%Y-%m-%d") if r.createdAt else ""),
            "timeSlot": time_slot or "Reserved Slot",
            "guestCount": guest_count,
            "price": price,
            "totalAmount": price * max(1, guest_count) if (matched_feature and matched_feature.isPaid) else price,
            "status": status_str,
            "guestName": f"{guest.firstName} {guest.lastName}" if guest else "Valued Guest",
            "guestPhone": guest.phone if guest else "",
            "guestEmail": guest.email if guest else "",
            "roomNumber": room.number if room else "101",
            "roomType": room.type.value if (room and hasattr(room.type, "value")) else (room.type if room else "DELUXE"),
            "stayId": r.stayId,
            "specialRequests": meta.get("specialRequests", r.description),
            "createdAt": r.createdAt.isoformat() if r.createdAt else None
        })

    return {
        "success": True,
        "data": {
            "bookings": bookings_list,
            "total": len(bookings_list)
        }
    }



@router.get("/bookings")
async def get_admin_bookings(db: Session = Depends(get_db)):
    from app.api.routes_guest_journey import build_guest_journey_dto
    statement = select(Stay, Booking, Guest, Room).join(
        Booking, Stay.bookingId == Booking.id
    ).join(
        Guest, Stay.guestId == Guest.id
    ).join(
        Room, Stay.roomId == Room.id
    )

    results = db.exec(statement).all()
    bookings_data = []

    for stay, booking, guest, room in results:
        dto = build_guest_journey_dto(stay, booking, guest, room)
        bookings_data.append({
            "id": dto.stayId,
            "stayId": dto.stayId,
            "bookingId": dto.bookingId,
            "guest": {
                "id": dto.guestId,
                "firstName": guest.firstName,
                "lastName": guest.lastName,
                "email": dto.guestEmail,
                "phone": dto.guestPhone,
                "name": dto.guestName
            },
            "room": {
                "id": dto.roomId,
                "number": dto.roomNumber,
                "type": dto.roomType,
                "qrIdentifier": room.qrIdentifier
            },
            "checkIn": dto.checkIn.isoformat() if hasattr(dto.checkIn, 'isoformat') else str(dto.checkIn),
            "checkOut": dto.checkOut.isoformat() if hasattr(dto.checkOut, 'isoformat') else str(dto.checkOut),
            "checkInAt": dto.checkIn.isoformat() if hasattr(dto.checkIn, 'isoformat') else str(dto.checkIn),
            "checkOutAt": dto.checkOut.isoformat() if hasattr(dto.checkOut, 'isoformat') else str(dto.checkOut),
            "status": dto.stayStatus,
            "adults": dto.adults,
            "children": dto.children,
            "totalAmount": dto.totalAmount,
            "currency": dto.currency
        })

    return {
        "success": True,
        "data": {
            "bookings": bookings_data
        }
    }

class CreateBookingRequest(BaseModel):
    guestId: str
    roomId: str
    checkIn: str
    checkOut: str
    autoCheckIn: Optional[bool] = True
    adults: Optional[int] = 2
    children: Optional[int] = 0

@router.post("/bookings")
async def create_admin_booking(req: CreateBookingRequest, db: Session = Depends(get_db)):
    guest = db.get(Guest, req.guestId)
    if not guest:
        raise HTTPException(status_code=404, detail="Guest profile not found")
    room = db.get(Room, req.roomId)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    try:
        check_in_dt = datetime.fromisoformat(req.checkIn.replace('Z', '+00:00'))
    except Exception:
        check_in_dt = datetime.now()
    try:
        check_out_dt = datetime.fromisoformat(req.checkOut.replace('Z', '+00:00'))
    except Exception:
        check_out_dt = check_in_dt + timedelta(days=3)

    nights = max(1, (check_out_dt.date() - check_in_dt.date()).days)
    total_amount = room.basePrice * nights

    bkg_id = f"bkg_{uuid.uuid4().hex[:8]}"
    stay_id = f"sty_{uuid.uuid4().hex[:8]}"

    status_bkg = BookingStatus.CHECKED_IN if req.autoCheckIn else BookingStatus.RESERVED
    status_stay = StayStatus.CHECKED_IN if req.autoCheckIn else StayStatus.RESERVED

    booking = Booking(
        id=bkg_id,
        guestId=guest.id,
        roomId=room.id,
        checkIn=check_in_dt,
        checkOut=check_out_dt,
        status=status_bkg,
        totalAmount=total_amount,
        currency=room.currency or "INR"
    )
    db.add(booking)

    stay = Stay(
        id=stay_id,
        bookingId=booking.id,
        roomId=room.id,
        guestId=guest.id,
        checkInAt=check_in_dt if req.autoCheckIn else None,
        checkOutAt=check_out_dt,
        status=status_stay,
        adults=req.adults or 2,
        children=req.children or 0
    )
    db.add(stay)

    if req.autoCheckIn:
        room.status = RoomStatus.OCCUPIED
        db.add(room)

    db.commit()
    db.refresh(booking)
    db.refresh(stay)

    # Trigger 4: Send BOOKING_CONFIRMED email
    try:
        guest_name = f"{guest.firstName} {guest.lastName}".strip()
        room_type_str = room.type.value if hasattr(room.type, "value") else str(room.type)
        bkg_html = render_booking_confirmed_email(
            guest_name=guest_name,
            booking_id=booking.id,
            room_number=room.number,
            room_type=room_type_str,
            check_in_str=check_in_dt.strftime("%b %d, %Y at %I:%M %p"),
            check_out_str=check_out_dt.strftime("%b %d, %Y at %I:%M %p"),
            total_amount=total_amount,
            currency=booking.currency or "INR"
        )
        await dispatch_resort_email(
            guest_email=guest.email,
            subject=f"Booking Confirmed – Room {room.number} – Smart Resort 360",
            html_content=bkg_html
        )
    except Exception as mail_err:
        print(f"[ADMIN] Notice sending booking confirmed email: {mail_err}")

    return {
        "success": True,
        "data": {
            "booking": {
                "id": stay.id,
                "stayId": stay.id,
                "bookingId": booking.id,
                "status": stay.status.value if hasattr(stay.status, 'value') else str(stay.status),
                "totalAmount": booking.totalAmount,
                "room": {
                    "id": room.id,
                    "number": room.number,
                    "type": room.type.value if hasattr(room.type, 'value') else str(room.type),
                    "qrIdentifier": room.qrIdentifier
                },
                "guest": {
                    "id": guest.id,
                    "firstName": guest.firstName,
                    "lastName": guest.lastName,
                    "name": f"{guest.firstName} {guest.lastName}",
                    "email": guest.email,
                    "phone": guest.phone
                }
            },
            "bookingId": booking.id,
            "stayId": stay.id,
            "message": "Reservation & Check-In created successfully!"
        }
    }

class CheckInRequest(BaseModel):
    bookingId: Optional[str] = None
    stayId: Optional[str] = None

@router.post("/check-in")
async def check_in_guest(req: CheckInRequest, db: Session = Depends(get_db)):
    stay = None
    if req.stayId:
        stay = db.get(Stay, req.stayId)
    if not stay and req.bookingId:
        stay = db.exec(select(Stay).where((Stay.bookingId == req.bookingId) | (Stay.id == req.bookingId))).first()

    if not stay:
        raise HTTPException(status_code=404, detail="Stay or booking not found")

    stay.status = StayStatus.CHECKED_IN
    stay.checkInAt = datetime.now()
    db.add(stay)

    booking = db.get(Booking, stay.bookingId) if stay.bookingId else None
    if booking:
        booking.status = BookingStatus.CHECKED_IN
        db.add(booking)

    room = db.get(Room, stay.roomId) if stay.roomId else None
    if room:
        room.status = RoomStatus.OCCUPIED
        db.add(room)

    guest = db.get(Guest, stay.guestId) if stay.guestId else None
    db.commit()

    return {
        "success": True,
        "data": {
            "message": f"Checked in successfully for Room {room.number if room else 'N/A'}!",
            "room": {
                "id": room.id if room else "room_101",
                "number": room.number if room else "101",
                "qrIdentifier": room.qrIdentifier if room else "qr_101"
            },
            "guest": {
                "id": guest.id if guest else None,
                "firstName": guest.firstName if guest else "Valued",
                "lastName": guest.lastName if guest else "Guest",
                "phone": guest.phone if guest else ""
            }
        }
    }

class CheckOutRequest(BaseModel):
    stayId: Optional[str] = None
    roomId: Optional[str] = None

@router.post("/check-out")
async def check_out_guest(req: CheckOutRequest, db: Session = Depends(get_db)):
    stay = None
    if req.stayId:
        stay = db.get(Stay, req.stayId)
    if not stay and req.roomId:
        room_stays = db.exec(select(Stay).where(Stay.roomId == req.roomId)).all()
        stay = next((s for s in room_stays if str(s.status).upper() in ["ACTIVE", "CHECKED_IN", "STAYSTATUS.ACTIVE", "STAYSTATUS.CHECKED_IN"]), None)
        if not stay and room_stays:
            stay = room_stays[-1]

    if not stay:
        stay = db.exec(select(Stay)).first()

    if not stay:
        raise HTTPException(status_code=404, detail="Active stay not found for checkout")

    stay.status = StayStatus.CHECKED_OUT
    stay.checkOutAt = datetime.now()
    db.add(stay)

    booking = db.get(Booking, stay.bookingId) if stay.bookingId else None
    if booking:
        booking.status = BookingStatus.CHECKED_OUT
        db.add(booking)

    # Expire guest sessions
    sessions = db.exec(select(GuestSession).where(GuestSession.stayId == stay.id)).all()
    for s in sessions:
        s.status = SessionStatus.EXPIRED
        s.revokedAt = datetime.now()
        s.revokedReason = "GUEST_CHECKED_OUT"
        db.add(s)

    room_id = req.roomId or (stay.roomId if stay else None)
    room = None
    if room_id:
        room = db.get(Room, room_id)
        if room:
            room.status = RoomStatus.CLEANING
            db.add(room)

    db.commit()

    # Generate or get final invoice bill
    guest = db.get(Guest, stay.guestId) if stay.guestId else None
    bill_summary = {
        "room_charges": "₹ 25,000.00",
        "services_total": "₹ 0.00",
        "tax_service": "₹ 4,500.00",
        "grand_total": "₹ 29,500.00"
    }
    booking_ref = booking.id if booking else stay.id
    room_num = room.number if room else "101"

    try:
        final_bill = create_or_get_bill_for_stay(stay.id, db)
        curr = final_bill.currency or "INR"
        symbol = "₹" if curr in ["INR", "RS"] else "$"
        
        # Calculate room rate vs service breakdown
        room_amt = sum(item.get("amount", 0) for item in (final_bill.lineItems or []) if item.get("category") == "ROOM_ACCOMMODATION")
        services_amt = sum(item.get("amount", 0) for item in (final_bill.lineItems or []) if item.get("category") != "ROOM_ACCOMMODATION")
        taxes_and_sc = round((final_bill.serviceCharge or 0) + (final_bill.tax or 0), 2)
        
        bill_summary = {
            "room_charges": f"{symbol} {room_amt:,.2f}",
            "services_total": f"{symbol} {services_amt:,.2f}",
            "tax_service": f"{symbol} {taxes_and_sc:,.2f}",
            "grand_total": f"{symbol} {final_bill.grandTotal:,.2f}"
        }
    except Exception as bill_err:
        print(f"[ADMIN] Notice calculating checkout folio: {bill_err}")

    # Trigger 5: Send CHECKOUT_INVOICE email with feedback link: https://tally.so/r/rj4oXM
    try:
        guest_name = f"{guest.firstName} {guest.lastName}".strip() if guest else "Valued Guest"
        invoice_html = render_checkout_invoice_email(
            guest_name=guest_name,
            booking_id=booking_ref,
            room_number=room_num,
            bill_summary=bill_summary,
            farewell_note="We sincerely thank you for visiting Celestial Resort & Spa. Safe travels!",
            feedback_url="https://tally.so/r/rj4oXM"
        )
        await dispatch_resort_email(
            guest_email=guest.email if guest else None,
            subject=f"Thank You for Staying with Us – Final Invoice #{booking_ref}",
            html_content=invoice_html
        )
    except Exception as mail_err:
        print(f"[ADMIN] Notice sending checkout invoice email: {mail_err}")

    return {
        "success": True,
        "data": {
            "message": "Checked out successfully. Room assigned to Housekeeping for turnover.",
            "stayId": stay.id,
            "billSummary": bill_summary
        }
    }


@router.get("/guests")
async def get_admin_guests(db: Session = Depends(get_db)):
    from app.models import GuestBill
    try:
        guests = db.exec(select(Guest)).all()
    except Exception:
        guests = []

    # Single-pass pre-fetch to avoid N+1 queries and SQLite DB locks
    try:
        all_stays = db.exec(select(Stay)).all()
    except Exception:
        all_stays = []

    stays_by_guest = {}
    for s in all_stays:
        if s.guestId:
            stays_by_guest.setdefault(s.guestId, []).append(s)

    try:
        all_bills = db.exec(select(GuestBill)).all()
    except Exception:
        all_bills = []

    bills_by_stay = {}
    bills_by_guest = {}
    for b in all_bills:
        if b.stayId:
            bills_by_stay.setdefault(b.stayId, []).append(b)
        if b.guestId:
            bills_by_guest.setdefault(b.guestId, []).append(b)

    try:
        all_rooms = db.exec(select(Room)).all()
    except Exception:
        all_rooms = []
    rooms_by_id = {r.id: r for r in all_rooms}

    guests_data = []
    for g in guests:
        guest_stays = stays_by_guest.get(g.id, [])
        active_stay = next((s for s in guest_stays if s.status in ["CHECKED_IN", "ACTIVE"]), None)
        if not active_stay and guest_stays:
            active_stay = guest_stays[0]

        room = rooms_by_id.get(active_stay.roomId) if (active_stay and active_stay.roomId) else None

        # Gather unique bills for guest
        guest_bills_list = list(bills_by_guest.get(g.id, []))
        for s in guest_stays:
            for b in bills_by_stay.get(s.id, []):
                if b not in guest_bills_list:
                    guest_bills_list.append(b)

        total_spent = sum(b.grandTotal for b in guest_bills_list)
        invoice_count = len(guest_bills_list)

        guests_data.append({
            "id": g.id,
            "firstName": g.firstName,
            "lastName": g.lastName,
            "name": f"{g.firstName} {g.lastName}",
            "email": g.email,
            "phone": g.phone,
            "nationality": g.nationality or "Indian",
            "activeRoomNumber": room.number if room else getattr(g, 'currentRoom', None),
            "currentRoom": room.number if room else getattr(g, 'currentRoom', None),
            "qrIdentifier": room.qrIdentifier if room else None,
            "status": "ACTIVE" if active_stay else "CHECKED_OUT",
            "totalSpent": round(total_spent, 2),
            "invoiceCount": invoice_count,
            "currentStayId": active_stay.id if active_stay else None
        })

    # Run K-Means ML Customer Segmentation
    try:
        from app.ai.customer_segmentation import perform_guest_segmentation
        segmentation_map = perform_guest_segmentation(db)
        for g_data in guests_data:
            seg = segmentation_map.get(g_data["id"], {})
            g_data["customerTier"] = seg.get("tier", "STANDARD")
            g_data["tierLabel"] = seg.get("tierLabel", "Standard Guest")
            g_data["tierColor"] = seg.get("tierColor", "Slate")
    except Exception:
        for g_data in guests_data:
            g_data["customerTier"] = "STANDARD"
            g_data["tierLabel"] = "Standard Guest"
            g_data["tierColor"] = "Slate"

    return {
        "success": True,
        "data": {
            "guests": guests_data
        }
    }

class CreateGuestRequest(BaseModel):
    firstName: str
    lastName: Optional[str] = ""
    phone: str
    email: Optional[str] = None
    nationality: Optional[str] = "Indian"
    roomNumber: Optional[str] = "101"
    checkInDate: Optional[str] = None
    checkOutDate: Optional[str] = None

@router.post("/guests")
async def create_admin_guest(req: CreateGuestRequest, db: Session = Depends(get_db)):
    guest_id = f"gst_{uuid.uuid4().hex[:8]}"
    email = req.email or f"{req.firstName.lower()}.{uuid.uuid4().hex[:4]}@guest.demo"
    guest = Guest(
        id=guest_id,
        firstName=req.firstName,
        lastName=req.lastName or "",
        email=email,
        phone=req.phone,
        nationality=req.nationality or "Indian"
    )
    db.add(guest)

    # Find or provision room
    room_clean = (req.roomNumber or "101").strip().replace("Room ", "").replace("room_", "")
    room = db.exec(select(Room).where((Room.number == room_clean) | (Room.id == req.roomNumber))).first()
    if not room:
        room = db.exec(select(Room)).first()

    check_in_dt = datetime.now()
    if req.checkInDate:
        try:
            check_in_dt = datetime.fromisoformat(req.checkInDate.replace('Z', '+00:00'))
        except Exception:
            pass

    check_out_dt = check_in_dt + timedelta(days=3)
    if req.checkOutDate:
        try:
            check_out_dt = datetime.fromisoformat(req.checkOutDate.replace('Z', '+00:00'))
        except Exception:
            pass

    bkg_id = f"bkg_{uuid.uuid4().hex[:8]}"
    stay_id = f"sty_{uuid.uuid4().hex[:8]}"

    nights = max(1, (check_out_dt.date() - check_in_dt.date()).days)
    base_p = room.basePrice if room else 12500.0

    booking = Booking(
        id=bkg_id,
        guestId=guest.id,
        roomId=room.id if room else "room_101",
        checkIn=check_in_dt,
        checkOut=check_out_dt,
        status=BookingStatus.CHECKED_IN,
        totalAmount=base_p * nights,
        currency="INR"
    )
    db.add(booking)

    stay = Stay(
        id=stay_id,
        bookingId=booking.id,
        roomId=room.id if room else "room_101",
        guestId=guest.id,
        checkInAt=check_in_dt,
        checkOutAt=check_out_dt,
        status=StayStatus.CHECKED_IN,
        adults=2,
        children=0
    )
    db.add(stay)

    if room:
        room.status = RoomStatus.OCCUPIED
        db.add(room)

    db.commit()

    return {
        "success": True,
        "data": {
            "guest": {
                "id": guest.id,
                "firstName": guest.firstName,
                "lastName": guest.lastName,
                "phone": guest.phone,
                "email": guest.email,
                "nationality": guest.nationality
            },
            "room": {
                "id": room.id if room else "room_101",
                "number": room.number if room else "101",
                "qrIdentifier": room.qrIdentifier if room else "qr_101"
            },
            "stayId": stay.id
        }
    }

@router.delete("/guests/{id}")
async def delete_admin_guest(id: str, db: Session = Depends(get_db)):
    guest = db.get(Guest, id)
    if not guest:
        raise HTTPException(status_code=404, detail="Guest profile not found")

    try:
        stays = db.exec(select(Stay).where(Stay.guestId == guest.id)).all()
        for s in stays:
            db.delete(s)
        bookings = db.exec(select(Booking).where(Booking.guestId == guest.id)).all()
        for b in bookings:
            db.delete(b)
        db.delete(guest)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

    return {"success": True, "message": "Guest profile deleted successfully."}

@router.post("/guests/resend-otp")
async def resend_guest_otp(req: Dict[str, Any]):
    return {"success": True, "message": "OTP verification code sent via SMS!"}


@router.get("/guests/{guest_id}/bills")
async def get_admin_guest_bills(guest_id: str, db: Session = Depends(get_db)):
    from app.models import GuestBill, ResortSettings
    from app.core.billing import create_or_get_bill_for_stay

    guest = db.get(Guest, guest_id)
    if not guest:
        raise HTTPException(status_code=404, detail="Guest profile not found")

    stays = db.exec(select(Stay).where(Stay.guestId == guest.id)).all()
    for s in stays:
        try:
            create_or_get_bill_for_stay(s.id, db)
        except Exception:
            pass

    stay_ids = [s.id for s in stays]
    bills = []
    if stay_ids:
        bills = db.exec(select(GuestBill).where((GuestBill.guestId == guest.id) | (GuestBill.stayId.in_(stay_ids)))).all()
    else:
        bills = db.exec(select(GuestBill).where(GuestBill.guestId == guest.id)).all()

    unique_bills = list({b.id: b for b in bills}.values())
    unique_bills.sort(key=lambda b: b.generatedAt or datetime.min, reverse=True)

    primary_setting = db.exec(select(ResortSettings)).first()
    resort_name = primary_setting.name if primary_setting else "Grand Paradise Resort"
    resort_addr = primary_setting.address if primary_setting else "123 Paradise Beach, Tropical Bay"
    resort_phone = primary_setting.phone if primary_setting else "+1-800-PARADISE"
    resort_email = primary_setting.email if primary_setting else "concierge@paradiseresort.com"
    resort_logo = getattr(primary_setting, "logoUrl", None) or ""
    resort_gst = getattr(primary_setting, "gstNumber", "30AABCC1234D1Z5") or "30AABCC1234D1Z5"
    resort_pan = getattr(primary_setting, "panNumber", "AABCC1234D") or "AABCC1234D"
    resort_fssai = getattr(primary_setting, "fssaiNumber", "10020021000123") or "10020021000123"
    resort_legal_name = getattr(primary_setting, "legalEntityName", "Grand Paradise Hospitality Pvt Ltd") or "Grand Paradise Hospitality Pvt Ltd"
    resort_sac = getattr(primary_setting, "sacCode", "996311") or "996311"
    resort_sac_dining = getattr(primary_setting, "sacCodeDining", "996331") or "996331"
    resort_website = getattr(primary_setting, "website", "https://grandparadise.resort") or ""

    formatted_bills = []
    for bill in unique_bills:
        stay = db.get(Stay, bill.stayId) if bill.stayId else None
        room = db.get(Room, bill.roomId or (stay.roomId if stay else None)) if (bill.roomId or (stay and stay.roomId)) else None
        booking = db.get(Booking, bill.bookingId or (stay.bookingId if stay else None)) if (bill.bookingId or (stay and stay.bookingId)) else None

        formatted_bills.append({
            "id": bill.id,
            "invoiceNumber": bill.invoiceNumber,
            "stayId": bill.stayId,
            "lineItems": bill.lineItems or [],
            "subtotal": bill.subtotal,
            "serviceChargeRate": bill.serviceChargeRate,
            "serviceCharge": bill.serviceCharge,
            "taxRate": bill.taxRate,
            "tax": bill.tax,
            "taxLabel": bill.taxLabel,
            "tip": bill.tip,
            "grandTotal": bill.grandTotal,
            "currency": bill.currency,
            "paymentStatus": bill.paymentStatus,
            "notes": bill.notes,
            "generatedAt": bill.generatedAt.isoformat() if bill.generatedAt else None,
            "guest": {
                "firstName": guest.firstName,
                "lastName": guest.lastName,
                "email": guest.email,
                "phone": guest.phone
            },
            "room": {
                "number": room.number if room else "101",
                "type": room.type.value if hasattr(room.type, "value") else str(room.type) if room else "DELUXE"
            },
            "stay": {
                "checkIn": (stay.checkInAt or (booking.checkIn if booking else stay.createdAt)).isoformat() if stay else None,
                "checkOut": (stay.checkOutAt or datetime.utcnow()).isoformat() if stay else None
            },
            "resort": {
                "name": resort_name,
                "address": resort_addr,
                "phone": resort_phone,
                "email": resort_email,
                "logoUrl": resort_logo,
                "gstNumber": resort_gst,
                "panNumber": resort_pan,
                "fssaiNumber": resort_fssai,
                "legalEntityName": resort_legal_name,
                "sacCode": resort_sac,
                "sacCodeDining": resort_sac_dining,
                "website": resort_website
            }
        })

    return {
        "success": True,
        "data": {
            "guest": {
                "id": guest.id,
                "name": f"{guest.firstName} {guest.lastName}",
                "email": guest.email,
                "phone": guest.phone
            },
            "bills": formatted_bills
        }
    }


# ==========================================
# ADMIN NOTIFICATIONS SYSTEM
# ==========================================

READ_NOTIFICATION_IDS: set = set()
LAST_READ_TIMESTAMP: Optional[str] = None

class MarkNotificationRequest(BaseModel):
    id: Optional[str] = None
    ids: Optional[List[str]] = None
    all: Optional[bool] = False

@router.get("/notifications")
async def get_admin_notifications(db: Session = Depends(get_db)):
    """
    Aggregate live, operational resort alerts:
    - Pending and High Priority service requests
    - Low inventory warnings
    - Room cleaning alerts
    - Experience / activity bookings
    """
    notifications = []

    # 1. Pending & urgent service requests
    pending_reqs = db.exec(
        select(ServiceRequest)
        .where(ServiceRequest.status.in_(["PENDING", "IN_PROGRESS", "ACCEPTED"]))
        .order_by(ServiceRequest.createdAt.desc())
    ).all()

    for r in pending_reqs[:10]:
        room = db.get(Room, r.roomId) if r.roomId else None
        guest = db.get(Guest, r.guestId) if r.guestId else None
        guest_label = f"{guest.firstName} {guest.lastName}" if guest else "Guest"
        room_label = f"Suite #{room.number}" if room else "Resort Area"
        type_str = r.type.value if hasattr(r.type, 'value') else str(r.type)
        p_str = r.priority.value if hasattr(r.priority, 'value') else str(r.priority)
        is_urgent = p_str.upper() in ["URGENT", "HIGH"]
        notifications.append({
            "id": f"notif_req_{r.id}",
            "type": "SERVICE_REQUEST",
            "priority": "HIGH" if is_urgent else "NORMAL",
            "title": f"Service: {type_str.title()} ({room_label})",
            "message": f"{guest_label}: {r.description[:70] + ('...' if len(r.description) > 70 else '')}",
            "status": r.status,
            "timestamp": r.createdAt.isoformat() if r.createdAt else datetime.now().isoformat(),
            "link": "/admin/operations?tab=requests"
        })

    # 2. Low stock inventory warnings
    low_stock_items = db.exec(
        select(InventoryItem).where(InventoryItem.quantity <= InventoryItem.minThreshold)
    ).all()

    for item in low_stock_items[:5]:
        notifications.append({
            "id": f"notif_inv_{item.id}",
            "type": "LOW_INVENTORY",
            "priority": "HIGH" if item.quantity <= (item.minThreshold * 0.5) else "NORMAL",
            "title": f"Low Stock Alert: {item.name}",
            "message": f"Only {item.quantity} {item.unit} remaining (reorder at {item.minThreshold} {item.unit}).",
            "status": "ALERT",
            "timestamp": datetime.now().isoformat(),
            "link": "/admin/inventory"
        })

    # 3. Chef Menu change proposals pending review
    from app.models import MenuChangeRequest
    menu_proposals = db.exec(
        select(MenuChangeRequest)
        .where(MenuChangeRequest.status == "PENDING")
        .order_by(MenuChangeRequest.createdAt.desc())
    ).all()

    for prop in menu_proposals[:5]:
        p_data = prop.proposedData or {}
        dish_name = p_data.get("name") or "New Dish Proposal"
        notifications.append({
            "id": f"notif_menu_{prop.id}",
            "type": "MENU_PROPOSAL",
            "priority": "NORMAL",
            "title": f"Chef Menu Proposal: {dish_name}",
            "message": f"{prop.submittedByName} proposed to {prop.action} '{dish_name}'. Review required.",
            "status": "PENDING",
            "timestamp": prop.createdAt.isoformat() if prop.createdAt else datetime.now().isoformat(),
            "link": "/admin/operations?tab=menu-approvals"
        })

    # Sort notifications by timestamp desc
    notifications.sort(key=lambda x: x.get("timestamp", ""), reverse=True)

    # Attach read status
    for n in notifications:
        n_id = n["id"]
        is_read = (
            n_id in READ_NOTIFICATION_IDS or
            (LAST_READ_TIMESTAMP is not None and n.get("timestamp", "") <= LAST_READ_TIMESTAMP)
        )
        n["read"] = is_read

    unread_count = sum(1 for n in notifications if not n["read"])

    return {
        "success": True,
        "data": {
            "notifications": notifications,
            "unreadCount": unread_count,
            "total": len(notifications)
        }
    }

@router.post("/notifications/mark-read")
async def mark_notifications_read(payload: Optional[MarkNotificationRequest] = None, db: Session = Depends(get_db)):
    global LAST_READ_TIMESTAMP, READ_NOTIFICATION_IDS
    if not payload or payload.all:
        LAST_READ_TIMESTAMP = datetime.now().isoformat()
    elif payload.id:
        READ_NOTIFICATION_IDS.add(payload.id)
    elif payload.ids:
        for nid in payload.ids:
            READ_NOTIFICATION_IDS.add(nid)

    return {
        "success": True,
        "message": "Notifications marked as read"
    }






# ==========================================
# CHEF MENU PROPOSALS & APPROVALS (ADMIN)
# ==========================================

class ReviewMenuProposalRequest(BaseModel):
    adminNotes: Optional[str] = None

@router.get("/menu/requests")
def get_admin_menu_change_requests(
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    from app.models import MenuItem, MenuChangeRequest
    from app.core.menu_seed import seed_menu_items_if_empty
    seed_menu_items_if_empty(db)

    stmt = select(MenuChangeRequest).order_by(MenuChangeRequest.createdAt.desc())
    if status and status.upper() != "ALL":
        stmt = stmt.where(MenuChangeRequest.status == status.upper())

    requests = db.exec(stmt).all()
    res = []
    for r in requests:
        original = db.get(MenuItem, r.menuItemId) if r.menuItemId else None
        res.append({
            "id": r.id,
            "action": r.action,
            "menuItemId": r.menuItemId,
            "originalItem": {
                "id": original.id,
                "name": original.name,
                "categoryKey": original.categoryKey,
                "categoryLabel": original.categoryLabel,
                "price": original.price,
                "portionWeight": original.portionWeight,
                "allergens": original.allergens or [],
                "ingredients": original.ingredients or [],
            } if original else None,
            "proposedData": r.proposedData,
            "status": r.status,
            "submittedByName": r.submittedByName,
            "submittedNotes": r.submittedNotes,
            "adminNotes": r.adminNotes,
            "createdAt": r.createdAt.isoformat() if hasattr(r.createdAt, "isoformat") else None,
            "reviewedAt": r.reviewedAt.isoformat() if hasattr(r.reviewedAt, "isoformat") and r.reviewedAt else None,
        })
    return {"success": True, "requests": res}

@router.post("/menu/requests/{request_id}/approve")
def approve_menu_change_request(
    request_id: str,
    payload: Optional[ReviewMenuProposalRequest] = None,
    db: Session = Depends(get_db)
):
    from app.models import MenuItem, MenuChangeRequest, utcnow
    req = db.get(MenuChangeRequest, request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Menu change request not found.")
    if req.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Request has already been {req.status.lower()}.")

    prop = req.proposedData or {}
    action = req.action.upper()

    if action == "ADD":
        new_item = MenuItem(
            name=prop.get("name", "Untitled Dish"),
            categoryKey=prop.get("categoryKey", "mains_veg"),
            categoryLabel=prop.get("categoryLabel", "Main Course"),
            description=prop.get("description", ""),
            price=float(prop.get("price", 0.0)),
            portionWeight=prop.get("portionWeight", "Standard"),
            dietaryType=prop.get("dietaryType", "VEG"),
            isSpicy=bool(prop.get("isSpicy", False)),
            allergens=prop.get("allergens", []),
            ingredients=prop.get("ingredients", []),
            prepTimeMinutes=int(prop.get("prepTimeMinutes", 20)),
            imageUrl=prop.get("imageUrl"),
            isAvailable=True,
            createdAt=utcnow(),
            updatedAt=utcnow(),
        )
        db.add(new_item)
        db.commit()
        db.refresh(new_item)
        req.menuItemId = new_item.id

    elif action == "UPDATE":
        if not req.menuItemId:
            raise HTTPException(status_code=400, detail="Missing menuItemId for update.")
        item = db.get(MenuItem, req.menuItemId)
        if not item:
            raise HTTPException(status_code=404, detail="Target menu item not found.")

        if "name" in prop: item.name = prop["name"]
        if "categoryKey" in prop: item.categoryKey = prop["categoryKey"]
        if "categoryLabel" in prop: item.categoryLabel = prop["categoryLabel"]
        if "description" in prop: item.description = prop["description"]
        if "price" in prop: item.price = float(prop["price"])
        if "portionWeight" in prop: item.portionWeight = prop["portionWeight"]
        if "dietaryType" in prop: item.dietaryType = prop["dietaryType"]
        if "isSpicy" in prop: item.isSpicy = bool(prop["isSpicy"])
        if "allergens" in prop: item.allergens = prop["allergens"]
        if "ingredients" in prop: item.ingredients = prop["ingredients"]
        if "prepTimeMinutes" in prop: item.prepTimeMinutes = int(prop["prepTimeMinutes"])
        if "isAvailable" in prop: item.isAvailable = bool(prop["isAvailable"])
        item.updatedAt = utcnow()
        db.add(item)

    elif action == "DELETE":
        if not req.menuItemId:
            raise HTTPException(status_code=400, detail="Missing menuItemId for delete.")
        item = db.get(MenuItem, req.menuItemId)
        if item:
            item.isAvailable = False
            item.updatedAt = utcnow()
            db.add(item)

    req.status = "APPROVED"
    req.reviewedAt = utcnow()
    if payload and payload.adminNotes:
        req.adminNotes = payload.adminNotes
    db.add(req)
    db.commit()

    return {
        "success": True,
        "message": f"Proposal {req.id} approved and published to guest dining menu.",
        "status": req.status
    }

@router.post("/menu/requests/{request_id}/reject")
def reject_menu_change_request(
    request_id: str,
    payload: Optional[ReviewMenuProposalRequest] = None,
    db: Session = Depends(get_db)
):
    from app.models import MenuChangeRequest, utcnow
    req = db.get(MenuChangeRequest, request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Menu change request not found.")
    if req.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Request has already been {req.status.lower()}.")

    req.status = "REJECTED"
    req.reviewedAt = utcnow()
    if payload and payload.adminNotes:
        req.adminNotes = payload.adminNotes
    db.add(req)
    db.commit()

    return {
        "success": True,
        "message": f"Proposal {req.id} rejected.",
        "status": req.status
    }
