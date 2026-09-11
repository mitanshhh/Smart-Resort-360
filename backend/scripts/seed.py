"""
Smart Resort 360 — Database Seed Script
=========================================
Run this ONCE to populate the database with demo data for development/hackathon demos.

    cd backend
    python scripts/seed.py

This script is intentionally NOT called on server startup (see app/main.py).
Production servers should only apply migrations via Alembic, not re-seed.
"""

import os
import sys

# Allow running from within the backend/ directory
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

import json
from datetime import datetime, timedelta
from typing import Dict, Any
from sqlmodel import SQLModel, Session, select
from sqlalchemy import text

from app.database import engine
from app.core.security import get_password_hash
from app.models import (
    User, RoleName, ResortSettings, Room, RoomType, RoomStatus,
    Guest, Booking, BookingStatus, Stay, StayStatus,
    ServiceRequest, ServiceRequestType, Priority, ServiceRequestStatus,
    InventoryItem, InventoryCategory, StaffShiftSchedule, ShiftType, ShiftStatus,
    RevenueRateSnapshot, AuditLog
)


def parse_datetime(dt_str: Any) -> datetime:
    if isinstance(dt_str, datetime):
        return dt_str
    if not dt_str:
        return datetime.now()
    try:
        return datetime.fromisoformat(str(dt_str).replace('Z', '+00:00'))
    except Exception:
        return datetime.now()


