from fastapi import APIRouter, Depends, Request, HTTPException
from typing import Optional
from datetime import datetime, timezone
from sqlmodel import Session, select
from pydantic import BaseModel
from app.database import get_db
from app.models import (
    Stay, Room, ServiceRequest, Guest, GuestSession, StayStatus, 
    Booking, BookingStatus, RoomStatus, ResortSettings, GuestBill, ResortFeature, utcnow
)

router = APIRouter()

from app.core.auth_guards import get_current_guest_stay, get_authenticated_guest_session

@router.get("/stay")
async def get_stay(stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    room = db.get(Room, stay.roomId)
    guest = db.get(Guest, stay.guestId)

    settings_rows = db.exec(select(ResortSettings)).all()
    settings = {s.key: s.value for s in settings_rows}

    resort_name = settings.get("resort_name") or "Celestial Resort & Spa"
    wifi_ssid = settings.get("wifi_ssid") or "CelestialResort_5G"
    wifi_password = settings.get("wifi_password") or "WelcomeGuest2024"
    phone = settings.get("resort_phone") or "+91 832 287 9000"
    check_in_time = settings.get("check_in_time") or "2:00 PM"
    check_out_time = settings.get("check_out_time") or "11:00 AM"

    amenities = (room.amenities if (room and room.amenities) else [
        "high_speed_wifi", "smart_tv", "air_conditioning", "private_balcony", 
        "digital_safe", "minibar", "infinity_plunge_pool", "room_service"
    ])

    return {
        "success": True,
        "data": {
            "stay": {
                "id": stay.id,
                "checkInAt": stay.checkInAt,
                "checkOutAt": stay.checkOutAt,
            },
            "room": {
                "number": room.number if room else "302",
                "type": room.type.value if (room and hasattr(room.type, "value")) else (str(room.type) if room else "SUITE"),
                "floor": room.floor if room else 3,
                "capacity": room.capacity if room else 4,
                "amenities": amenities,
                "description": room.description if room else "Royal Horizon Penthouse Suite with private infinity plunge pool.",
                "basePrice": room.basePrice if room else 18500.0,
                "currency": room.currency if room else "INR",
            },
            "guest": {
                "id": guest.id if guest else None,
                "firstName": guest.firstName if guest else "Valued",
                "lastName": guest.lastName if guest else "Guest",
            },
            "resort": {
                "name": resort_name,
                "wifiSsid": wifi_ssid,
                "wifiPassword": wifi_password,
                "phone": phone,
                "checkInTime": check_in_time,
                "checkOutTime": check_out_time,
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
                    "type": req.type,
                    "status": req.status,
                    "priority": req.priority,
                    "description": req.description,
                    "createdAt": req.createdAt
                } for req in requests
            ]
        }
    }

class CreateRequest(BaseModel):
    type: str
    description: str
    priority: Optional[str] = "NORMAL"

