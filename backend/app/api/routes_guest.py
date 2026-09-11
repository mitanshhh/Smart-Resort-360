from fastapi import APIRouter, Depends, Request, HTTPException
from typing import Optional, List, Dict, Any
from sqlmodel import Session, select
from pydantic import BaseModel
from app.database import get_db
from app.models import Stay, Room, ServiceRequest, Guest, Booking, GuestSession, ResortSettings, StayStatus
from datetime import datetime, timezone

router = APIRouter()

def get_current_guest_stay(request: Request, db: Session = Depends(get_db)) -> Stay:
    # 1. Resolve from room/stay query params or headers FIRST so room parameter overrides stale cookies
    if request:
        try:
            stay_param = request.query_params.get("stayId")
            if stay_param:
                s = db.get(Stay, stay_param)
                if s:
                    return s

            room_param = request.query_params.get("roomCode") or request.query_params.get("room") or request.headers.get("x-room-code")
            if room_param:
                clean_code = str(room_param).strip().replace("room_", "").replace("Room ", "")
                room = db.exec(select(Room).where((Room.number == clean_code) | (Room.qrIdentifier == clean_code) | (Room.id == room_param))).first()
                if room:
                    room_stay = db.exec(
                        select(Stay)
                        .where(Stay.roomId == room.id, Stay.status.in_([StayStatus.CHECKED_IN, StayStatus.ACTIVE]))
                        .order_by(Stay.createdAt.desc())
                    ).first()
                    if not room_stay:
                        room_stay = db.exec(select(Stay).where(Stay.roomId == room.id).order_by(Stay.createdAt.desc())).first()
                    if room_stay:
                        return room_stay
        except Exception:
            db.rollback()
            pass

    # 2. Check guest_session cookie if no explicit URL room parameter was given
    cookie = None
    try:
        if hasattr(request, "cookies"):
            cookie = request.cookies.get("guest_session")
    except Exception:
        cookie = None

    if cookie:
        session_id = cookie.replace("guest_session_", "")
        guest_sess = db.get(GuestSession, session_id)
        if guest_sess and guest_sess.stayId:
            stay = db.get(Stay, guest_sess.stayId)
            if stay:
                return stay

    # Fallback to active stay for smooth guest browsing
    statement = select(Stay)
    stays = db.exec(statement).all()
    if stays:
        return stays[0]

    # Guarantee a valid, persisted stay in the database
    room = db.exec(select(Room)).first()
    if not room:
        room = Room(number="101", floor=1, type="DELUXE", basePrice=150.0, qrCodeUrl="/r/101")
        db.add(room)
        db.commit()
        db.refresh(room)

    guest = db.exec(select(Guest)).first()
    if not guest:
        guest = Guest(email="guest101@resort.demo", phone="+100000000", firstName="Valued", lastName="Guest")
        db.add(guest)
        db.commit()
        db.refresh(guest)

    booking = db.exec(select(Booking)).first()
    if not booking:
        booking = Booking(guestId=guest.id, roomId=room.id, checkIn=datetime.now(), checkOut=datetime.now())
        db.add(booking)
        db.commit()
        db.refresh(booking)

    demo_stay = db.get(Stay, "sty_101")
    if not demo_stay:
        demo_stay = Stay(
            id="sty_101",
            bookingId=booking.id,
            roomId=room.id,
            guestId=guest.id,
            status="CHECKED_IN"
        )
        db.add(demo_stay)
        db.commit()
        db.refresh(demo_stay)

    return demo_stay



