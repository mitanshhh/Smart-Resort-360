from sqlmodel import Session, select
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
import uuid
import re

from app.models import (
    GuestBill,
    Stay,
    Room,
    Guest,
    Booking,
    ServiceRequest,
    ResortSettings,
    ResortFeature,
    utcnow
)

def get_resort_settings_dict(db: Session) -> Dict[str, str]:
    settings_rows = db.exec(select(ResortSettings)).all()
    res = {}
    for s in settings_rows:
        res[s.key] = s.value
    return res

def parse_dining_orders(req: ServiceRequest) -> List[Dict[str, Any]]:
    """
    Parse food and beverage orders from a ROOM_SERVICE request into itemized line items.
    Extracts dish names, quantities, unit prices, and order timestamps.
    """
    desc = req.description or "In-Room Dining Order"
    items: List[Dict[str, Any]] = []
    order_time_str = req.createdAt.strftime("%b %d, %Y at %I:%M %p") if hasattr(req.createdAt, 'strftime') else "During Stay"
    ordered_at_iso = req.createdAt.isoformat() if hasattr(req.createdAt, 'isoformat') else None

    # Check for bulleted or itemized list from InRoomDiningModal:
    # e.g.:
    # - 2x Malai Paneer Tikka (₹900)
    # - 1x Butter Chicken (₹600)
    pattern = r'(?:^|\n)\s*[-•*]?\s*(\d+)\s*[xX]?\s*([^(₹\n]+)(?:\(₹?\s*([0-9,.]+)\))?'
    matches = re.findall(pattern, desc)

    if matches and len(matches) > 0:
        for idx, m in enumerate(matches):
            try:
                qty = int(m[0].strip())
            except Exception:
                qty = 1
            dish_name = m[1].strip().strip('-').strip()
            # If line is "Total: ₹1500" or "Special Instructions", skip
            if any(k in dish_name.lower() for k in ["total", "special instruction", "room service", "instructions"]):
                continue

            raw_amt = m[2].replace(',', '').strip() if m[2] else ''
            if raw_amt:
                try:
                    total_item_amt = float(raw_amt)
                    unit_price = round(total_item_amt / max(1, qty), 2)
                except Exception:
                    unit_price = 550.0
            else:
                unit_price = estimate_dish_price(dish_name)

            items.append({
                "id": f"item_din_{req.id[:6]}_{idx}",
                "category": "FOOD_AND_BEVERAGE",
                "description": f"Dining: {dish_name}",
                "date": order_time_str,
                "orderedAt": ordered_at_iso,
                "quantity": qty,
                "unitPrice": unit_price,
                "amount": round(qty * unit_price, 2),
                "details": f"Delivered to Suite • Order Ref #{req.id[:6].upper()}"
            })

    if not items:
        # Fallback for single dish or descriptive order
        unit_price = estimate_dish_price(desc)
        clean_name = desc.replace("I would like to order from In-Room Dining:", "").strip()
        if len(clean_name) > 60:
            clean_name = clean_name[:57] + "..."
        items.append({
            "id": f"item_din_{req.id[:6]}",
            "category": "FOOD_AND_BEVERAGE",
            "description": f"Dining: {clean_name}",
            "date": order_time_str,
            "orderedAt": ordered_at_iso,
            "quantity": 1,
            "unitPrice": unit_price,
            "amount": unit_price,
            "details": f"In-Room Dining Order • Ref #{req.id[:6].upper()}"
        })

    return items

def estimate_dish_price(dish_name: str) -> float:
    name_lower = dish_name.lower()
    if any(k in name_lower for k in ["wine", "scotch", "champagne", "cheese platter", "tandoori prawns", "lobster", "steak"]):
        return 1450.0
    if any(k in name_lower for k in ["mutton", "fish curry", "butter chicken", "rogan josh", "prawns", "pizza"]):
        return 750.0
    if any(k in name_lower for k in ["paneer", "dal makhani", "pasta", "sandwich", "burger", "club sandwich"]):
        return 550.0
    if any(k in name_lower for k in ["salad", "kebab", "lotus stem", "tandoori", "starter"]):
        return 450.0
    if any(k in name_lower for k in ["dessert", "tiramisu", "payasam", "cake"]):
        return 350.0
    if any(k in name_lower for k in ["smoothie", "cocktail", "mojito", "beer", "margarita"]):
        return 400.0
    if any(k in name_lower for k in ["coffee", "tea", "espresso", "coconut", "juice", "water"]):
        return 200.0
    return 600.0

