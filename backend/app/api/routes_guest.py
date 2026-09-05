from fastapi import APIRouter, Depends, Request, HTTPException
from typing import Optional
from sqlmodel import Session, select
from pydantic import BaseModel
from app.database import get_db
from app.models import Stay, Room, ServiceRequest, Guest
from datetime import datetime

router = APIRouter()

def get_current_guest_stay(request: Request, db: Session = Depends(get_db)) -> Stay:
    cookie = None
    try:
        if hasattr(request, "cookies"):
            cookie = request.cookies.get("guest_session")
    except Exception:
        cookie = None

    if cookie:
        session_id = cookie.replace("guest_session_", "")
        from app.models import GuestSession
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
    from app.models import Room, Booking, Guest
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
                "type": room.type.value if room and hasattr(room.type, 'value') else (str(room.type) if room else "STANDARD"),
                "description": room.description if room else "Deluxe Ocean View Room"
            },
            "guest": {
                "id": guest.id if guest else None,
                "firstName": guest.firstName if guest else "Alex",
                "lastName": guest.lastName if guest else "Rivera",
                "name": f"{guest.firstName} {guest.lastName}" if guest else "Alex Rivera"
            },
            "resort": {
                "name": "Grand Paradise Resort",
                "wifiSsid": "Paradise_Guest_Ultra",
                "wifiPassword": "paradise2024!"
            }
        }
    }


@router.get("/requests")
async def get_guest_requests(stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    statement = select(ServiceRequest).where(ServiceRequest.stayId == stay.id).order_by(ServiceRequest.createdAt.desc())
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

@router.get("/requests/{id}")
async def get_guest_request_details(id: str, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    req = db.get(ServiceRequest, id)
    if not req or req.stayId != stay.id:
        raise HTTPException(status_code=404, detail="Request not found")
        
    return {
        "success": True,
        "data": {
            "request": req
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
                    "name": settings_dict.get("resort_name", "Celestial Resort & Spa"),
                    "address": settings_dict.get("resort_address", "108 Coastal Ocean Drive, Goa"),
                    "phone": settings_dict.get("resort_phone", "+91 832 987 6543"),
                    "email": settings_dict.get("resort_email", "concierge@celestialresort.com"),
                    "logoUrl": settings_dict.get("bill_logo_url", "")
                }
            }
        }
    }


@router.patch("/bill/tip")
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


@router.post("/features/book")
async def book_guest_resort_feature(
    req: BookFeatureRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    from app.models import ResortFeature, ServiceRequest, ServiceRequestStatus, Priority
    from app.core.billing import create_or_get_bill_for_stay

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

    req_type = "SPA" if feature.category == "SPA" else "OTHER"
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
            "guestCount": req.guestCount,
            "date": req.date,
            "timeSlot": req.timeSlot,
            "price": feature.price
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