@router.get("/stay")
async def get_stay(stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    room = db.get(Room, stay.roomId)
    guest = db.get(Guest, stay.guestId)
    check_in_val = getattr(stay, 'checkInAt', None) or getattr(stay, 'createdAt', datetime.now())
    check_out_val = getattr(stay, 'checkOutAt', None) or (check_in_val)

    from app.models import ResortSettings
    setting = db.exec(select(ResortSettings)).first()
    resort_info = {
        "name": setting.name if setting else "Grand Paradise Resort",
        "address": setting.address if setting else "123 Paradise Beach, Tropical Bay",
        "phone": setting.phone if setting else "+1-800-PARADISE",
        "email": setting.email if setting else "concierge@paradiseresort.com",
        "wifiSsid": setting.wifiSsid if setting else "Paradise_Guest_Ultra",
        "wifiPassword": setting.wifiPassword if setting else "paradise2024!"
    }

    return {
        "success": True,
        "data": {
            "stay": {
                "id": stay.id,
                "roomNumber": room.number if room else "101",
                "checkIn": check_in_val.isoformat() if hasattr(check_in_val, 'isoformat') else str(check_in_val),
                "checkOut": check_out_val.isoformat() if hasattr(check_out_val, 'isoformat') else str(check_out_val),
                "checkOutAt": check_out_val.isoformat() if hasattr(check_out_val, 'isoformat') else str(check_out_val),
            },
            "room": {
                "id": room.id if room else "room_101",
                "number": room.number if room else "101",
                "floor": getattr(room, "floor", 1),
                "capacity": getattr(room, "capacity", 2),
                "amenities": getattr(room, "amenities", []) or [],
                "type": room.type.value if room and hasattr(room.type, 'value') else (str(room.type) if room else "STANDARD"),
                "description": room.description if room else "Deluxe Ocean View Room"
            },
            "guest": {
                "id": guest.id if guest else None,
                "firstName": guest.firstName if guest else "Alex",
                "lastName": guest.lastName if guest else "Rivera",
                "name": f"{guest.firstName} {guest.lastName}" if guest else "Alex Rivera"
            },
            "resort": resort_info
        }
    }


@router.get("/requests")
async def get_guest_requests(stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    statement = select(ServiceRequest).where(
        (ServiceRequest.stayId == stay.id) | 
        (ServiceRequest.roomId == stay.roomId) | 
        (ServiceRequest.guestId == stay.guestId)
    ).order_by(ServiceRequest.createdAt.desc())
    requests = db.exec(statement).all()
    
    return {
        "success": True,
        "data": {
            "requests": [
                {
                    "id": req.id,
                    "type": req.type.value if hasattr(req.type, 'value') else str(req.type),
                    "status": req.status.value if hasattr(req.status, 'value') else str(req.status),
                    "priority": req.priority.value if hasattr(req.priority, 'value') else str(req.priority),
                    "title": req.description[:35] if req.description else str(req.type),
                    "description": req.description,
                    "createdAt": req.createdAt.isoformat() if req.createdAt else None
                } for req in requests
            ]
        }
    }

class CreateRequest(BaseModel):
    type: str
    description: Optional[str] = None
    title: Optional[str] = None
    priority: Optional[str] = "NORMAL"

@router.post("/requests")
async def create_guest_request(req: CreateRequest, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    from app.models import ServiceRequestType, Priority, ServiceRequestStatus
    
    req_type_str = req.type.upper()
    req_type_enum = ServiceRequestType[req_type_str] if req_type_str in ServiceRequestType.__members__ else ServiceRequestType.HOUSEKEEPING

    new_req = ServiceRequest(
        stayId=stay.id,
        roomId=stay.roomId,
        guestId=stay.guestId,
        type=req_type_enum,
        description=req.description or req.title or "Guest Service Request",
        status=ServiceRequestStatus.PENDING,
        priority=Priority.NORMAL
    )
    db.add(new_req)
    db.commit()
    db.refresh(new_req)
    
    return {
        "success": True,
        "data": {
            "request": {
                "id": new_req.id,
                "type": new_req.type.value if hasattr(new_req.type, 'value') else str(new_req.type),
                "status": new_req.status.value if hasattr(new_req.status, 'value') else str(new_req.status),
                "description": new_req.description
            }
        }
    }

class UpdateGuestRequestPayload(BaseModel):
    action: Optional[str] = None
    status: Optional[str] = None

@router.patch("/requests/{id}")
@router.put("/requests/{id}")
@router.delete("/requests/{id}")
@router.post("/requests/{id}/cancel")
async def update_guest_request(
    id: str, 
    payload: Optional[UpdateGuestRequestPayload] = None, 
    stay: Stay = Depends(get_current_guest_stay), 
    db: Session = Depends(get_db)
):
    from app.models import ServiceRequestStatus
    req = db.get(ServiceRequest, id)
    if not req:
        req = db.exec(select(ServiceRequest).where(ServiceRequest.id == id)).first()
        
    if not req:
        raise HTTPException(status_code=404, detail="Service request not found")

    action_str = (payload.action or payload.status or "CANCEL").upper() if payload else "CANCEL"
    if action_str in ["CANCEL", "CANCELLED"]:
        req.status = ServiceRequestStatus.CANCELLED
    elif action_str in ServiceRequestStatus.__members__:
        req.status = ServiceRequestStatus[action_str]

    req.updatedAt = datetime.now()
    db.add(req)
    db.commit()
    db.refresh(req)

    return {
        "success": True,
        "data": {
            "id": req.id,
            "status": req.status.value if hasattr(req.status, 'value') else str(req.status),
            "message": "Service request updated successfully."
        }
    }


class UpdateTipRequest(BaseModel):
    stayId: Optional[str] = None
    roomCode: Optional[str] = None
    tip: Optional[float] = None
    tipAmount: Optional[float] = None

class BookFeatureRequest(BaseModel):
    featureId: str
    date: Optional[str] = None
    timeSlot: Optional[str] = None
    guestCount: int = 1
    specialRequests: Optional[str] = None
    roomCode: Optional[str] = None

class DiningOrderItem(BaseModel):
    id: str
    name: str
    price: float
    quantity: int
    portionWeight: Optional[str] = None
    allergens: Optional[List[str]] = []
    specialRequests: Optional[str] = None

class DiningOrderRequest(BaseModel):
    roomCode: Optional[str] = None
    items: List[DiningOrderItem]
    specialNotes: Optional[str] = None
    deliveryTime: Optional[str] = "ASAP (approx 25-35 mins)"


@router.get("/bill")
async def get_guest_bill(
    stayId: Optional[str] = None, 
    roomCode: Optional[str] = None,
    request: Request = None, 
    db: Session = Depends(get_db)
):
    from app.core.billing import create_or_get_bill_for_stay
    from app.models import User, Booking, ResortSettings

    stay = None
    is_staff = False
    if request:
        staff_cookie = request.cookies.get("session")
        if staff_cookie and staff_cookie.startswith("dummy_session_token_"):
            staff_user = db.get(User, staff_cookie.replace("dummy_session_token_", ""))
            if staff_user:
                is_staff = True

    if is_staff:
        if stayId:
            stay = db.get(Stay, stayId)
        elif roomCode:
            clean_code = str(roomCode).strip().replace("room_", "").replace("Room ", "")
            room = db.exec(select(Room).where((Room.number == clean_code) | (Room.qrIdentifier == clean_code))).first()
            if room:
                stay = db.exec(select(Stay).where(Stay.roomId == room.id).order_by(Stay.createdAt.desc())).first()
        if not stay:
            stay = db.exec(select(Stay).order_by(Stay.createdAt.desc())).first()
    else:
        stay = get_current_guest_stay(request, db)

    if not stay:
        raise HTTPException(status_code=404, detail="No stay found to generate or display bill")

    bill = create_or_get_bill_for_stay(stay.id, db)
    room = db.get(Room, stay.roomId) if stay.roomId else None
    guest = db.get(Guest, stay.guestId) if stay.guestId else None
    booking = db.get(Booking, stay.bookingId) if stay.bookingId else None
    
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

    return {
        "success": True,
        "data": {
            "bill": {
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
                    "firstName": guest.firstName if guest else "Valued",
                    "lastName": guest.lastName if guest else "Guest",
                    "email": guest.email if guest else "guest@resort.demo",
                    "phone": guest.phone if guest else "+91 98765 43210"
                },
                "room": {
                    "number": room.number if room else "101",
                    "type": room.type.value if hasattr(room.type, "value") else str(room.type) if room else "DELUXE"
                },
                "stay": {
                    "checkIn": (stay.checkInAt or stay.createdAt).isoformat() if stay else None,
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
            }
        }
    }


@router.patch("/bill/tip")
@router.post("/bill/tip")
async def update_guest_bill_tip(
    req: UpdateTipRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    from app.core.billing import create_or_get_bill_for_stay
    stay = get_current_guest_stay(request, db)
    if not stay:
        raise HTTPException(status_code=404, detail="Stay not found")

    raw_tip = req.tip if req.tip is not None else (req.tipAmount if req.tipAmount is not None else 0.0)
    bill = create_or_get_bill_for_stay(stay.id, db)
    bill.tip = round(max(0.0, float(raw_tip)), 2)
    bill.grandTotal = round(bill.subtotal + bill.serviceCharge + bill.tax + bill.tip, 2)
    db.add(bill)
    db.commit()
    db.refresh(bill)

    return {
        "success": True,
        "data": {
            "tip": bill.tip,
            "grandTotal": bill.grandTotal
        }
    }


@router.get("/features")
async def get_guest_resort_features(
    request: Request,
    db: Session = Depends(get_db)
):
    from app.models import ResortFeature
    features = db.exec(
        select(ResortFeature)
        .where(ResortFeature.isActive == True)
        .order_by(ResortFeature.price.desc())
    ).all()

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
                    "isPaid": f.price > 0 if f.isPaid is None else f.isPaid,
                    "availabilitySchedule": f.availabilitySchedule,
                } for f in features
            ]
        }
    }


