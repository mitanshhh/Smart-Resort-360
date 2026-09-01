const { Pool } = require('@neondatabase/serverless');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: '.env' });

const dbUrl = process.env.DATABASE_URL;
console.log("Connecting to Cloud PostgreSQL:", dbUrl ? dbUrl.split('@')[1] : 'NO URL');

const pool = new Pool({ connectionString: dbUrl });

async function seed() {
  const client = await pool.connect();
  try {
    console.log("🌱 Database connected! Creating & verifying tables...");

    await client.query(`
      CREATE TABLE IF NOT EXISTS "InventoryItem" (
        "id" TEXT PRIMARY KEY,
        "name" TEXT NOT NULL,
        "category" TEXT NOT NULL,
        "currentStock" NUMERIC(10, 2) NOT NULL,
        "unit" TEXT NOT NULL,
        "unitCostINR" NUMERIC(10, 2) NOT NULL,
        "batchNumber" TEXT NOT NULL,
        "batchExpiryDate" TIMESTAMP(3) NOT NULL,
        "dailyUsagePerGuest" NUMERIC(10, 4) NOT NULL,
        "supplierLeadTimeDays" INTEGER NOT NULL,
        "minSafetyStock" NUMERIC(10, 2) NOT NULL,
        "menuDishNames" TEXT[] NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS "StaffShiftSchedule" (
        "id" TEXT PRIMARY KEY,
        "staffId" TEXT,
        "staffName" TEXT NOT NULL,
        "department" TEXT NOT NULL,
        "date" TIMESTAMP(3) NOT NULL,
        "shiftType" TEXT NOT NULL,
        "shiftHours" INTEGER NOT NULL DEFAULT 8,
        "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS "RevenueRateSnapshot" (
        "id" TEXT PRIMARY KEY,
        "date" TIMESTAMP(3) NOT NULL,
        "roomType" TEXT NOT NULL,
        "basePrice" NUMERIC(10, 2) NOT NULL,
        "recommendedPrice" NUMERIC(10, 2) NOT NULL,
        "demandScore" NUMERIC(5, 2) NOT NULL,
        "projectedOccupancy" INTEGER NOT NULL,
        "applied" BOOLEAN NOT NULL DEFAULT FALSE,
        "appliedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS "ModelTrainingLog" (
        "id" TEXT PRIMARY KEY,
        "modelName" TEXT NOT NULL,
        "version" TEXT NOT NULL,
        "trainedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "sampleSize" INTEGER NOT NULL,
        "accuracyScore" NUMERIC(5, 2) NOT NULL,
        "weightsJson" JSONB NOT NULL,
        "trigger" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log("Cleaning up old demo data...");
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
    await client.query(`DELETE FROM "InventoryItem"`);
    await client.query(`DELETE FROM "StaffShiftSchedule"`);
    await client.query(`DELETE FROM "RevenueRateSnapshot"`);
    await client.query(`DELETE FROM "ModelTrainingLog"`);

    console.log("Inserting Resort Settings (Currency: INR)...");
    await client.query(`
      INSERT INTO "ResortSettings" ("id", "key", "value", "description", "updatedAt") VALUES
      ('stg_1', 'resort_name', 'Grand Paradise Luxury Resort', 'Resort display name', NOW()),
      ('stg_2', 'resort_address', '123 Paradise Beach, Coastal Bay, Goa', 'Resort address', NOW()),
      ('stg_3', 'resort_phone', '+91-800-PARADISE', 'Main phone number', NOW()),
      ('stg_4', 'resort_email', 'concierge@paradiseresort.com', 'Main email', NOW()),
      ('stg_5', 'wifi_ssid', 'Paradise_Guest_Ultra', 'Guest Wi-Fi network SSID', NOW()),
      ('stg_6', 'wifi_password', 'paradise2024!', 'Guest Wi-Fi password', NOW()),
      ('stg_7', 'currency', 'INR', 'Default currency', NOW()),
      ('stg_8', 'timezone', 'Asia/Kolkata', 'Resort timezone', NOW())
    `);

    console.log("Inserting Users & Staff...");
    const passHash = await bcrypt.hash('demo123', 10);
    await client.query(`
      INSERT INTO "User" ("id", "email", "passwordHash", "role", "createdAt", "updatedAt") VALUES
      ('usr_superadmin', 'admin@resort.demo', '${passHash}', 'SUPER_ADMIN', NOW(), NOW()),
      ('usr_frontdesk', 'frontdesk@resort.demo', '${passHash}', 'FRONT_DESK', NOW(), NOW()),
      ('usr_housekeeping', 'housekeeping@resort.demo', '${passHash}', 'HOUSEKEEPING', NOW(), NOW()),
      ('usr_maintenance', 'maintenance@resort.demo', '${passHash}', 'MAINTENANCE', NOW(), NOW()),
      ('usr_restaurant', 'restaurant@resort.demo', '${passHash}', 'RESTAURANT', NOW(), NOW())
    `);

    await client.query(`
      INSERT INTO "StaffProfile" ("id", "userId", "name", "department", "phone", "createdAt", "updatedAt") VALUES
      ('stf_admin', 'usr_superadmin', 'Alex Vance', 'Management', '+919876540001', NOW(), NOW()),
      ('stf_frontdesk', 'usr_frontdesk', 'Sarah Jenkins', 'Front Desk', '+919876540002', NOW(), NOW()),
      ('stf_housekeeping', 'usr_housekeeping', 'James Chen', 'Housekeeping', '+919876540003', NOW(), NOW()),
      ('stf_maintenance', 'usr_maintenance', 'Marcus Rivera', 'Maintenance', '+919876540004', NOW(), NOW()),
      ('stf_restaurant', 'usr_restaurant', 'Elena Rostova', 'Food & Beverage', '+919876540005', NOW(), NOW())
    `);

    console.log("Inserting Luxury Rooms (High-grade Resort Rates in INR)...");
    await client.query(`
      INSERT INTO "Room" ("id", "number", "floor", "type", "capacity", "amenities", "basePrice", "currency", "qrIdentifier", "qrCodeUrl", "status", "description", "createdAt", "updatedAt") VALUES
      ('room_101', '101', 1, 'STANDARD', 2, ARRAY['wifi','tv','ac','minibar','safe'], 8500.00, 'INR', 'qr_sec_r101_e94a821f', '/r/qr_sec_r101_e94a821f', 'OCCUPIED', 'Luxury Garden View King Room', NOW(), NOW()),
      ('room_102', '102', 1, 'STANDARD', 2, ARRAY['wifi','tv','ac','minibar','safe'], 8500.00, 'INR', 'qr_sec_r102_4b81c03e', '/r/qr_sec_r102_4b81c03e', 'OCCUPIED', 'Standard King with private garden veranda', NOW(), NOW()),
      ('room_201', '201', 2, 'DELUXE', 2, ARRAY['wifi','tv','ac','minibar','safe','balcony','ocean_view'], 14500.00, 'INR', 'qr_sec_r201_38f20b8e', '/r/qr_sec_r201_38f20b8e', 'OCCUPIED', 'Deluxe Ocean View Suite with balcony', NOW(), NOW()),
      ('room_301', '301', 3, 'SUITE', 4, ARRAY['wifi','tv','ac','minibar','safe','balcony','bathtub','ocean_view'], 25000.00, 'INR', 'qr_sec_r301_9fa2e411', '/r/qr_sec_r301_9fa2e411', 'OCCUPIED', 'Executive Panoramic Sea Suite', NOW(), NOW()),
      ('room_401', '401', 4, 'PRESIDENTIAL', 6, ARRAY['wifi','tv','ac','minibar','safe','balcony','bathtub','ocean_view','private_pool','butler_service'], 48000.00, 'INR', 'qr_sec_r401_7c2b910d', '/r/qr_sec_r401_7c2b910d', 'AVAILABLE', 'Grand Presidential Ocean Penthouse', NOW(), NOW()),
      ('room_402', '402', 4, 'VILLA', 8, ARRAY['wifi','tv','ac','minibar','safe','balcony','bathtub','ocean_view','private_pool','garden','butler_service'], 75000.00, 'INR', 'qr_sec_r402_6b17c83f', '/r/qr_sec_r402_6b17c83f', 'AVAILABLE', 'Private Lagoon Beachfront Villa', NOW(), NOW())
    `);

    console.log("Inserting Guests...");
    await client.query(`
      INSERT INTO "Guest" ("id", "email", "phone", "firstName", "lastName", "nationality", "createdAt", "updatedAt") VALUES
      ('gst_101', 'john.doe@email.com', '+919876543210', 'John', 'Doe', 'India', NOW(), NOW()),
      ('gst_102', 'jane.smith@email.com', '+919876543211', 'Jane', 'Smith', 'UK', NOW(), NOW()),
      ('gst_201', 'marie.dubois@email.com', '+919876543212', 'Marie', 'Dubois', 'France', NOW(), NOW()),
      ('gst_301', 'carlos.rodriguez@email.com', '+919876543213', 'Carlos', 'Rodriguez', 'Spain', NOW(), NOW())
    `);

    console.log("Inserting Bookings & Stays...");
    await client.query(`
      INSERT INTO "Booking" ("id", "guestId", "roomId", "checkIn", "checkOut", "status", "totalAmount", "currency", "createdAt", "updatedAt") VALUES
      ('bkg_101', 'gst_101', 'room_101', NOW() - INTERVAL '1 day', NOW() + INTERVAL '5 days', 'CHECKED_IN', 42500.00, 'INR', NOW(), NOW()),
      ('bkg_102', 'gst_102', 'room_102', NOW() - INTERVAL '1 day', NOW() + INTERVAL '3 days', 'CHECKED_IN', 25500.00, 'INR', NOW(), NOW()),
      ('bkg_201', 'gst_201', 'room_201', NOW() - INTERVAL '2 days', NOW() + INTERVAL '4 days', 'CHECKED_IN', 87000.00, 'INR', NOW(), NOW()),
      ('bkg_301', 'gst_301', 'room_301', NOW() - INTERVAL '1 day', NOW() + INTERVAL '6 days', 'CHECKED_IN', 175000.00, 'INR', NOW(), NOW())
    `);

    await client.query(`
      INSERT INTO "Stay" ("id", "bookingId", "roomId", "guestId", "checkInAt", "checkOutAt", "status", "adults", "children", "createdAt", "updatedAt") VALUES
      ('sty_101', 'bkg_101', 'room_101', 'gst_101', NOW() - INTERVAL '1 day', NOW() + INTERVAL '5 days', 'ACTIVE', 2, 0, NOW(), NOW()),
      ('sty_102', 'bkg_102', 'room_102', 'gst_102', NOW() - INTERVAL '1 day', NOW() + INTERVAL '3 days', 'ACTIVE', 2, 1, NOW(), NOW()),
      ('sty_201', 'bkg_201', 'room_201', 'gst_201', NOW() - INTERVAL '2 days', NOW() + INTERVAL '4 days', 'ACTIVE', 2, 0, NOW(), NOW()),
      ('sty_301', 'bkg_301', 'room_301', 'gst_301', NOW() - INTERVAL '1 day', NOW() + INTERVAL '6 days', 'ACTIVE', 4, 2, NOW(), NOW())
    `);

    console.log("Inserting Menu-Linked F&B Raw Inventory Items...");
    await client.query(`
      INSERT INTO "InventoryItem" ("id", "name", "category", "currentStock", "unit", "unitCostINR", "batchNumber", "batchExpiryDate", "dailyUsagePerGuest", "supplierLeadTimeDays", "minSafetyStock", "menuDishNames", "createdAt", "updatedAt") VALUES
      ('fnb_01', 'Fresh Malai Paneer', 'DAIRY', 35.00, 'kg', 320.00, 'BCH-PNR-101', NOW() + INTERVAL '4 days', 0.2000, 2, 15.00, ARRAY['Malai Paneer Tikka', 'Paneer Butter Masala'], NOW(), NOW()),
      ('fnb_02', 'Coastal Tiger Prawns', 'PROTEINS', 18.00, 'kg', 950.00, 'BCH-PRW-204', NOW() + INTERVAL '3 days', 0.1500, 1, 10.00, ARRAY['Tandoori Prawns', 'Seafood Pulao'], NOW(), NOW()),
      ('fnb_03', 'Fresh Kingfish & Pomfret', 'PROTEINS', 22.00, 'kg', 780.00, 'BCH-FSH-305', NOW() + INTERVAL '3 days', 0.1800, 1, 12.00, ARRAY['Rava Fried Fish', 'Coastal Fish Curry'], NOW(), NOW()),
      ('fnb_04', 'Tender Chicken & Pure Ghee', 'PROTEINS', 45.00, 'kg', 340.00, 'BCH-CHK-402', NOW() + INTERVAL '8 days', 0.3500, 2, 20.00, ARRAY['Chicken Ghee Roast', 'Butter Chicken'], NOW(), NOW()),
      ('fnb_05', 'Fior di Latte Mozzarella', 'DAIRY', 20.00, 'kg', 550.00, 'BCH-MOZ-511', NOW() + INTERVAL '12 days', 0.1200, 3, 10.00, ARRAY['Margherita Pizza', 'Pepperoni Pizza'], NOW(), NOW()),
      ('fnb_06', 'Durum Wheat Penne & Fettuccine', 'STAPLES', 60.00, 'kg', 180.00, 'BCH-PST-601', NOW() + INTERVAL '90 days', 0.1500, 5, 30.00, ARRAY['Penne Arrabbiata', 'Fettuccine Alfredo'], NOW(), NOW()),
      ('fnb_07', 'Italian Mascarpone & Coffee Beans', 'DAIRY', 15.00, 'kg', 1250.00, 'BCH-TMS-709', NOW() + INTERVAL '14 days', 0.0600, 4, 8.00, ARRAY['Classic Tiramisu'], NOW(), NOW()),
      ('fnb_08', 'Fresh Tender Coconut & Kokum', 'PRODUCE', 40.00, 'kg', 90.00, 'BCH-COC-802', NOW() + INTERVAL '5 days', 0.2500, 2, 20.00, ARRAY['Tender Coconut Payasam', 'Kokum Sherbet', 'Coastal Fish Curry'], NOW(), NOW()),
      ('fnb_09', 'Single Malt Scotch & Tequila', 'BEVERAGES', 28.00, 'bottles', 3200.00, 'BCH-BAR-901', NOW() + INTERVAL '365 days', 0.0800, 7, 15.00, ARRAY['Premium Scotch (30ml)', 'Beachside Margarita', 'Classic Mojito'], NOW(), NOW())
    `);

    console.log("Inserting Initial Model Training Log...");
    await client.query(`
      INSERT INTO "ModelTrainingLog" ("id", "modelName", "version", "trainedAt", "sampleSize", "accuracyScore", "weightsJson", "trigger", "createdAt") VALUES
      ('tr_log_01', 'DynamicPricingElasticityEngine', 'v2.5-SGD', NOW(), 148, 94.80, '{"occupancy": 0.35, "velocity": 0.25, "leadTime": 0.15, "weekend": 0.15, "seasonality": 0.10}'::jsonb, 'AUTO_WEEKLY', NOW())
    `);

    console.log("✅ Neon DB Cloud Schema & Data completely initialized with luxury rates & menu-linked inventory!");
  } catch (err) {
    console.error("❌ Seed Error:", err);
  } finally {
    client.release();
    pool.end();
  }
}

seed();
