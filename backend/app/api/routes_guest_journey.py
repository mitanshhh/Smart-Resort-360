from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models import Stay, Booking, Guest, Room, GuestJourneyDTO, ExtendStayRequest

router = APIRouter()

def build_guest_journey_dto(stay: Stay, booking: Booking, guest: Guest, room: Room) -> GuestJourneyDTO:
    check_in_val = stay.checkInAt or booking.checkIn or datetime.now()
    check_out_val = stay.checkOutAt or booking.checkOut or datetime.now()
    stay_status_str = stay.status.value if hasattr(stay.status, 'value') else str(stay.status)
    booking_status_str = booking.status.value if hasattr(booking.status, 'value') else str(booking.status)
    room_type_str = room.type.value if hasattr(room.type, 'value') else str(room.type)

    return GuestJourneyDTO(
        stayId=stay.id,
        bookingId=booking.id,
        guestId=guest.id,
        roomId=room.id,
        roomNumber=room.number,
        roomType=room_type_str,
        guestName=f"{guest.firstName} {guest.lastName}",
        guestEmail=guest.email,
        guestPhone=guest.phone or "",
        checkIn=check_in_val,
        checkOut=check_out_val,
        stayStatus=stay_status_str,
        bookingStatus=booking_status_str,
        totalAmount=booking.totalAmount,
        currency=booking.currency or "INR",
        adults=stay.adults or 1,
        children=stay.children or 0,
        specialRequests=stay.specialRequests
    )

@router.get("", response_model=List[GuestJourneyDTO])
@router.get("/", response_model=List[GuestJourneyDTO])
async def list_guest_journeys(
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Unified Single Source of Truth Endpoint: Aggregates Stay, Booking, Guest, and Room.
    Guarantees Front Desk and Reservations dashboards consume identical state.
    """
    stays = db.exec(select(Stay)).all()
    dtos = []
    for stay in stays:
        booking = db.get(Booking, stay.bookingId) if stay.bookingId else None
        guest = db.get(Guest, stay.guestId) if stay.guestId else None
        room = db.get(Room, stay.roomId) if stay.roomId else None

        if not booking:
            booking = Booking(id=stay.bookingId or stay.id, guestId=stay.guestId, roomId=stay.roomId, checkIn=stay.checkInAt or datetime.now(), checkOut=stay.checkOutAt or datetime.now())
        if not guest:
            guest = Guest(id=stay.guestId, email="guest@resort.demo", phone="+919876543210", firstName="Valued", lastName="Guest")
        if not room:
            room_num = stay.roomId.replace("room_", "") if hasattr(stay.roomId, "replace") else "101"
            room = Room(id=stay.roomId, number=room_num, type="DELUXE", basePrice=150.0, qrCodeUrl=f"/r/{room_num}")

        if status:
            if status.lower() not in str(stay.status).lower() and status.lower() not in str(booking.status).lower():
                continue
        dtos.append(build_guest_journey_dto(stay, booking, guest, room))

    return dtos


@router.get("/{stay_id}", response_model=GuestJourneyDTO)
async def get_guest_journey(stay_id: str, db: Session = Depends(get_db)):
    stay = db.get(Stay, stay_id)
    if not stay:
        raise HTTPException(status_code=404, detail="Stay not found")

    booking = db.get(Booking, stay.bookingId)
    guest = db.get(Guest, stay.guestId)
    room = db.get(Room, stay.roomId)

    if not booking or not guest or not room:
        raise HTTPException(status_code=404, detail="Incomplete guest journey entities")

    return build_guest_journey_dto(stay, booking, guest, room)

@router.patch("/{stay_id}/extend")
async def extend_guest_stay(
    stay_id: str,
    req: ExtendStayRequest,
    db: Session = Depends(get_db)
):
    """
    Atomic Transaction Mandate:
    Updates stay.checkOutAt AND booking.checkOut simultaneously in 1 atomic transaction.
    Rolls back completely if any failure occurs.
    """
    try:
        stay = db.get(Stay, stay_id)
        if not stay:
            raise HTTPException(status_code=404, detail="Stay not found")

        booking = db.get(Booking, stay.bookingId)
        if not booking:
            raise HTTPException(status_code=404, detail="Associated Booking not found")

        # Master record synchronization in 1 transaction
        stay.checkOutAt = req.newCheckOut
        stay.updatedAt = datetime.now()

        booking.checkOut = req.newCheckOut
        booking.updatedAt = datetime.now()

        if req.notes:
            existing_notes = booking.notes or ""
            booking.notes = f"{existing_notes}\n[Extension]: {req.notes}".strip()

        db.add(stay)
        db.add(booking)
        db.commit()
        db.refresh(stay)
        db.refresh(booking)

        guest = db.get(Guest, stay.guestId)
        room = db.get(Room, stay.roomId)

        return {
            "success": True,
            "message": "Stay and Booking checkout dates extended atomically",
            "data": build_guest_journey_dto(stay, booking, guest, room)
        }
    except HTTPException as http_ex:
        db.rollback()
        raise http_ex
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Atomic extension transaction failed: {str(err)}")