def estimate_transport_price(desc: str) -> tuple[str, float]:
    desc_lower = desc.lower()
    if "suv" in desc_lower or "luxury van" in desc_lower:
        return "Airport Transfer (Luxury SUV)", 3500.0
    if "sedan" in desc_lower or "airport" in desc_lower:
        return "Airport Shuttle Transfer (Executive Sedan)", 2500.0
    if "railway" in desc_lower or "station" in desc_lower or "train" in desc_lower:
        return "Railway Station Direct Shuttle", 1500.0
    if "sightseeing" in desc_lower or "tour" in desc_lower or "day trip" in desc_lower:
        return "Coastal Beach & Heritage Sightseeing Tour", 4500.0
    if "catamaran" in desc_lower or "island cruise" in desc_lower:
        return "Island Catamaran & Reef Cruise", 3200.0
    if "enfield" in desc_lower or "motorcycle" in desc_lower:
        return "Royal Enfield Motorcycle Daily Rental", 1200.0
    if "scooter" in desc_lower or "scooty" in desc_lower:
        return "Coastal Scooter Daily Rental", 500.0
    if "bicycle" in desc_lower or "bike" in desc_lower:
        return "Resort Bicycle Rental (Pair)", 400.0
    if "chauffeur" in desc_lower or "cab" in desc_lower:
        return "Dedicated Chauffeur on Call (Hourly)", 600.0
    if "buggy" in desc_lower or "beach club" in desc_lower:
        return "Beach Buggy Shuttle", 0.0
    return f"Transportation: {desc[:40]}", 1800.0

