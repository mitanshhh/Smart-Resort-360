import json
import os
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

def migrate_and_cleanup_legacy_pascal_tables(db: Session):
    table_mappings = [
        ('"User"', 'user'),
        ('"StaffProfile"', 'staffprofile'),
        ('"Guest"', 'guest'),
        ('"Room"', 'room'),
        ('"Booking"', 'booking'),
        ('"Stay"', 'stay'),
        ('"GuestSession"', 'guestsession'),
        ('"ServiceRequest"', 'servicerequest'),
        ('"ChatConversation"', 'chatconversation'),
        ('"ChatMessage"', 'chatmessage'),
        ('"AuditLog"', 'auditlog'),
        ('"ResortSettings"', 'resortsettings'),
        ('"InventoryItem"', 'inventoryitem'),
        ('"ModelTrainingLog"', 'modeltraininglog'),
        ('"RevenueRateSnapshot"', 'revenueratesnapshot'),
        ('"StaffShiftSchedule"', 'staffshiftschedule'),
        ('"UserSession"', 'usersession'),
        ('"users"', 'user'),
        ('"conversations"', 'chatconversation'),
        ('"messages"', 'chatmessage'),
    ]


    for pascal_tbl, lower_tbl in table_mappings:
        try:
            check_res = db.exec(text(f"SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '{pascal_tbl.replace('\"', '')}');")).first()
            exists = check_res[0] if check_res else False
            if exists:
                print(f"Migrating data from legacy table {pascal_tbl} to {lower_tbl}...")
                try:
                    db.exec(text(f"INSERT INTO {lower_tbl} SELECT * FROM {pascal_tbl} ON CONFLICT DO NOTHING;"))
                    db.commit()
                except Exception as e:
                    print(f"Data copy note for {pascal_tbl} -> {lower_tbl}: {e}")
                    db.rollback()
                
                print(f"Dropping legacy redundant table {pascal_tbl}...")
                try:
                    db.exec(text(f"DROP TABLE IF EXISTS {pascal_tbl} CASCADE;"))
                    db.commit()
                except Exception as e:
                    print(f"Drop note for {pascal_tbl}: {e}")
                    db.rollback()
        except Exception as ex:
            db.rollback()