@router.get("/features/{feature_id}/availability")
async def get_feature_slot_availability(
    feature_id: str,
    date: Optional[str] = None,
    db: Session = Depends(get_db)
):
    from app.models import ResortFeature, ServiceRequest, ServiceRequestStatus
    feature = db.get(ResortFeature, feature_id)
    if not feature:
        raise HTTPException(status_code=404, detail="Feature not found")

    target_date = date or datetime.now(timezone.utc).strftime("%Y-%m-%d")

    # Fetch all active service requests for this feature on this date
    requests = db.exec(
        select(ServiceRequest)
        .where(ServiceRequest.status != ServiceRequestStatus.CANCELLED)
    ).all()

    # Tally bookings per time slot
    slot_tally: Dict[str, int] = {}
    for r in requests:
        m = r.metadata_ or {}
        if str(m.get("featureId")) == str(feature_id) and str(m.get("date")) == str(target_date):
            slot = str(m.get("timeSlot") or "").strip()
            if slot:
                g_count = int(m.get("guestCount") or 1)
                slot_tally[slot] = slot_tally.get(slot, 0) + g_count

    default_slots = [
        "08:00 AM", "09:30 AM", "11:00 AM", "01:30 PM", 
        "03:00 PM", "04:30 PM", "06:00 PM", "07:30 PM"
    ]
    all_slots_considered = list(set(default_slots + list(slot_tally.keys())))

    def parse_time_for_sort(t_str: str):
        try:
            return datetime.strptime(t_str.strip(), "%I:%M %p").time()
        except Exception:
            return datetime.min.time()
    all_slots_considered.sort(key=parse_time_for_sort)

    slots_data = []
    cap = max(1, feature.capacity)
    for slot in all_slots_considered:
        booked = slot_tally.get(slot, 0)
        is_booked = booked >= cap
        spots_left = max(0, cap - booked)
        slots_data.append({
            "timeSlot": slot,
            "capacity": cap,
            "bookedCount": booked,
            "spotsLeft": spots_left,
            "isBooked": is_booked,
            "statusLabel": "Booked / Full" if is_booked else f"{spots_left} spot{'s' if spots_left != 1 else ''} left"
        })

    return {
        "success": True,
        "featureId": feature.id,
        "featureName": feature.name,
        "capacity": cap,
        "date": target_date,
        "slots": slots_data
    }


