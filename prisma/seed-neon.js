const { Pool } = require('@neondatabase/serverless');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const dotenv = require('dotenv');

dotenv.config({ path: '.env' });

const dbUrl = process.env.DATABASE_URL;
console.log("Connecting to Cloud PostgreSQL:", dbUrl ? dbUrl.split('@')[1] : 'NO URL');

const pool = new Pool({ connectionString: dbUrl });

async function seed() {
  const client = await pool.connect();
  try {
    console.log("🌱 Database connected! Cleaning up old tables...");
    await client.query(`DELETE FROM "AuditLog"`);
    await client.query(`DELETE FROM "ChatMessage"`);
    await client.query(`DELETE FROM "ChatConversation"`);
    await client.query(`DELETE FROM "GuestSession"`);
    await client.query(`DELETE FROM "ServiceRequest"`);
    await client.query(`DELETE FROM "Stay"`);
    await client.query(`DELETE FROM "Booking"`);
    await client.query(`DELETE FROM "Guest"`);
    await client.query(`DELETE FROM "Room"`);
    await client.query(`DELETE FROM "UserSession"`);
    await client.query(`DELETE FROM "StaffProfile"`);
    await client.query(`DELETE FROM "User"`);
    await client.query(`DELETE FROM "ResortSettings"`);

    console.log("Inserting Resort Settings...");
    await client.query(`
      INSERT INTO "ResortSettings" ("id", "key", "value", "description", "updatedAt") VALUES
      ('stg_1', 'resort_name', 'Grand Paradise Resort', 'Resort display name', NOW()),
      ('stg_2', 'resort_address', '123 Paradise Beach, Tropical Island', 'Resort address', NOW()),
      ('stg_3', 'resort_phone', '+1-800-PARADISE', 'Main phone number', NOW()),
      ('stg_4', 'resort_email', 'concierge@paradiseresort.com', 'Main email', NOW()),
      ('stg_5', 'wifi_ssid', 'Paradise_Guest_Ultra', 'Guest Wi-Fi network SSID', NOW()),
      ('stg_6', 'wifi_password', 'paradise2024!', 'Guest Wi-Fi password', NOW())
    `);

    console.log("Inserting Users & Staff...");
    const passHash = await bcrypt.hash('demo123', 10);
    
    // Users
    await client.query(`
      INSERT INTO "User" ("id", "email", "passwordHash", "role", "createdAt", "updatedAt") VALUES
      ('usr_superadmin', 'admin@resort.demo', '${passHash}', 'SUPER_ADMIN', NOW(), NOW()),
      ('usr_frontdesk', 'frontdesk@resort.demo', '${passHash}', 'FRONT_DESK', NOW(), NOW()),
      ('usr_housekeeping', 'housekeeping@resort.demo', '${passHash}', 'HOUSEKEEPING', NOW(), NOW()),
      ('usr_maintenance', 'maintenance@resort.demo', '${passHash}', 'MAINTENANCE', NOW(), NOW()),
      ('usr_restaurant', 'restaurant@resort.demo', '${passHash}', 'RESTAURANT', NOW(), NOW())
    `);

    // Staff Profiles
    await client.query(`
      INSERT INTO "StaffProfile" ("id", "userId", "name", "department", "phone", "createdAt", "updatedAt") VALUES
      ('stf_admin', 'usr_superadmin', 'Alex Vance', 'Management', '+1555100001', NOW(), NOW()),
      ('stf_frontdesk', 'usr_frontdesk', 'Sarah Jenkins', 'Front Desk', '+1555100002', NOW(), NOW()),
      ('stf_housekeeping', 'usr_housekeeping', 'James Chen', 'Housekeeping', '+1555100003', NOW(), NOW()),
      ('stf_maintenance', 'usr_maintenance', 'Marcus Rivera', 'Maintenance', '+1555100004', NOW(), NOW()),
      ('stf_restaurant', 'usr_restaurant', 'Elena Rostova', 'Food & Beverage', '+1555100005', NOW(), NOW())
    `);

    console.log("Inserting Rooms...");
    await client.query(`
      INSERT INTO "Room" ("id", "number", "floor", "type", "capacity", "amenities", "basePrice", "currency", "qrIdentifier", "qrCodeUrl", "status", "description", "createdAt", "updatedAt") VALUES
      ('room_101', '101', 1, 'STANDARD', 2, ARRAY['wifi','tv','ac','minibar','safe'], 299.00, 'USD', 'qr_sec_r101_e94a821f', '/r/qr_sec_r101_e94a821f', 'OCCUPIED', 'Cozy ground-floor room with garden view', NOW(), NOW()),
      ('room_102', '102', 1, 'STANDARD', 2, ARRAY['wifi','tv','ac','minibar','safe'], 299.00, 'USD', 'qr_sec_r102_4b81c03e', '/r/qr_sec_r102_4b81c03e', 'OCCUPIED', 'Standard King with easy beach access', NOW(), NOW()),
      ('room_201', '201', 2, 'DELUXE', 2, ARRAY['wifi','tv','ac','minibar','safe','balcony','ocean_view'], 449.00, 'USD', 'qr_sec_r201_38f20b8e', '/r/qr_sec_r201_38f20b8e', 'OCCUPIED', 'Deluxe Ocean View with private balcony', NOW(), NOW()),
      ('room_301', '301', 3, 'SUITE', 4, ARRAY['wifi','tv','ac','minibar','safe','balcony','bathtub','ocean_view'], 799.00, 'USD', 'qr_sec_r301_9fa2e411', '/r/qr_sec_r301_9fa2e411', 'OCCUPIED', 'Executive Panoramic Suite', NOW(), NOW())
    `);

    console.log("Inserting Guests...");
    await client.query(`
      INSERT INTO "Guest" ("id", "email", "phone", "firstName", "lastName", "nationality", "createdAt", "updatedAt") VALUES
      ('gst_101', 'john.doe@email.com', '+1555200001', 'John', 'Doe', 'USA', NOW(), NOW()),
      ('gst_102', 'jane.smith@email.com', '+1555200002', 'Jane', 'Smith', 'UK', NOW(), NOW()),
      ('gst_201', 'marie.dubois@email.com', '+1555200003', 'Marie', 'Dubois', 'France', NOW(), NOW()),
      ('gst_301', 'carlos.rodriguez@email.com', '+1555200004', 'Carlos', 'Rodriguez', 'Spain', NOW(), NOW())
    `);

    console.log("Inserting Bookings & Stays...");
    await client.query(`
      INSERT INTO "Booking" ("id", "guestId", "roomId", "checkIn", "checkOut", "status", "totalAmount", "currency", "createdAt", "updatedAt") VALUES
      ('bkg_101', 'gst_101', 'room_101', NOW() - INTERVAL '1 day', NOW() + INTERVAL '5 days', 'CHECKED_IN', 1495.00, 'USD', NOW(), NOW()),
      ('bkg_102', 'gst_102', 'room_102', NOW() - INTERVAL '1 day', NOW() + INTERVAL '3 days', 'CHECKED_IN', 897.00, 'USD', NOW(), NOW()),
      ('bkg_201', 'gst_201', 'room_201', NOW() - INTERVAL '2 days', NOW() + INTERVAL '4 days', 'CHECKED_IN', 2694.00, 'USD', NOW(), NOW()),
      ('bkg_301', 'gst_301', 'room_301', NOW() - INTERVAL '1 day', NOW() + INTERVAL '6 days', 'CHECKED_IN', 5593.00, 'USD', NOW(), NOW())
    `);

    await client.query(`
      INSERT INTO "Stay" ("id", "bookingId", "roomId", "guestId", "checkInAt", "checkOutAt", "status", "adults", "children", "createdAt", "updatedAt") VALUES
      ('sty_101', 'bkg_101', 'room_101', 'gst_101', NOW() - INTERVAL '1 day', NOW() + INTERVAL '5 days', 'ACTIVE', 2, 0, NOW(), NOW()),
      ('sty_102', 'bkg_102', 'room_102', 'gst_102', NOW() - INTERVAL '1 day', NOW() + INTERVAL '3 days', 'ACTIVE', 2, 1, NOW(), NOW()),
      ('sty_201', 'bkg_201', 'room_201', 'gst_201', NOW() - INTERVAL '2 days', NOW() + INTERVAL '4 days', 'ACTIVE', 2, 0, NOW(), NOW()),
      ('sty_301', 'bkg_301', 'room_301', 'gst_301', NOW() - INTERVAL '1 day', NOW() + INTERVAL '6 days', 'ACTIVE', 4, 2, NOW(), NOW())
    `);

    console.log("✅ Seed completed successfully on Cloud PostgreSQL (Neon DB)!");
  } catch (err) {
    console.error("❌ Seed Error:", err);
  } finally {
    client.release();
    pool.end();
  }
}

seed();