def create_or_get_bill_for_stay(stay_id: str, db: Session) -> GuestBill:
    existing = db.exec(select(GuestBill).where(GuestBill.stayId == stay_id)).first()

    stay = db.get(Stay, stay_id)
    if not stay:
        raise ValueError("Stay not found")

    room = db.get(Room, stay.roomId) if stay.roomId else None
    guest = db.get(Guest, stay.guestId) if stay.guestId else None
    booking = db.get(Booking, stay.bookingId) if stay.bookingId else None
    settings = get_resort_settings_dict(db)

    # 1. Dates & Nights Calculation
    now = datetime.now(timezone.utc)
    check_in = stay.checkInAt or (booking.checkIn if booking else stay.createdAt)
    check_out = stay.checkOutAt or now

    try:
        ci_date = check_in.date()
        co_date = check_out.date()
        nights = (co_date - ci_date).days
    except Exception:
        nights = 1
    if nights < 1:
        nights = 1

    currency = settings.get("bill_currency") or "INR"
    if currency == "USD":
        currency = "INR"

    base_price = room.basePrice if room and room.basePrice else 12500.0
    if base_price < 2000.0:
        base_price = 18500.0 if (room and "suite" in str(room.type).lower()) else 9500.0

    # 2. Build Itemized Line Items
    line_items: List[Dict[str, Any]] = []

    # Room accommodation line item
    room_type_str = room.type.value if hasattr(room.type, 'value') else str(room.type).title() if room else "Deluxe Suite"
    room_number_str = room.number if room else "302"
    room_name = f"{room_type_str} Room #{room_number_str}"
    line_items.append({
        "id": f"item_room_{stay.id[:6]}",
        "category": "ROOM_ACCOMMODATION",
        "description": f"{room_name} ({nights} night{'s' if nights > 1 else ''})",
        "date": check_in.strftime("%b %d, %Y") if hasattr(check_in, 'strftime') else "Arrival Date",
        "orderedAt": check_in.isoformat() if hasattr(check_in, 'isoformat') else None,
        "quantity": nights,
        "unitPrice": round(base_price, 2),
        "amount": round(base_price * nights, 2),
        "details": f"Nightly room rate ₹{base_price:,.2f}"
    })

    # Fetch all service requests for this stay (active and completed)
    service_reqs = db.exec(
        select(ServiceRequest)
        .where(ServiceRequest.stayId == stay.id)
        .where(ServiceRequest.status != "CANCELLED")
        .order_by(ServiceRequest.createdAt.asc())
    ).all()

    # Load all resort features for reference
    all_features = db.exec(select(ResortFeature)).all()
    feature_map = {f.id: f for f in all_features}
    feature_name_map = {f.name.lower(): f for f in all_features}

    for req in service_reqs:
        req_type = req.type.value if hasattr(req.type, "value") else str(req.type)
        meta = req.metadata_ or {}
        order_time_str = req.createdAt.strftime("%b %d, %Y at %I:%M %p") if hasattr(req.createdAt, 'strftime') else "During Stay"
        ordered_at_iso = req.createdAt.isoformat() if hasattr(req.createdAt, 'isoformat') else None

        # Check if this request explicitly points to a ResortFeature
        matched_feature: Optional[ResortFeature] = None
        if "featureId" in meta and meta["featureId"] in feature_map:
            matched_feature = feature_map[meta["featureId"]]
        else:
            # Match by description against feature names
            req_desc_lower = (req.description or "").lower()
            for fname, feat in feature_name_map.items():
                if fname in req_desc_lower or feat.name.lower() in req_desc_lower:
                    matched_feature = feat
                    break

        if matched_feature:
            qty = int(meta.get("guestCount", 1)) if "guestCount" in meta else 1
            unit_price = float(matched_feature.price)
            # If feature is billed per-booking or per-person
            total_amt = unit_price
            category_label = "SPA_AND_WELLNESS" if matched_feature.category == "SPA" else "RESORT_EXPERIENCES"
            
            line_items.append({
                "id": f"item_feat_{req.id[:8]}",
                "category": category_label,
                "description": f"{matched_feature.name}",
                "date": order_time_str,
                "orderedAt": ordered_at_iso,
                "quantity": 1,
                "unitPrice": total_amt,
                "amount": total_amt,
                "details": f"{matched_feature.duration or '60 mins'} • Capacity: {matched_feature.capacity} Pax"
            })
            continue

        # A. ROOM_SERVICE (Food & Beverage)
        if req_type == "ROOM_SERVICE":
            dining_items = parse_dining_orders(req)
            line_items.extend(dining_items)

        # B. TRANSPORT
        elif req_type == "TRANSPORT":
            label, amt = estimate_transport_price(req.description or "Airport Transfer")
            line_items.append({
                "id": f"item_svc_{req.id[:8]}",
                "category": "TRANSPORTATION",
                "description": label,
                "date": order_time_str,
                "orderedAt": ordered_at_iso,
                "quantity": 1,
                "unitPrice": amt,
                "amount": amt,
                "details": f"Service Request #{req.id[:6].upper()} • Status: {req.status}"
            })

        # C. SPA (Direct enum or category)
        elif req_type == "SPA":
            desc = req.description or "Ayurvedic Spa Treatment"
            desc_lower = desc.lower()
            if "couple" in desc_lower or "aromatherapy" in desc_lower:
                amt = 5000.0
                desc = "Couple Aromatherapy Relaxing Massage (90 mins)"
            elif "abhyanga" in desc_lower or "deep tissue" in desc_lower:
                amt = 3500.0
                desc = "Ayurvedic Abhyanga Deep Tissue Massage (60 mins)"
            elif "facial" in desc_lower or "glow" in desc_lower:
                amt = 2800.0
                desc = "Luminance Pearl Glow Facial (60 mins)"
            else:
                amt = 3500.0
            line_items.append({
                "id": f"item_spa_{req.id[:8]}",
                "category": "SPA_AND_WELLNESS",
                "description": f"Spa: {desc}",
                "date": order_time_str,
                "orderedAt": ordered_at_iso,
                "quantity": 1,
                "unitPrice": amt,
                "amount": amt,
                "details": f"Celestial Holistic Spa • Ref #{req.id[:6].upper()}"
            })

        # D. HOUSEKEEPING (Check for paid add-ons)
        elif req_type == "HOUSEKEEPING":
            desc_lower = (req.description or "").lower()
            if any(k in desc_lower for k in ["minibar", "mini-bar", "mini bar", "snack"]):
                amt = 650.0
                line_items.append({
                    "id": f"item_hk_{req.id[:8]}",
                    "category": "FOOD_AND_BEVERAGE",
                    "description": "Premium Minibar & Beverage Replenishment",
                    "date": order_time_str,
                    "orderedAt": ordered_at_iso,
                    "quantity": 1,
                    "unitPrice": amt,
                    "amount": amt,
                    "details": "Chilled Beverages & Confectionery Refill"
                })
            elif any(k in desc_lower for k in ["laundry", "dry cleaning", "press", "iron"]):
                amt = 800.0
                line_items.append({
                    "id": f"item_hk_{req.id[:8]}",
                    "category": "ROOM_ACCOMMODATION",
                    "description": "Express Garment Pressing & Laundry",
                    "date": order_time_str,
                    "orderedAt": ordered_at_iso,
                    "quantity": 1,
                    "unitPrice": amt,
                    "amount": amt,
                    "details": "Same-day luxury garment care"
                })

        # E. RECEPTION (Check for paid add-ons)
        elif req_type == "RECEPTION":
            desc_lower = (req.description or "").lower()
            if any(k in desc_lower for k in ["late check", "late-check", "late checkout"]):
                amt = 1500.0
                line_items.append({
                    "id": f"item_rec_{req.id[:8]}",
                    "category": "ROOM_ACCOMMODATION",
                    "description": "Extended Late Check-Out (until 4:00 PM)",
                    "date": order_time_str,
                    "orderedAt": ordered_at_iso,
                    "quantity": 1,
                    "unitPrice": amt,
                    "amount": amt,
                    "details": "Guaranteed suite extension approved by Front Desk"
                })

        # F. OTHER (Check for experiences)
        elif req_type == "OTHER":
            desc_lower = (req.description or "").lower()
            if any(k in desc_lower for k in ["cabana", "beachfront cabana"]):
                amt = 2000.0
                line_items.append({
                    "id": f"item_exp_{req.id[:8]}",
                    "category": "RESORT_EXPERIENCES",
                    "description": "Sunset Beachfront Luxury Cabana Rental",
                    "date": order_time_str,
                    "orderedAt": ordered_at_iso,
                    "quantity": 1,
                    "unitPrice": amt,
                    "amount": amt,
                    "details": "Dedicated beach butler & tropical fruit basket"
                })
            elif any(k in desc_lower for k in ["dinner", "candlelight"]):
                amt = 6500.0
                line_items.append({
                    "id": f"item_exp_{req.id[:8]}",
                    "category": "RESORT_EXPERIENCES",
                    "description": "Private Candlelight Beachside 4-Course Dinner",
                    "date": order_time_str,
                    "orderedAt": ordered_at_iso,
                    "quantity": 1,
                    "unitPrice": amt,
                    "amount": amt,
                    "details": "Private beach setup with sommelier pairing"
                })
            elif any(k in desc_lower for k in ["jet ski", "watersport", "water sport"]):
                amt = 2800.0
                line_items.append({
                    "id": f"item_exp_{req.id[:8]}",
                    "category": "RESORT_EXPERIENCES",
                    "description": "Jet Ski Water Sports Safari",
                    "date": order_time_str,
                    "orderedAt": ordered_at_iso,
                    "quantity": 1,
                    "unitPrice": amt,
                    "amount": amt,
                    "details": "Coastal water adventure with safety marshal"
                })

    # Complimentary luxury amenities line item ($0)
    line_items.append({
        "id": f"item_amenity_{uuid.uuid4().hex[:6]}",
        "category": "RESORT_AMENITIES",
        "description": "High-Speed WiFi, Beachside Infinity Pool, Fitness Club & Concierge Access",
        "date": "Complimentary",
        "orderedAt": None,
        "quantity": 1,
        "unitPrice": 0.0,
        "amount": 0.0,
        "details": "Included in Suite Reservation"
    })

    # 3. Subtotal, Taxes & Gratuity
    subtotal = round(sum(item["amount"] for item in line_items), 2)

    try:
        service_charge_pct = float(settings.get("bill_service_charge_rate", "10"))
    except Exception:
        service_charge_pct = 10.0
    service_charge_rate = service_charge_pct / 100.0
    service_charge = round(subtotal * service_charge_rate, 2)

    try:
        tax_pct = float(settings.get("bill_tax_rate", "18"))
    except Exception:
        tax_pct = 18.0
    tax_rate = tax_pct / 100.0
    tax = round((subtotal + service_charge) * tax_rate, 2)
    tax_label = settings.get("bill_tax_label") or f"GST / Resort Tax ({int(tax_pct)}%)"

    tip = existing.tip if existing else 0.0
    grand_total = round(subtotal + service_charge + tax + tip, 2)

    if existing:
        # Dynamically update the existing bill line items and financials
        existing.lineItems = line_items
        existing.subtotal = subtotal
        existing.serviceChargeRate = service_charge_rate
        existing.serviceCharge = service_charge
        existing.taxRate = tax_rate
        existing.tax = tax
        existing.taxLabel = tax_label
        existing.tip = tip
        existing.grandTotal = grand_total
        db.add(existing)
        db.commit()
        db.refresh(existing)
        return existing

    # 4. Generate New Invoice Number
    room_str = room.number if room else "RESORT"
    inv_num = f"INV-2026-{room_str}-{uuid.uuid4().hex[:5].upper()}"

    bill = GuestBill(
        stayId=stay.id,
        bookingId=stay.bookingId,
        guestId=stay.guestId,
        roomId=stay.roomId,
        invoiceNumber=inv_num,
        lineItems=line_items,
        subtotal=subtotal,
        serviceChargeRate=service_charge_rate,
        serviceCharge=service_charge,
        taxRate=tax_rate,
        tax=tax,
        taxLabel=tax_label,
        tip=tip,
        grandTotal=grand_total,
        currency=currency,
        paymentStatus="PAID",
        notes=settings.get("bill_footer_message") or "Thank you for vacationing with us at Celestial Resort. We look forward to welcoming you again!",
        generatedAt=utcnow(),
        paidAt=utcnow()
    )

    db.add(bill)
    db.commit()
    db.refresh(bill)
    return bill
