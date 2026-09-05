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

    settings_rows = db.exec(select(ResortSettings)).all()
    settings_dict = {}
    for s in settings_rows:
        if hasattr(s, 'key') and hasattr(s, 'value'):
            settings_dict[s.key] = s.value
        elif hasattr(s, 'name'):
            settings_dict['resort_name'] = getattr(s, 'name', 'Celestial Resort & Spa')
            settings_dict['resort_address'] = getattr(s, 'address', '')
            settings_dict['resort_phone'] = getattr(s, 'phone', '')
            settings_dict['resort_email'] = getattr(s, 'email', '')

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
                "name": settings_dict.get("resort_name", "Celestial Resort & Spa"),
                "address": settings_dict.get("resort_address", "108 Coastal Ocean Drive, Goa"),
                "phone": settings_dict.get("resort_phone", "+91 832 987 6543"),
                "email": settings_dict.get("resort_email", "concierge@celestialresort.com"),
                "logoUrl": settings_dict.get("bill_logo_url", "")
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




