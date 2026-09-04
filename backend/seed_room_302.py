import os
from dotenv import load_dotenv
load_dotenv()
from sqlalchemy import text
from app.database import engine

with engine.connect() as conn:
    # Check if room 302 exists
    r = conn.execute(text("SELECT id, number FROM \"Room\" WHERE number = '302'")).fetchone()
    if not r:
        print("Inserting Room 302 with raw SQL to match PostgreSQL schema...")
        conn.execute(text("""
            INSERT INTO "Room" (
                id, number, floor, type, capacity, amenities, "basePrice", currency,
                "qrIdentifier", "qrCodeUrl", status, description, images, "createdAt", "updatedAt"
            ) VALUES (
                'room_302', '302', 3, 'SUITE', 4, 
                ARRAY['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'jacuzzi'],
                799.0, 'USD', 'qr_sec_r302_8a2c10b4', '/r/qr_sec_r302_8a2c10b4',
                'OCCUPIED', 'Royal Horizon Penthouse Suite with private infinity plunge pool.',
                ARRAY[]::text[], NOW(), NOW()
            )
        """))
        conn.commit()
        print("Room 302 inserted!")
    else:
        print("Room 302 already exists:", r)

    # Check or insert Guest Priya Patel
    g = conn.execute(text("SELECT id FROM \"Guest\" WHERE phone = '+919834567890'")).fetchone()
    if not g:
        print("Inserting Guest Priya Patel...")
        conn.execute(text("""
            INSERT INTO "Guest" (
                id, "firstName", "lastName", phone, email, nationality, "createdAt", "updatedAt"
            ) VALUES (
                'gst_302', 'Priya', 'Patel', '+919834567890', 'priya.patel@resort.demo',
                'Indian', NOW(), NOW()
            )
        """))
        conn.commit()
        g_id = 'gst_302'
    else:
        g_id = g[0]

    # Check or insert Booking & Stay
    b = conn.execute(text("SELECT id FROM \"Booking\" WHERE \"roomId\" = 'room_302'")).fetchone()
    if not b:
        print("Inserting Booking for Room 302...")
        conn.execute(text("""
            INSERT INTO "Booking" (
                id, "guestId", "roomId", "checkIn", "checkOut", status, "totalAmount", currency, source, "createdAt", "updatedAt"
            ) VALUES (
                'bkg_302', 'gst_302', 'room_302', NOW() - INTERVAL '1 day', NOW() + INTERVAL '4 days',
                'CHECKED_IN', 3995.0, 'USD', 'DIRECT_VIP', NOW(), NOW()
            )
        """))
        conn.commit()

    s = conn.execute(text("SELECT id FROM \"Stay\" WHERE \"roomId\" = 'room_302'")).fetchone()
    if not s:
        print("Inserting Stay for Room 302...")
        conn.execute(text("""
            INSERT INTO "Stay" (
                id, "bookingId", "roomId", "guestId", "checkInAt", status, "adults", "children", "createdAt", "updatedAt"
            ) VALUES (
                'sty_302', 'bkg_302', 'room_302', 'gst_302', NOW() - INTERVAL '1 day',
                'ACTIVE', 2, 0, NOW(), NOW()
            )
        """))
        conn.commit()
        print("Stay for Room 302 created successfully!")
    else:
        print("Stay exists:", s)