@router.post("/features/book")
async def book_guest_resort_feature(
    req: BookFeatureRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    from app.models import ResortFeature, ServiceRequest, ServiceRequestStatus, Priority
    from app.core.billing import create_or_get_bill_for_stay

    stay = None
    if req.roomCode:
        clean_code = str(req.roomCode).strip().replace("room_", "").replace("Room ", "")
        room = db.exec(
            select(Room).where(
                (Room.number == clean_code) | (Room.qrIdentifier == clean_code) | (Room.id == req.roomCode)
            )
        ).first()
        if room:
            stay = db.exec(
                select(Stay).where(Stay.roomId == room.id).order_by(Stay.createdAt.desc())
            ).first()
    if not stay:
        stay = get_current_guest_stay(request, db)
    if not stay:
        raise HTTPException(status_code=404, detail="Stay not found")

    feature = db.get(ResortFeature, req.featureId)
    if not feature or not feature.isActive:
        raise HTTPException(status_code=404, detail="Resort feature or experience not found or currently unavailable")

    if req.guestCount > feature.capacity:
        raise HTTPException(
            status_code=400, 
            detail=f"Requested guest count ({req.guestCount}) exceeds the maximum capacity of {feature.capacity} for {feature.name}."
        )
    if req.guestCount < 1:
        raise HTTPException(status_code=400, detail="Guest count must be at least 1.")

    # Check slot booking capacity if timeSlot and date provided
    if req.timeSlot:
        active_requests = db.exec(
            select(ServiceRequest)
            .where(ServiceRequest.status != ServiceRequestStatus.CANCELLED)
        ).all()
        already_booked = 0
        for r in active_requests:
            m = r.metadata_ or {}
            if str(m.get("featureId")) == str(feature.id) and str(m.get("date")) == str(req.date):
                if str(m.get("timeSlot") or "").strip() == str(req.timeSlot).strip():
                    already_booked += int(m.get("guestCount") or 1)

        if already_booked + req.guestCount > feature.capacity:
            spots_remaining = max(0, feature.capacity - already_booked)
            if spots_remaining == 0:
                raise HTTPException(
                    status_code=400,
                    detail=f"The time slot '{req.timeSlot}' on {req.date} is already completely booked. Please choose another slot."
                )
            else:
                raise HTTPException(
                    status_code=400,
                    detail=f"Only {spots_remaining} spot{'s' if spots_remaining != 1 else ''} remaining for '{req.timeSlot}' on {req.date}. Requested {req.guestCount}."
                )

    req_type = (
        "SPA" if feature.category == "SPA"
        else "ROOM_SERVICE" if feature.category == "DINING"
        else "OTHER"
    )
    booking_desc = f"{feature.name}"
    if req.timeSlot:
        booking_desc += f" ({req.timeSlot})"
    if req.specialRequests:
        booking_desc += f" - Note: {req.specialRequests}"

    new_req = ServiceRequest(
        stayId=stay.id,
        roomId=stay.roomId,
        guestId=stay.guestId,
        type=req_type,
        description=booking_desc,
        status=ServiceRequestStatus.ACCEPTED,
        priority=Priority.HIGH,
        metadata_={
            "featureId": feature.id,
            "featureName": feature.name,
            "category": feature.category,
            "guestCount": req.guestCount,
            "date": req.date,
            "timeSlot": req.timeSlot,
            "price": feature.price,
            "specialRequests": req.specialRequests
        }
    )
    db.add(new_req)
    db.commit()
    db.refresh(new_req)

    # Automatically generate/update guest bill
    create_or_get_bill_for_stay(stay.id, db)

    return {
        "success": True,
        "data": {
            "message": f"Successfully booked {feature.name}!",
            "request": {
                "id": new_req.id,
                "feature": feature.name,
                "status": new_req.status
            }
        }
    }


# ==========================================
# GUEST IN-ROOM DINING & CHEF ORDERING
# ==========================================

@router.get("/dining/menu")
async def get_guest_dining_menu(
    category: Optional[str] = None,
    db: Session = Depends(get_db)
):
    from app.models import MenuItem
    from app.core.menu_seed import seed_menu_items_if_empty
    seed_menu_items_if_empty(db)

    stmt = select(MenuItem).where(MenuItem.isAvailable == True).order_by(MenuItem.categoryKey, MenuItem.name)
    if category and category != "ALL":
        stmt = stmt.where(MenuItem.categoryKey == category)

    items = db.exec(stmt).all()
    return {
        "success": True,
        "items": [
            {
                "id": item.id,
                "name": item.name,
                "categoryKey": item.categoryKey,
                "categoryLabel": item.categoryLabel,
                "description": item.description,
                "price": item.price,
                "portionWeight": item.portionWeight or "Standard Portion",
                "dietaryType": item.dietaryType or "VEG",
                "isSpicy": item.isSpicy or False,
                "allergens": item.allergens or [],
                "ingredients": item.ingredients or [],
                "prepTimeMinutes": item.prepTimeMinutes or 20,
                "imageUrl": item.imageUrl,
            }
            for item in items
        ]
    }


@router.post("/dining/order")
async def place_guest_dining_order(
    order_req: DiningOrderRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    from app.models import Room, Stay, Guest, ServiceRequest, ServiceRequestStatus, ServiceRequestType, Priority
    from app.core.billing import create_or_get_bill_for_stay

    if not order_req.items:
        raise HTTPException(status_code=400, detail="Cart is empty. Please select at least one dish.")

    stay = None
    if order_req.roomCode:
        clean_code = str(order_req.roomCode).strip().replace("room_", "").replace("Room ", "")
        room = db.exec(
            select(Room).where(
                (Room.number == clean_code) | (Room.qrIdentifier == clean_code) | (Room.id == order_req.roomCode)
            )
        ).first()
        if room:
            stay = db.exec(
                select(Stay).where(Stay.roomId == room.id).order_by(Stay.createdAt.desc())
            ).first()
    if not stay:
        stay = get_current_guest_stay(request, db)
    if not stay:
        raise HTTPException(status_code=404, detail="Active stay not found. Please log in or scan your room QR.")

    room = db.get(Room, stay.roomId) if stay.roomId else None
    room_number = room.number if room else "101"
    guest = db.get(Guest, stay.guestId) if stay.guestId else None
    guest_name = f"{guest.firstName} {guest.lastName}".strip() if guest else "Resort Guest"

    # Calculate subtotal and build descriptive order text
    total_amount = sum(float(item.price) * int(item.quantity) for item in order_req.items)
    max_prep_time = max([20] + [25 for _ in order_req.items])

    summary_lines = [f"In-Room Dining Order (Room #{room_number}):"]
    structured_items = []
    for it in order_req.items:
        line = f"- {it.quantity}x {it.name} (₹{round(it.price * it.quantity, 2)})"
        if it.portionWeight:
            line += f" [{it.portionWeight}]"
        summary_lines.append(line)
        structured_items.append({
            "id": it.id,
            "name": it.name,
            "price": float(it.price),
            "quantity": int(it.quantity),
            "portionWeight": it.portionWeight,
            "allergens": it.allergens or [],
            "specialRequests": it.specialRequests,
            "lineTotal": round(float(it.price) * int(it.quantity), 2)
        })

    summary_lines.append(f"Total: ₹{round(total_amount, 2):,}")
    if order_req.specialNotes and order_req.specialNotes.strip():
        summary_lines.append(f"Special Instructions: {order_req.specialNotes.strip()}")
    summary_lines.append(f"Guest: {guest_name}")

    full_description = "\n".join(summary_lines)

    # Create ServiceRequest of type ROOM_SERVICE assigned to Restaurant/Kitchen
    service_req = ServiceRequest(
        stayId=stay.id,
        roomId=stay.roomId,
        guestId=stay.guestId,
        type=ServiceRequestType.ROOM_SERVICE,
        description=full_description,
        status=ServiceRequestStatus.PENDING,
        priority=Priority.HIGH,
        source="GUEST_APP_DINING",
        metadata_={
            "orderType": "IN_ROOM_DINING",
            "roomNumber": room_number,
            "guestName": guest_name,
            "items": structured_items,
            "totalPrice": round(total_amount, 2),
            "specialNotes": order_req.specialNotes,
            "deliveryTime": order_req.deliveryTime,
            "estimatedPrepMinutes": max_prep_time,
            "orderedAt": datetime.now(timezone.utc).isoformat()
        }
    )
    db.add(service_req)
    db.commit()
    db.refresh(service_req)

    # Automatically charge/update room folio
    create_or_get_bill_for_stay(stay.id, db)

    return {
        "success": True,
        "message": f"Order placed successfully! Dispatched to Kitchen & Executive Chef.",
        "order": {
            "id": service_req.id,
            "status": service_req.status.value if hasattr(service_req.status, 'value') else str(service_req.status),
            "roomNumber": room_number,
            "totalPrice": round(total_amount, 2),
            "itemCount": sum(it.quantity for it in order_req.items),
            "estimatedDelivery": f"{max_prep_time - 5} - {max_prep_time + 10} mins",
            "orderedAt": service_req.createdAt.isoformat() if hasattr(service_req.createdAt, 'isoformat') else None
        }
    }