def seed_database():
    print("Dropping existing tables to clean legacy duplicates and schema mismatches...")
    with Session(engine) as db:
        try:
            # Query all table names in the 'public' schema from PostgreSQL
            result = db.exec(text("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")).all()
            for row in result:
                tbl = row[0]
                if tbl != "alembic_version":
                    try:
                        db.exec(text(f'DROP TABLE IF EXISTS "{tbl}" CASCADE'))
                        db.commit()
                    except Exception as err:
                        print(f"Warning dropping table {tbl}: {err}")
                        db.rollback()
        except Exception as e:
            print(f"Error listing tables from information_schema: {e}")
            db.rollback()

    try:
        SQLModel.metadata.drop_all(engine)
    except Exception:
        pass

    print("Creating fresh SQLModel database tables with unified snake_case schema...")
    SQLModel.metadata.create_all(engine)
    print("Tables initialized.")

    hashed_password = get_password_hash("demo123")

    with Session(engine) as db:
        # 1. Clean Service Requests and Chat Messages
        child_tables = ["chat_messages", "chat_conversations", "service_requests", "guest_sessions", "guest_bills"]
        for tbl in child_tables:
            try:
                db.exec(text(f"DELETE FROM {tbl}"))
                db.commit()
            except Exception:
                db.rollback()

        # 2. Seed Users / Demo Staff
        print("Seeding Users / Staff...")
        demo_users = [
            User(id="usr_admin", email="admin@resort.demo", passwordHash=hashed_password, role=RoleName.ADMIN),
            User(id="usr_frontdesk", email="frontdesk@resort.demo", passwordHash=hashed_password, role=RoleName.FRONT_DESK),
            User(id="usr_housekeeping", email="housekeeping@resort.demo", passwordHash=hashed_password, role=RoleName.HOUSEKEEPING),
            User(id="usr_maintenance", email="maintenance@resort.demo", passwordHash=hashed_password, role=RoleName.MAINTENANCE),
            User(id="usr_chef", email="chef@resort.demo", passwordHash=hashed_password, role=RoleName.RESTAURANT),
            User(id="usr_restaurant", email="restaurant@resort.demo", passwordHash=hashed_password, role=RoleName.RESTAURANT),
        ]
        for u in demo_users:
            existing = db.exec(select(User).where(User.email == u.email)).first()
            if not existing:
                db.add(u)
            else:
                existing.passwordHash = hashed_password
                existing.role = u.role
                db.add(existing)
        db.commit()

        # 3. Seed Resort Settings
        existing_settings = db.exec(select(ResortSettings)).first()
        if not existing_settings:
            print("Seeding ResortSettings...")
            settings_obj = ResortSettings(
                name="Celestial Resort",
                address="1 Celestial Drive, Paradise Beach",
                phone="+1-800-CELESTIAL",
                email="concierge@celestialresort.com",
                wifiSsid="CelestialGuest_Ultra",
                wifiPassword="CelestialStay2026!",
                currency="INR"
            )
            db.add(settings_obj)
            db.commit()

        # 4. Seed Rooms
        default_rooms = [
            {"id": "room_101", "number": "101", "floor": 1, "type": RoomType.STANDARD, "basePrice": 9800.0, "status": RoomStatus.OCCUPIED},
            {"id": "room_102", "number": "102", "floor": 1, "type": RoomType.STANDARD, "basePrice": 9800.0, "status": RoomStatus.AVAILABLE},
            {"id": "room_103", "number": "103", "floor": 1, "type": RoomType.DELUXE, "basePrice": 17400.0, "status": RoomStatus.OCCUPIED},
            {"id": "room_104", "number": "104", "floor": 1, "type": RoomType.DELUXE, "basePrice": 17400.0, "status": RoomStatus.OCCUPIED},
            {"id": "room_105", "number": "105", "floor": 1, "type": RoomType.DELUXE, "basePrice": 17400.0, "status": RoomStatus.OCCUPIED},
            {"id": "room_201", "number": "201", "floor": 2, "type": RoomType.SUITE, "basePrice": 31400.0, "status": RoomStatus.AVAILABLE},
            {"id": "room_202", "number": "202", "floor": 2, "type": RoomType.PRESIDENTIAL, "basePrice": 63000.0, "status": RoomStatus.OCCUPIED},
            {"id": "room_301", "number": "301", "floor": 3, "type": RoomType.VILLA, "basePrice": 101600.0, "status": RoomStatus.OCCUPIED},
        ]

        for dr in default_rooms:
            r_obj = Room(
                id=dr["id"],
                number=dr["number"],
                floor=dr["floor"],
                type=dr["type"],
                capacity=2,
                amenities=["wifi", "tv", "ac", "ocean_view"],
                basePrice=dr["basePrice"],
                currency="INR",
                qrIdentifier=f"qr_{dr['number']}",
                qrCodeUrl=f"/r/{dr['number']}",
                status=dr["status"],
                description="Luxury Ocean View Room"
            )
            db.merge(r_obj)
        db.commit()

        full_guests = [
            {"id": "gst_101", "firstName": "John", "lastName": "Doe", "email": "john.doe@email.com", "phone": "+919876543210", "nationality": "India"},
            {"id": "gst_102", "firstName": "Jane", "lastName": "Smith", "email": "jane.smith@email.com", "phone": "+919876543211", "nationality": "United Kingdom"},
            {"id": "gst_105", "firstName": "Sarah", "lastName": "Jenkins", "email": "sarah.jenkins@email.com", "phone": "+919876543225", "nationality": "United States"},
            {"id": "gst_106", "firstName": "Alex", "lastName": "Rivera", "email": "alex.rivera@email.com", "phone": "+919876543226", "nationality": "Spain"},
            {"id": "gst_107", "firstName": "Priya", "lastName": "Sharma", "email": "priya.sharma@email.com", "phone": "+919876543227", "nationality": "India"},
            {"id": "gst_108", "firstName": "Aris", "lastName": "Thorne", "email": "aris.thorne@email.com", "phone": "+919876543228", "nationality": "Greece"},
            {"id": "gst_201", "firstName": "Marie", "lastName": "Dubois", "email": "marie.dubois@email.com", "phone": "+919876543212", "nationality": "France"},
            {"id": "gst_301", "firstName": "Carlos", "lastName": "Rodriguez", "email": "carlos.rodriguez@email.com", "phone": "+919876543213", "nationality": "Spain"}
        ]
        for g in full_guests:
            guest_obj = Guest(
                id=g["id"],
                email=g["email"],
                phone=g["phone"],
                firstName=g["firstName"],
                lastName=g["lastName"],
                nationality=g["nationality"]
            )
            db.merge(guest_obj)
        db.commit()

        # 5. Seed Bookings & Stays
        now = datetime.now()
        full_stays = [
            {"id": "sty_101", "bookingId": "bkg_101", "roomId": "room_101", "guestId": "gst_106", "checkInAt": now - timedelta(hours=2), "checkOutAt": now + timedelta(days=3), "status": StayStatus.CHECKED_IN, "adults": 2, "children": 0, "totalAmount": 29400.0},
            {"id": "sty_102", "bookingId": "bkg_102", "roomId": "room_102", "guestId": "gst_107", "checkInAt": now + timedelta(hours=3), "checkOutAt": now + timedelta(days=2), "status": StayStatus.RESERVED, "adults": 2, "children": 1, "totalAmount": 19600.0},
            {"id": "sty_103", "bookingId": "bkg_103", "roomId": "room_103", "guestId": "gst_101", "checkInAt": now - timedelta(days=1), "checkOutAt": now + timedelta(days=2), "status": StayStatus.ACTIVE, "adults": 2, "children": 0, "totalAmount": 29400.0},
            {"id": "sty_104", "bookingId": "bkg_104", "roomId": "room_104", "guestId": "gst_102", "checkInAt": now - timedelta(days=1), "checkOutAt": now + timedelta(days=2), "status": StayStatus.ACTIVE, "adults": 2, "children": 0, "totalAmount": 29400.0},
            {"id": "sty_105", "bookingId": "bkg_105", "roomId": "room_105", "guestId": "gst_105", "checkInAt": now - timedelta(days=3), "checkOutAt": now + timedelta(hours=1), "status": StayStatus.CHECKED_IN, "adults": 1, "children": 0, "totalAmount": 29400.0},
            {"id": "sty_201", "bookingId": "bkg_201", "roomId": "room_201", "guestId": "gst_108", "checkInAt": now + timedelta(hours=4), "checkOutAt": now + timedelta(days=3), "status": StayStatus.RESERVED, "adults": 2, "children": 0, "totalAmount": 52200.0},
            {"id": "sty_202", "bookingId": "bkg_202", "roomId": "room_202", "guestId": "gst_201", "checkInAt": now - timedelta(days=2), "checkOutAt": now + timedelta(days=1), "status": StayStatus.ACTIVE, "adults": 2, "children": 0, "totalAmount": 52200.0},
            {"id": "sty_301", "bookingId": "bkg_301", "roomId": "room_301", "guestId": "gst_301", "checkInAt": now - timedelta(days=1), "checkOutAt": now + timedelta(days=3), "status": StayStatus.ACTIVE, "adults": 4, "children": 2, "totalAmount": 84000.0}
        ]
        for s in full_stays:
            bkg_status_enum = BookingStatus.CHECKED_IN if s["status"] in [StayStatus.CHECKED_IN, StayStatus.ACTIVE] else BookingStatus.RESERVED
            bkg_obj = Booking(
                id=s["bookingId"],
                guestId=s["guestId"],
                roomId=s["roomId"],
                checkIn=s["checkInAt"],
                checkOut=s["checkOutAt"],
                status=bkg_status_enum,
                totalAmount=s["totalAmount"],
                currency="INR"
            )
            db.merge(bkg_obj)
            stay_obj = Stay(
                id=s["id"],
                bookingId=s["bookingId"],
                roomId=s["roomId"],
                guestId=s["guestId"],
                checkInAt=s["checkInAt"],
                checkOutAt=s["checkOutAt"],
                status=s["status"],
                adults=s["adults"],
                children=s["children"]
            )
            db.merge(stay_obj)
        db.commit()

        # 6. Seed Inventory Items
        existing_inventory = db.exec(select(InventoryItem)).all()
        if not existing_inventory or len(existing_inventory) < 15:
            print("Seeding F&B Inventory Items...")
            raw_materials = [
                {"id": "inv_raw_101", "name": "Milk", "category": "DAIRY", "quantity": 45.0, "unit": "L", "minThreshold": 20.0, "unitCost": 65.0, "supplier": "Amul Dairy Fresh"},
                {"id": "inv_raw_102", "name": "Cheese", "category": "DAIRY", "quantity": 15.0, "unit": "kg", "minThreshold": 8.0, "unitCost": 450.0, "supplier": "Amul Dairy Fresh"},
                {"id": "inv_raw_103", "name": "Ghee", "category": "DAIRY", "quantity": 12.0, "unit": "kg", "minThreshold": 5.0, "unitCost": 620.0, "supplier": "Desi Dairy Farms"},
                {"id": "inv_raw_104", "name": "Butter", "category": "DAIRY", "quantity": 18.0, "unit": "kg", "minThreshold": 6.0, "unitCost": 380.0, "supplier": "Amul Dairy Fresh"},
                {"id": "inv_raw_105", "name": "Cream", "category": "DAIRY", "quantity": 10.0, "unit": "L", "minThreshold": 4.0, "unitCost": 220.0, "supplier": "Amul Dairy Fresh"},
                {"id": "inv_raw_106", "name": "Yogurt", "category": "DAIRY", "quantity": 25.0, "unit": "kg", "minThreshold": 10.0, "unitCost": 90.0, "supplier": "Desi Dairy Farms"},
                {"id": "inv_raw_107", "name": "Chicken", "category": "PROTEINS", "quantity": 35.0, "unit": "kg", "minThreshold": 15.0, "unitCost": 240.0, "supplier": "Fresh Poultry Supplies"},
                {"id": "inv_raw_108", "name": "Prawns", "category": "PROTEINS", "quantity": 8.0, "unit": "kg", "minThreshold": 12.0, "unitCost": 850.0, "supplier": "Coastal Seafood Direct"},
                {"id": "inv_raw_109", "name": "Fish", "category": "PROTEINS", "quantity": 14.0, "unit": "kg", "minThreshold": 10.0, "unitCost": 550.0, "supplier": "Coastal Seafood Direct"},
                {"id": "inv_raw_110", "name": "Mutton", "category": "PROTEINS", "quantity": 16.0, "unit": "kg", "minThreshold": 8.0, "unitCost": 780.0, "supplier": "Prime Meats"},
                {"id": "inv_raw_111", "name": "Eggs", "category": "PROTEINS", "quantity": 180.0, "unit": "pcs", "minThreshold": 50.0, "unitCost": 7.0, "supplier": "Fresh Poultry Supplies"},
                {"id": "inv_raw_112", "name": "Paneer", "category": "PROTEINS", "quantity": 20.0, "unit": "kg", "minThreshold": 8.0, "unitCost": 320.0, "supplier": "Desi Dairy Farms"},
                {"id": "inv_raw_113", "name": "Tomatoes", "category": "PRODUCE", "quantity": 40.0, "unit": "kg", "minThreshold": 15.0, "unitCost": 40.0, "supplier": "Green Valley Organics"},
                {"id": "inv_raw_114", "name": "Onions", "category": "PRODUCE", "quantity": 55.0, "unit": "kg", "minThreshold": 20.0, "unitCost": 35.0, "supplier": "Green Valley Organics"},
                {"id": "inv_raw_115", "name": "Potatoes", "category": "PRODUCE", "quantity": 60.0, "unit": "kg", "minThreshold": 25.0, "unitCost": 28.0, "supplier": "Green Valley Organics"},
                {"id": "inv_raw_118", "name": "Coffee Beans", "category": "BEVERAGES", "quantity": 14.0, "unit": "kg", "minThreshold": 5.0, "unitCost": 950.0, "supplier": "Blue Tokai Coffee Roasters"},
                {"id": "inv_raw_119", "name": "Tea Leaves", "category": "BEVERAGES", "quantity": 10.0, "unit": "kg", "minThreshold": 3.0, "unitCost": 650.0, "supplier": "Darjeeling Tea Estate"},
                {"id": "inv_raw_120", "name": "Red Wine", "category": "BEVERAGES", "quantity": 16.0, "unit": "btl", "minThreshold": 6.0, "unitCost": 1800.0, "supplier": "Sula Vineyards"},
                {"id": "inv_raw_123", "name": "Basmati Rice", "category": "STAPLES", "quantity": 80.0, "unit": "kg", "minThreshold": 30.0, "unitCost": 120.0, "supplier": "India Gate Wholesale"},
                {"id": "inv_raw_124", "name": "Wheat Flour", "category": "STAPLES", "quantity": 70.0, "unit": "kg", "minThreshold": 25.0, "unitCost": 45.0, "supplier": "India Gate Wholesale"},
                {"id": "inv_raw_125", "name": "Cooking Oil", "category": "STAPLES", "quantity": 50.0, "unit": "L", "minThreshold": 20.0, "unitCost": 140.0, "supplier": "Sunpure Foods"},
                {"id": "inv_raw_126", "name": "Spices", "category": "STAPLES", "quantity": 15.0, "unit": "kg", "minThreshold": 5.0, "unitCost": 480.0, "supplier": "Kerala Spice Co"},
            ]
            for inv in raw_materials:
                inv_obj = InventoryItem(
                    id=inv["id"],
                    sku=f"RAW-{inv['id'][-3:]}",
                    name=inv["name"],
                    category=inv["category"],
                    quantity=inv["quantity"],
                    unit=inv["unit"],
                    minThreshold=inv["minThreshold"],
                    unitCost=inv["unitCost"],
                    supplier=inv["supplier"],
                    lastRestockedAt=datetime.now() - timedelta(days=2)
                )
                db.merge(inv_obj)
            db.commit()

        # 7. Seed Service Requests (0 initial requests for clean fresh reset)
        demo_requests = []
        for req in demo_requests:
            sr_obj = ServiceRequest(
                id=req["id"],
                stayId=req["stayId"],
                roomId=req["roomId"],
                guestId=req["guestId"],
                type=req["type"],
                description=req["description"],
                priority=req["priority"],
                status=req["status"],
                createdAt=now - timedelta(minutes=15 * int(req["id"][-1]))
            )
            db.merge(sr_obj)
        db.commit()

        # 8. Seed Revenue Historical Rate Snapshots
        existing_rates = db.exec(select(RevenueRateSnapshot)).all()
        if not existing_rates:
            print("Seeding Revenue Historical Rate Snapshots...")
            now = datetime.now()
            for i in range(30):
                target_date = now - timedelta(days=(30 - i))
                is_weekend = target_date.weekday() in [4, 5, 6]
                occ = 85.0 if is_weekend else 62.0
                demand = 88.0 if is_weekend else 60.0
                snapshot = RevenueRateSnapshot(
                    date=target_date,
                    roomType="DELUXE",
                    basePrice=12500.0,
                    recommendedPrice=16500.0 if is_weekend else 12500.0,
                    demandScore=demand,
                    projectedOccupancy=occ,
                    applied=True,
                    appliedAt=target_date
                )
                db.add(snapshot)
            db.commit()

        # 9. Seed Resort Features (Experiences & Spa)
        from app.models import ResortFeature
        existing_features = db.exec(select(ResortFeature)).all()
        if not existing_features:
            print("Seeding Resort Features...")
            demo_features = [
                ResortFeature(
                    id="feat_spa_couple",
                    name="Couple Aromatherapy Relaxing Massage",
                    category="SPA",
                    description="90-minute full body massage with warm botanical oils in private couple suite.",
                    price=5000.0,
                    capacity=2,
                    duration="90 mins",
                    isPaid=True,
                    isActive=True
                ),
                ResortFeature(
                    id="feat_spa_abhyanga",
                    name="Ayurvedic Abhyanga Deep Tissue Treatment",
                    category="SPA",
                    description="Traditional 60-minute therapeutic herbal oil massage designed for deep muscular rejuvenation.",
                    price=3500.0,
                    capacity=1,
                    duration="60 mins",
                    isPaid=True,
                    isActive=True
                ),
                ResortFeature(
                    id="feat_cabana",
                    name="Sunset Beachfront Luxury Cabana Rental",
                    category="EXPERIENCE",
                    description="Exclusive private beachfront cabana rental with dedicated beach butler service & tropical fruit basket.",
                    price=2000.0,
                    capacity=4,
                    duration="4 Hours",
                    isPaid=True,
                    isActive=True
                ),
                ResortFeature(
                    id="feat_dinner",
                    name="Private Candlelight Beachside 4-Course Dinner",
                    category="EXPERIENCE",
                    description="Romantic private dining setup on white sands with oceanfront 4-course menu and sommelier wine pairing.",
                    price=6500.0,
                    capacity=2,
                    duration="3 Hours",
                    isPaid=True,
                    isActive=True
                ),
                ResortFeature(
                    id="feat_jetski",
                    name="Jet Ski Water Sports Safari",
                    category="EXPERIENCE",
                    description="Guided 45-minute coastal water adventure safari with professional safety marshal.",
                    price=2800.0,
                    capacity=2,
                    duration="45 mins",
                    isPaid=True,
                    isActive=True
                )
            ]
            for f in demo_features:
                db.add(f)
            db.commit()

        # 10. Seed Sample Guest Feedback Entries (Tally Analytics)
        from app.models import GuestFeedback
        existing_feedback = db.exec(select(GuestFeedback)).all()
        if not existing_feedback:
            print("Seeding Sample Guest Feedback Submissions...")
            demo_feedbacks = [
                GuestFeedback(
                    id="fb_101",
                    formName="Smart Resort 360 - Guest Feedback Form",
                    submissionId="sub_tally_101",
                    guestName="Ananya Sharma",
                    roomNumber="104",
                    staffScore=5,
                    roomScore=5,
                    foodScore=5,
                    npsScore=10,
                    overallRating=5.0,
                    comments="The concierge staff was wonderfully helpful. Oceanfront breakfast was unbelievable!",
                    sentimentLabel="POSITIVE",
                    sentimentScore=96.5,
                    intentTags=["STAFF_PRAISE", "FOOD_DINING", "HIGH_SATISFACTION"],
                    createdAt=datetime.now() - timedelta(hours=3)
                ),
                GuestFeedback(
                    id="fb_102",
                    formName="Smart Resort 360 - Guest Feedback Form",
                    submissionId="sub_tally_102",
                    guestName="Priya Patel",
                    roomNumber="102",
                    staffScore=5,
                    roomScore=5,
                    foodScore=5,
                    npsScore=10,
                    overallRating=5.0,
                    comments="Staff hospitality was world-class! Check-in took under 2 minutes. Best resort experience!",
                    sentimentLabel="POSITIVE",
                    sentimentScore=98.0,
                    intentTags=["STAFF_PRAISE", "CHECKIN_SPEED", "HIGH_SATISFACTION"],
                    createdAt=datetime.now() - timedelta(hours=8)
                ),
                GuestFeedback(
                    id="fb_103",
                    formName="Smart Resort 360 - Guest Feedback Form",
                    submissionId="sub_tally_103",
                    guestName="Marcus Vance",
                    roomNumber="201",
                    staffScore=5,
                    roomScore=4,
                    foodScore=5,
                    npsScore=9,
                    overallRating=4.8,
                    comments="Housekeeping was prompt. Sunset cocktail at infinity pool bar was spectacular.",
                    sentimentLabel="POSITIVE",
                    sentimentScore=92.0,
                    intentTags=["ROOM_QUALITY", "AMENITIES_SPA"],
                    createdAt=datetime.now() - timedelta(hours=14)
                ),
                GuestFeedback(
                    id="fb_104",
                    formName="Smart Resort 360 - Guest Feedback Form",
                    submissionId="sub_tally_104",
                    guestName="Siddharth Verma",
                    roomNumber="202",
                    staffScore=4,
                    roomScore=4,
                    foodScore=4,
                    npsScore=8,
                    overallRating=4.2,
                    comments="Overall great stay. Food order at beach lounge had a slight delay during peak dinner hours.",
                    sentimentLabel="NEUTRAL",
                    sentimentScore=72.0,
                    intentTags=["FOOD_DINING", "SERVICE_ISSUE"],
                    createdAt=datetime.now() - timedelta(days=1)
                ),
            ]
            for fb in demo_feedbacks:
                db.add(fb)
            db.commit()

        print("[OK] Database seeding completed successfully!")


if __name__ == "__main__":
    seed_database()