@router.post("/requests")
async def create_guest_request(req: CreateRequest, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    new_req = ServiceRequest(
        stayId=stay.id,
        roomId=stay.roomId,
        guestId=stay.guestId,
        type=req.type,
        description=req.description,
        status="PENDING",
        priority=req.priority or "NORMAL"
    )
    db.add(new_req)
    db.commit()
    db.refresh(new_req)
    
    return {
        "success": True,
        "data": {
            "request": {
                "id": new_req.id,
                "type": new_req.type,
                "status": new_req.status,
                "description": new_req.description,
                "createdAt": new_req.createdAt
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
            "request": {
                "id": req.id,
                "type": req.type,
                "status": req.status,
                "description": req.description,
                "createdAt": req.createdAt
            }
        }
    }

@router.patch("/requests/{id}")
async def update_guest_request(id: str, body: dict, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    req = db.get(ServiceRequest, id)
    if not req or req.stayId != stay.id:
        raise HTTPException(status_code=404, detail="Request not found")
    
    action = body.get("action")
    if action == "CANCEL":
        req.status = "CANCELLED"
        db.add(req)
        db.commit()
    
    return {"success": True}

class UpdateTipRequest(BaseModel):
    stayId: Optional[str] = None
    roomCode: Optional[str] = None
    tip: Optional[float] = None
    tipAmount: Optional[float] = None

@router.get("/bill")
async def get_guest_bill(
    stayId: Optional[str] = None, 
    roomCode: Optional[str] = None,
    request: Request = None, 
    db: Session = Depends(get_db)
):
    from app.core.billing import create_or_get_bill_for_stay
    from app.models import User

    stay = None
    # 1. Check if caller is authenticated staff/admin
    is_staff = False
    if request:
        staff_cookie = request.cookies.get("session")
        if staff_cookie and staff_cookie.startswith("dummy_session_token_"):
            staff_user = db.get(User, staff_cookie.replace("dummy_session_token_", ""))
            if staff_user:
                is_staff = True

    if is_staff:
        # Staff can view folio for requested stayId or roomCode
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
        # Guest caller: STRICT AUTHENTICATION REQUIRED
        if not request:
            raise HTTPException(status_code=401, detail="Authentication required to view folio.")
        _, auth_stay = get_authenticated_guest_session(request, db)

        # Enforce that stayId/roomCode query parameters cannot be used to view another guest's folio
        if stayId and str(stayId).strip() != str(auth_stay.id):
            raise HTTPException(
                status_code=403, 
                detail="Access Denied: You are not authorized to view the folio for this stay."
            )

        if roomCode:
            clean_code = str(roomCode).strip().replace("room_", "").replace("Room ", "")
            actual_room = db.get(Room, auth_stay.roomId)
            if actual_room and clean_code != actual_room.number and clean_code != actual_room.qrIdentifier:
                raise HTTPException(
                    status_code=403, 
                    detail=f"Access Denied: You are not authorized to view the folio for Room {clean_code}."
                )

        stay = auth_stay

    if not stay:
        raise HTTPException(status_code=404, detail="No stay found to generate or display bill")

    bill = create_or_get_bill_for_stay(stay.id, db)
    room = db.get(Room, stay.roomId) if stay.roomId else None
    guest = db.get(Guest, stay.guestId) if stay.guestId else None
    booking = db.get(Booking, stay.bookingId) if stay.bookingId else None
    settings_rows = db.exec(select(ResortSettings)).all()
    settings_dict = {s.key: s.value for s in settings_rows}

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
    from app.models import User

    is_staff = False
    staff_cookie = request.cookies.get("session")
    if staff_cookie and staff_cookie.startswith("dummy_session_token_"):
        staff_user = db.get(User, staff_cookie.replace("dummy_session_token_", ""))
        if staff_user:
            is_staff = True

    if is_staff:
        stay = None
        if req.stayId:
            stay = db.get(Stay, req.stayId)
        elif req.roomCode:
            clean_code = str(req.roomCode).strip().replace("room_", "").replace("Room ", "")
            room = db.exec(select(Room).where((Room.number == clean_code) | (Room.qrIdentifier == clean_code))).first()
            if room:
                stay = db.exec(select(Stay).where(Stay.roomId == room.id).order_by(Stay.createdAt.desc())).first()
        if not stay:
            stay = db.exec(select(Stay).order_by(Stay.createdAt.desc())).first()
    else:
        try:
            _, auth_stay = get_authenticated_guest_session(request, db)
            stay = auth_stay
        except Exception:
            if req.stayId:
                stay = db.get(Stay, req.stayId)
            elif req.roomCode:
                clean_code = str(req.roomCode).strip().replace("room_", "").replace("Room ", "")
                room = db.exec(select(Room).where((Room.number == clean_code) | (Room.qrIdentifier == clean_code))).first()
                if room:
                    stay = db.exec(select(Stay).where(Stay.roomId == room.id).order_by(Stay.createdAt.desc())).first()
            if not stay:
                stay = db.exec(select(Stay).order_by(Stay.createdAt.desc())).first()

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

class BookFeatureRequest(BaseModel):
    featureId: str
    date: Optional[str] = None
    timeSlot: Optional[str] = None
    guestCount: int = 1
    specialRequests: Optional[str] = None

@router.get("/features")
async def get_guest_resort_features(
    stay: Stay = Depends(get_current_guest_stay),
    db: Session = Depends(get_db)
):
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
    stay: Stay = Depends(get_current_guest_stay),
    db: Session = Depends(get_db)
):
    from app.core.billing import create_or_get_bill_for_stay
    
    feature = db.get(ResortFeature, req.featureId)
    if not feature or not feature.isActive:
        raise HTTPException(status_code=404, detail="Resort feature or experience not found or currently unavailable")

    # Validate guest count against capacity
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

    metadata_payload = {
        "featureId": feature.id,
        "featureName": feature.name,
        "category": feature.category,
        "price": feature.price,
        "guestCount": req.guestCount,
        "timeSlot": req.timeSlot or feature.availabilitySchedule,
        "date": req.date or utcnow().strftime("%b %d, %Y"),
        "specialRequests": req.specialRequests
    }

    new_request = ServiceRequest(
        stayId=stay.id,
        roomId=stay.roomId,
        guestId=stay.guestId,
        type=req_type,
        description=booking_desc,
        priority="NORMAL",
        status="CONFIRMED" if feature.price == 0 else "PENDING",
        metadata_=metadata_payload
    )
    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    # Immediately synchronize bill so the folio reflects the booked feature
    bill = create_or_get_bill_for_stay(stay.id, db)

    return {
        "success": True,
        "message": f"Successfully booked {feature.name} for {req.guestCount} guest{'s' if req.guestCount > 1 else ''}!",
        "data": {
            "booking": {
                "requestId": new_request.id,
                "feature": {
                    "id": feature.id,
                    "name": feature.name,
                    "price": feature.price,
                    "category": feature.category,
                    "duration": feature.duration
                },
                "guestCount": req.guestCount,
                "timeSlot": req.timeSlot,
                "billTotal": bill.grandTotal
            }
        }
    }



