import { Pool, neonConfig } from '@neondatabase/serverless';
// @ts-ignore
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

let neonPoolInstance: Pool | null = null;

export function getNeonPool(): Pool | null {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl || process.env.SKIP_NEON === 'true') {
    return null;
  }
  if (!neonPoolInstance) {
    neonPoolInstance = new Pool({ connectionString: dbUrl });
  }
  return neonPoolInstance;
}

/**
 * Execute raw SQL query against Neon Cloud PostgreSQL safely.
 */
export async function queryNeon<T = any>(text: string, params: any[] = []): Promise<T[]> {
  const pool = getNeonPool();
  if (!pool) return [];
  try {
    const res = await pool.query(text, params);
    return res.rows as T[];
  } catch (error: any) {
    console.warn('[Neon DB Query Warning]:', error?.message || error);
    return [];
  }
}

/**
 * Ensures newly required tables exist in Neon PostgreSQL.
 */
export async function ensureNeonTables(): Promise<void> {
  const pool = getNeonPool();
  if (!pool) return;

  try {
    await pool.query(`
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
    console.log('✓ Neon DB tables verified/created successfully.');
  } catch (err: any) {
    console.warn('[Neon Table Setup Notice]:', err?.message || err);
  }
}

/**
 * Persists guest stay and booking directly into Neon Cloud PostgreSQL
 * so guest data is never lost across server restarts or memory refreshes.
 */
export async function syncStayToNeon(stay: {
  id: string;
  bookingId: string;
  roomId: string;
  guestId: string;
  checkInAt: string;
  checkOutAt: string;
  status: string;
  adults: number;
  children?: number;
}, booking?: {
  id: string;
  guestId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  status: string;
  totalAmount: number;
  currency: string;
}): Promise<void> {
  const pool = getNeonPool();
  if (!pool) return;

  try {
    if (booking) {
      await pool.query(`
        INSERT INTO "Booking" ("id", "guestId", "roomId", "checkIn", "checkOut", "status", "totalAmount", "currency", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
        ON CONFLICT ("id") DO UPDATE SET
          "status" = EXCLUDED."status",
          "totalAmount" = EXCLUDED."totalAmount",
          "checkOut" = EXCLUDED."checkOut",
          "updatedAt" = NOW()
      `, [booking.id, booking.guestId, booking.roomId, booking.checkIn, booking.checkOut, booking.status, booking.totalAmount, booking.currency || 'INR']);
    }

    await pool.query(`
      INSERT INTO "Stay" ("id", "bookingId", "roomId", "guestId", "checkInAt", "checkOutAt", "status", "adults", "children", "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
      ON CONFLICT ("id") DO UPDATE SET
        "status" = EXCLUDED."status",
        "checkOutAt" = EXCLUDED."checkOutAt",
        "updatedAt" = NOW()
    `, [stay.id, stay.bookingId, stay.roomId, stay.guestId, stay.checkInAt, stay.checkOutAt, stay.status, stay.adults, stay.children || 0]);

    console.log(`✓ Synchronized Stay ${stay.id} directly into Neon Cloud DB.`);
  } catch (err: any) {
    console.warn(`[Neon Sync Warning for Stay ${stay.id}]:`, err?.message || err);
  }
}
