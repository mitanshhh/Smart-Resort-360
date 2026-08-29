import { PrismaClient, RoleName, RoomType, RoomStatus, BookingStatus, StayStatus, ServiceRequestType, Priority, ServiceRequestStatus } from "@prisma/client";
import { hash } from "bcryptjs";
import { randomUUID } from "crypto";

import { Pool, neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
// @ts-ignore
import ws from "ws";

neonConfig.webSocketConstructor = ws;

const dbUrl = process.env.DATABASE_URL || '';
const pool = new Pool({ connectionString: dbUrl });
const adapter = new PrismaNeon(pool as any);
const prisma = new PrismaClient({ adapter: adapter as any });

async function main() {
  console.log("🌱 Starting database seed...");

  // CLEANUP
  await prisma.auditLog.deleteMany();
  await prisma.chatMessage.deleteMany();
  await prisma.chatConversation.deleteMany();
  await prisma.guestSession.deleteMany();
  await prisma.serviceRequest.deleteMany();
  await prisma.stay.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.guest.deleteMany();
  await prisma.room.deleteMany();
  await prisma.userSession.deleteMany();
  await prisma.staffProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.resortSettings.deleteMany();

  // SETTINGS
  const settings = [
    { key: "resort_name", value: "Grand Paradise Resort", description: "Resort display name" },
    { key: "resort_address", value: "123 Paradise Beach, Tropical Island", description: "Resort address" },
    { key: "resort_phone", value: "+1-800-PARADISE", description: "Main phone number" },
    { key: "resort_email", value: "concierge@paradiseresort.com", description: "Main email" },
    { key: "wifi_ssid", value: "Paradise_Guest", description: "Guest WiFi SSID" },
    { key: "wifi_password", value: "paradise2024", description: "Guest WiFi password" },
    { key: "check_in_time", value: "15:00", description: "Standard check-in time" },
    { key: "check_out_time", value: "11:00", description: "Standard check-out time" },
    { key: "currency", value: "INR", description: "Default currency" },
    { key: "timezone", value: "America/New_York", description: "Resort timezone" },
  ];

  for (const s of settings) {
    await prisma.resortSettings.upsert({
      where: { key: s.key },
      update: { value: s.value, description: s.description },
      create: s,
    });
  }

  // STAFF USERS
  const passwordHash = await hash("demo123", 12);
  const users = [
    { email: "admin@resort.demo", role: RoleName.SUPER_ADMIN, name: "Super Admin", department: "Management" },
    { email: "frontdesk@resort.demo", role: RoleName.FRONT_DESK, name: "Maria Rodriguez", department: "Front Desk", phone: "+1555100001" },
    { email: "housekeeping@resort.demo", role: RoleName.HOUSEKEEPING, name: "James Chen", department: "Housekeeping", phone: "+1555100002" },
    { email: "maintenance@resort.demo", role: RoleName.MAINTENANCE, name: "Robert Kim", department: "Maintenance", phone: "+1555100003" },
    { email: "restaurant@resort.demo", role: RoleName.RESTAURANT, name: "Sofia Garcia", department: "Restaurant", phone: "+1555100004" },
    { email: "spa@resort.demo", role: RoleName.SPA, name: "Aisha Patel", department: "Spa", phone: "+1555100005" },
    { email: "manager@resort.demo", role: RoleName.ADMIN, name: "David Thompson", department: "Management", phone: "+1555100006" },
  ];

  for (const u of users) {
    await prisma.user.create({
      data: {
        email: u.email,
        passwordHash,
        role: u.role,
        staffProfile: {
          create: {
            name: u.name,
            department: u.department,
            phone: u.phone,
          },
        },
      },
    });
  }

  // ROOMS
  const roomsData = [
    { number: "101", floor: 1, type: RoomType.STANDARD, capacity: 2, basePrice: 299, amenities: ["wifi", "tv", "ac", "minibar", "safe"] },
    { number: "102", floor: 1, type: RoomType.STANDARD, capacity: 2, basePrice: 299, amenities: ["wifi", "tv", "ac", "minibar", "safe"] },
    { number: "103", floor: 1, type: RoomType.STANDARD, capacity: 2, basePrice: 299, amenities: ["wifi", "tv", "ac", "minibar", "safe"] },
    { number: "104", floor: 1, type: RoomType.STANDARD, capacity: 2, basePrice: 299, amenities: ["wifi", "tv", "ac", "minibar", "safe"] },
    { number: "105", floor: 1, type: RoomType.STANDARD, capacity: 2, basePrice: 299, amenities: ["wifi", "tv", "ac", "minibar", "safe"] },
    { number: "201", floor: 2, type: RoomType.DELUXE, capacity: 2, basePrice: 449, amenities: ["wifi", "tv", "ac", "minibar", "safe", "balcony", "bathtub", "ocean_view"] },
    { number: "202", floor: 2, type: RoomType.DELUXE, capacity: 2, basePrice: 449, amenities: ["wifi", "tv", "ac", "minibar", "safe", "balcony", "bathtub", "ocean_view"] },
    { number: "203", floor: 2, type: RoomType.DELUXE, capacity: 3, basePrice: 499, amenities: ["wifi", "tv", "ac", "minibar", "safe", "balcony", "bathtub", "ocean_view", "sofa_bed"] },
    { number: "204", floor: 2, type: RoomType.DELUXE, capacity: 3, basePrice: 499, amenities: ["wifi", "tv", "ac", "minibar", "safe", "balcony", "bathtub", "ocean_view", "sofa_bed"] },
    { number: "205", floor: 2, type: RoomType.DELUXE, capacity: 2, basePrice: 449, amenities: ["wifi", "tv", "ac", "minibar", "safe", "balcony", "bathtub", "ocean_view"] },
    { number: "301", floor: 3, type: RoomType.SUITE, capacity: 4, basePrice: 799, amenities: ["wifi", "tv", "ac", "minibar", "safe", "balcony", "bathtub", "ocean_view", "living_room", "kitchenette", "dining_area"] },
    { number: "302", floor: 3, type: RoomType.SUITE, capacity: 4, basePrice: 799, amenities: ["wifi", "tv", "ac", "minibar", "safe", "balcony", "bathtub", "ocean_view", "living_room", "kitchenette", "dining_area"] },
    { number: "401", floor: 4, type: RoomType.PRESIDENTIAL, capacity: 6, basePrice: 1499, amenities: ["wifi", "tv", "ac", "minibar", "safe", "balcony", "bathtub", "ocean_view", "living_room", "kitchenette", "dining_area", "private_pool", "butler_service"] },
    { number: "402", floor: 4, type: RoomType.VILLA, capacity: 8, basePrice: 1999, amenities: ["wifi", "tv", "ac", "minibar", "safe", "balcony", "bathtub", "ocean_view", "living_room", "kitchen", "dining_area", "private_pool", "garden", "butler_service", "private_beach_access"] },
  ];

  for (const r of roomsData) {
    await prisma.room.create({
      data: {
        ...r,
        qrIdentifier: randomUUID(),
        qrCodeUrl: `http://localhost:3000/r/${r.number}`,
        status: RoomStatus.AVAILABLE,
      },
    });
  }

  // GUESTS
  const guestsData = [
    { email: "john.doe@email.com", phone: "+1555200001", firstName: "John", lastName: "Doe", nationality: "USA", idDocument: "US123456789" },
    { email: "jane.smith@email.com", phone: "+1555200002", firstName: "Jane", lastName: "Smith", nationality: "UK", idDocument: "UK987654321" },
    { email: "marie.dubois@email.com", phone: "+1555200003", firstName: "Marie", lastName: "Dubois", nationality: "France", idDocument: "FR456789123" },
    { email: "carlos.rodriguez@email.com", phone: "+1555200004", firstName: "Carlos", lastName: "Rodriguez", nationality: "Spain", idDocument: "ES789123456" },
  ];

  const guests = [];
  for (const g of guestsData) {
    const guest = await prisma.guest.create({ data: g });
    guests.push(guest);
  }

  // ACTIVE STAYS
  const now = new Date();
  const rooms = await prisma.room.findMany();
  const availableRooms = rooms.filter(r => r.status === RoomStatus.AVAILABLE);

  const activeStaysData = [
    { guestIdx: 0, roomIdx: 0, checkInDaysAgo: 2, stayDays: 5 },
    { guestIdx: 1, roomIdx: 5, checkInDaysAgo: 1, stayDays: 7 },
  ];

  for (const s of activeStaysData) {
    const guest = guests[s.guestIdx];
    const room = availableRooms[s.roomIdx];
    const checkIn = new Date(now);
    checkIn.setDate(checkIn.getDate() - s.checkInDaysAgo);
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + s.stayDays);

    const booking = await prisma.booking.create({
      data: {
        guestId: guest.id,
        roomId: room.id,
        checkIn,
        checkOut,
        status: BookingStatus.CHECKED_IN,
        totalAmount: Number(room.basePrice) * s.stayDays,
      },
    });

    const stay = await prisma.stay.create({
      data: {
        bookingId: booking.id,
        roomId: room.id,
        guestId: guest.id,
        checkInAt: checkIn,
        checkOutAt: checkOut,
        status: StayStatus.ACTIVE,
        adults: 2,
      },
    });

    const token = randomUUID();
    const tokenHash = require("crypto").createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.guestSession.create({
      data: {
        stayId: stay.id,
        tokenHash,
        status: "ACTIVE",
        expiresAt,
        lastActiveAt: new Date(),
      },
    });

    await prisma.room.update({
      where: { id: room.id },
      data: { status: RoomStatus.OCCUPIED },
    });
  }

  console.log("✅ Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