def seed_database():
    print("Creating SQLModel database tables...")
    SQLModel.metadata.create_all(engine)
    print("Tables initialized.")

    with Session(engine) as db:
        migrate_and_cleanup_legacy_pascal_tables(db)

    # Locate resort_db.json
    db_json_path = os.path.join(os.path.dirname(__file__), "..", "data", "resort_db.json")
    if not os.path.exists(db_json_path):
        db_json_path = os.path.join(os.path.dirname(__file__), "data", "resort_db.json")

    data: Dict[str, Any] = {}
    if os.path.exists(db_json_path):
        with open(db_json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            print(f"Loaded seed dataset from {db_json_path}")
    else:
        print("Notice: resort_db.json not found, using programmatic defaults.")

    hashed_password = get_password_hash("demo123")

    with Session(engine) as db:
        # 1. Seed Users / Demo Staff
        existing_users = db.exec(select(User)).all()
        if not existing_users:
            print("Seeding Users...")
            demo_users = [
                User(id="usr_admin", email="admin@resort.demo", passwordHash=hashed_password, role=RoleName.ADMIN),
                User(id="usr_frontdesk", email="frontdesk@resort.demo", passwordHash=hashed_password, role=RoleName.FRONT_DESK),
                User(id="usr_housekeeping", email="housekeeping@resort.demo", passwordHash=hashed_password, role=RoleName.HOUSEKEEPING),
                User(id="usr_maintenance", email="maintenance@resort.demo", passwordHash=hashed_password, role=RoleName.MAINTENANCE),
                User(id="usr_chef", email="chef@resort.demo", passwordHash=hashed_password, role=RoleName.RESTAURANT),
            ]
            for u in demo_users:
                db.add(u)
            db.commit()

        # 2. Seed Resort Settings
        existing_settings = db.exec(select(ResortSettings)).first()
        if not existing_settings:
            print("Seeding ResortSettings...")
            json_settings = data.get("settings", {})
            settings = ResortSettings(
                name=json_settings.get("resort_name", "Grand Paradise Resort"),
                address=json_settings.get("resort_address", "123 Paradise Beach, Tropical Bay"),
                phone=json_settings.get("resort_phone", "+1-800-PARADISE"),
                email=json_settings.get("resort_email", "concierge@paradiseresort.com"),
                wifiSsid=json_settings.get("wifi_ssid", "Paradise_Guest_Ultra"),
                wifiPassword=json_settings.get("wifi_password", "paradise2024!"),
                currency=json_settings.get("currency", "INR")
            )
            db.add(settings)
            db.commit()

        # 3. Seed Rooms
        existing_rooms = db.exec(select(Room)).all()
        if not existing_rooms and data.get("rooms"):
            print("Seeding Rooms...")
            for r in data["rooms"]:
                r_type_str = r.get("type", "STANDARD").upper()
                r_type_enum = RoomType[r_type_str] if r_type_str in RoomType.__members__ else RoomType.STANDARD
                r_status_str = r.get("status", "AVAILABLE").upper()
                r_status_enum = RoomStatus[r_status_str] if r_status_str in RoomStatus.__members__ else RoomStatus.AVAILABLE

                room_obj = Room(
                    id=r["id"],
                    number=r["number"],
                    floor=r.get("floor", 1),
                    type=r_type_enum,
                    capacity=r.get("capacity", 2),
                    amenities=r.get("amenities", ["wifi", "tv", "ac"]),
                    basePrice=r.get("basePrice", 9800.0),
                    currency=r.get("currency", "INR"),
                    qrIdentifier=r.get("qrIdentifier", f"qr_{r['number']}"),
                    qrCodeUrl=r.get("qrCodeUrl", f"/r/{r['number']}"),
                    status=r_status_enum,
                    description=r.get("description", "Luxury Ocean View Room")
                )
                db.add(room_obj)
            db.commit()

        # 4. Safe Child Cascade Deletion for Clean Reseeding
        child_tables = ["chatmessage", "chatconversation", "servicerequest", "guestsession", "stay", "booking", "guest"]
        for tbl in child_tables:
            try:
                db.exec(text(f"DELETE FROM {tbl}"))
                db.commit()
            except Exception as e:
                db.rollback()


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

        # Purge legacy fnb_ items from InventoryItem table
        legacy_items = db.exec(select(InventoryItem).where(InventoryItem.id.like("fnb_%"))).all()
        for item in legacy_items:
            db.delete(item)
        db.commit()


        # 6. Seed Inventory Items (Clean Raw Materials)
        existing_inventory = db.exec(select(InventoryItem)).all()
        if not existing_inventory or len(existing_inventory) < 15:
            print("Seeding Clean Raw Material F&B Inventory Items...")
            raw_materials = [
                # DAIRY
                {"id": "inv_raw_101", "name": "Milk", "category": "DAIRY", "quantity": 45.0, "unit": "L", "minThreshold": 20.0, "unitCost": 65.0, "supplier": "Amul Dairy Fresh"},
                {"id": "inv_raw_102", "name": "Cheese", "category": "DAIRY", "quantity": 15.0, "unit": "kg", "minThreshold": 8.0, "unitCost": 450.0, "supplier": "Amul Dairy Fresh"},
                {"id": "inv_raw_103", "name": "Ghee", "category": "DAIRY", "quantity": 12.0, "unit": "kg", "minThreshold": 5.0, "unitCost": 620.0, "supplier": "Desi Dairy Farms"},
                {"id": "inv_raw_104", "name": "Butter", "category": "DAIRY", "quantity": 18.0, "unit": "kg", "minThreshold": 6.0, "unitCost": 380.0, "supplier": "Amul Dairy Fresh"},
                {"id": "inv_raw_105", "name": "Cream", "category": "DAIRY", "quantity": 10.0, "unit": "L", "minThreshold": 4.0, "unitCost": 220.0, "supplier": "Amul Dairy Fresh"},
                {"id": "inv_raw_106", "name": "Yogurt", "category": "DAIRY", "quantity": 25.0, "unit": "kg", "minThreshold": 10.0, "unitCost": 90.0, "supplier": "Desi Dairy Farms"},

                # PROTEINS
                {"id": "inv_raw_107", "name": "Chicken", "category": "PROTEINS", "quantity": 35.0, "unit": "kg", "minThreshold": 15.0, "unitCost": 240.0, "supplier": "Fresh Poultry Supplies"},
                {"id": "inv_raw_108", "name": "Prawns", "category": "PROTEINS", "quantity": 8.0, "unit": "kg", "minThreshold": 12.0, "unitCost": 850.0, "supplier": "Coastal Seafood Direct"},
                {"id": "inv_raw_109", "name": "Fish", "category": "PROTEINS", "quantity": 14.0, "unit": "kg", "minThreshold": 10.0, "unitCost": 550.0, "supplier": "Coastal Seafood Direct"},
                {"id": "inv_raw_110", "name": "Mutton", "category": "PROTEINS", "quantity": 16.0, "unit": "kg", "minThreshold": 8.0, "unitCost": 780.0, "supplier": "Prime Meats"},
                {"id": "inv_raw_111", "name": "Eggs", "category": "PROTEINS", "quantity": 180.0, "unit": "pcs", "minThreshold": 50.0, "unitCost": 7.0, "supplier": "Fresh Poultry Supplies"},
                {"id": "inv_raw_112", "name": "Paneer", "category": "PROTEINS", "quantity": 20.0, "unit": "kg", "minThreshold": 8.0, "unitCost": 320.0, "supplier": "Desi Dairy Farms"},

                # PRODUCE
                {"id": "inv_raw_113", "name": "Tomatoes", "category": "PRODUCE", "quantity": 40.0, "unit": "kg", "minThreshold": 15.0, "unitCost": 40.0, "supplier": "Green Valley Organics"},
                {"id": "inv_raw_114", "name": "Onions", "category": "PRODUCE", "quantity": 55.0, "unit": "kg", "minThreshold": 20.0, "unitCost": 35.0, "supplier": "Green Valley Organics"},
                {"id": "inv_raw_115", "name": "Potatoes", "category": "PRODUCE", "quantity": 60.0, "unit": "kg", "minThreshold": 25.0, "unitCost": 28.0, "supplier": "Green Valley Organics"},
                {"id": "inv_raw_116", "name": "Garlic", "category": "PRODUCE", "quantity": 8.0, "unit": "kg", "minThreshold": 3.0, "unitCost": 180.0, "supplier": "Green Valley Organics"},
                {"id": "inv_raw_117", "name": "Ginger", "category": "PRODUCE", "quantity": 6.0, "unit": "kg", "minThreshold": 2.0, "unitCost": 160.0, "supplier": "Green Valley Organics"},

                # BEVERAGES & BAR
                {"id": "inv_raw_118", "name": "Coffee Beans", "category": "BEVERAGES", "quantity": 14.0, "unit": "kg", "minThreshold": 5.0, "unitCost": 950.0, "supplier": "Blue Tokai Coffee Roasters"},
                {"id": "inv_raw_119", "name": "Tea Leaves", "category": "BEVERAGES", "quantity": 10.0, "unit": "kg", "minThreshold": 3.0, "unitCost": 650.0, "supplier": "Darjeeling Tea Estate"},
                {"id": "inv_raw_120", "name": "Red Wine", "category": "BEVERAGES", "quantity": 16.0, "unit": "btl", "minThreshold": 6.0, "unitCost": 1800.0, "supplier": "Sula Vineyards"},
                {"id": "inv_raw_121", "name": "White Wine", "category": "BEVERAGES", "quantity": 12.0, "unit": "btl", "minThreshold": 5.0, "unitCost": 1750.0, "supplier": "Sula Vineyards"},
                {"id": "inv_raw_122", "name": "Whiskey", "category": "BEVERAGES", "quantity": 10.0, "unit": "btl", "minThreshold": 4.0, "unitCost": 3200.0, "supplier": "Global Beverage Distributors"},

                # STAPLES & SPICES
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


        # 7. Seed Service Requests
        existing_requests = db.exec(select(ServiceRequest)).all()
        if not existing_requests and data.get("requests"):
            print("Seeding Service Requests...")
            for req in data["requests"]:
                req_type_str = req.get("type", "HOUSEKEEPING").upper()
                req_type_enum = ServiceRequestType[req_type_str] if req_type_str in ServiceRequestType.__members__ else ServiceRequestType.HOUSEKEEPING
                priority_str = req.get("priority", "NORMAL").upper()
                priority_enum = Priority[priority_str] if priority_str in Priority.__members__ else Priority.NORMAL
                status_str = req.get("status", "PENDING").upper()
                status_enum = ServiceRequestStatus[status_str] if status_str in ServiceRequestStatus.__members__ else ServiceRequestStatus.PENDING

                sr_obj = ServiceRequest(
                    id=req["id"],
                    stayId=req.get("stayId", "sty_101"),
                    roomId=req.get("roomId", "room_101"),
                    guestId=req.get("guestId", "gst_101"),
                    type=req_type_enum,
                    description=req.get("description", req.get("title", "Service Request")),
                    priority=priority_enum,
                    status=status_enum,
                    createdAt=parse_datetime(req.get("createdAt"))
                )
                db.add(sr_obj)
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

        print("Database seeding completed successfully!")

if __name__ == "__main__":
    seed_database()
