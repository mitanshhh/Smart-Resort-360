import { 
  RoomStatus, 
  RoomType, 
  BookingStatus, 
  StayStatus, 
  SessionStatus, 
  ServiceRequestType, 
  Priority, 
  ServiceRequestStatus 
} from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface MemoryStoreData {
  settings: Record<string, string>;
  rooms: Array<{
    id: string;
    number: string;
    floor: number;
    type: RoomType;
    capacity: number;
    amenities: string[];
    basePrice: number;
    currency: string;
    qrIdentifier: string;
    qrCodeUrl: string;
    status: RoomStatus;
    description: string;
  }>;
  guests: Array<{
    id: string;
    email: string;
    phone: string;
    firstName: string;
    lastName: string;
    nationality: string;
  }>;
  bookings: Array<{
    id: string;
    guestId: string;
    roomId: string;
    checkIn: string;
    checkOut: string;
    status: BookingStatus;
    totalAmount: number;
    currency: string;
  }>;
  stays: Array<{
    id: string;
    bookingId: string;
    roomId: string;
    guestId: string;
    checkInAt: string;
    checkOutAt: string;
    status: StayStatus;
    adults: number;
    children: number;
    specialRequests?: string;
  }>;
  sessions: Array<{
    id: string;
    stayId: string;
    tokenHash: string;
    deviceId?: string;
    deviceInfo?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
    status: SessionStatus;
    expiresAt: string;
    revokedAt?: string;
    revokedReason?: string;
    lastActiveAt: string;
    createdAt: string;
  }>;
  requests: Array<{
    id: string;
    stayId: string;
    roomId: string;
    guestId: string;
    type: ServiceRequestType;
    description: string;
    priority: Priority;
    status: ServiceRequestStatus;
    assignedStaffId?: string | null;
    idempotencyKey?: string | null;
    source?: string;
    createdAt: string;
    acceptedAt?: string | null;
    startedAt?: string | null;
    completedAt?: string | null;
    cancelledAt?: string | null;
    cancelledReason?: string | null;
  }>;
  conversations: Array<{
    id: string;
    sessionId: string;
    stayId: string;
    title?: string;
    createdAt: string;
    updatedAt: string;
  }>;
  messages: Array<{
    id: string;
    conversationId: string;
    role: 'USER' | 'ASSISTANT' | 'TOOL' | 'SYSTEM';
    content: string;
    toolCalls?: Array<{ id: string; name: string; arguments: Record<string, unknown> }>;
    toolResults?: unknown;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    actorId?: string;
    actorType: string;
    action: string;
    resource: string;
    resourceId?: string;
    timestamp: string;
    result: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
  }>;
  inventoryItems: Array<{
    id: string;
    name: string;
    category: 'BEVERAGES' | 'DAIRY' | 'PROTEINS' | 'STAPLES' | 'PRODUCE';
    currentStock: number;
    unit: 'L' | 'kg' | 'bottles' | 'packs' | 'crates';
    unitCostINR: number;
    batchNumber: string;
    batchExpiryDate: string;
    dailyUsagePerGuest: number;
    supplierLeadTimeDays: number;
    minSafetyStock: number;
    menuDishNames: string[];
    createdAt: string;
    updatedAt: string;
  }>;
  staffMembers: Array<{
    id: string;
    name: string;
    email: string;
    phone?: string;
    department: 'HOUSEKEEPING' | 'FRONT_DESK' | 'MAINTENANCE' | 'RESTAURANT' | 'RECEPTION' | 'SPA' | 'MANAGEMENT';
    role: string;
    avatarUrl?: string;
    createdAt: string;
  }>;
  staffShifts: Array<{
    id: string;
    staffId?: string;
    staffName: string;
    department: string;
    date: string;
    shiftType: 'MORNING' | 'AFTERNOON' | 'NIGHT';
    shiftHours: number;
    status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  }>;
  purchaseOrders: Array<{
    id: string;
    itemId?: string;
    itemName: string;
    category: string;
    requestedBy: string;
    vendorName: string;
    quantity: number;
    unit: string;
    estimatedCostINR: number;
    status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'RECEIVED';
    createdAt: string;
    approvedAt?: string;
    items?: Array<{ itemId: string; itemName: string; quantity: number; unit: string; costINR: number }>;
  }>;
  staffingRules: {
    frontDesk: { morning: number; afternoon: number; night: number };
    housekeeping: { morning: number; afternoon: number };
    restaurant: { morning: number; afternoon: number };
    maintenance: { morning: number };
  };
  dishOrdersCount: Record<string, number>;
  rateSnapshots: Array<{
    id: string;
    date: string;
    roomType: RoomType;
    basePrice: number;
    recommendedPrice: number;
    demandScore: number;
    projectedOccupancy: number;
    applied: boolean;
    appliedAt?: string;
    createdAt: string;
  }>;
  modelTrainingLogs: Array<{
    id: string;
    modelName: string;
    version: string;
    trainedAt: string;
    sampleSize: number;
    accuracyScore: number;
    weightsJson: Record<string, number>;
    trigger: string;
    createdAt: string;
  }>;
}

const DB_FILE_PATH = path.join(process.cwd(), 'data', 'resort_db.json');

export function generateSecureQrIdentifier(roomNumber: string): string {
  const token = randomBytes(6).toString('hex');
  return `qr_sec_r${roomNumber}_${token}`;
}

export function maskPhoneNumber(phone: string): string {
  if (!phone) return '••••••••••••';
  const clean = phone.replace(/[\s\-\(\)]/g, '');
  if (clean.length <= 4) return '••••' + clean;
  
  const countryCode = clean.startsWith('+') ? clean.slice(0, clean.length > 10 ? clean.length - 10 : 3) : '';
  const last4 = clean.slice(-4);
  return `${countryCode ? countryCode + ' ' : ''}••••••${last4}`;
}

// Initialize clean production dataset (ready for real user data)
function initSeedStore(): MemoryStoreData {
  const rooms: MemoryStoreData['rooms'] = [
    { id: 'room_101', number: '101', floor: 1, type: 'STANDARD', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe'], basePrice: 8500, currency: 'INR', qrIdentifier: 'qr_sec_r101_e94a821f', qrCodeUrl: '/r/qr_sec_r101_e94a821f', status: 'OCCUPIED', description: 'Luxury Garden View King Room' },
    { id: 'room_102', number: '102', floor: 1, type: 'STANDARD', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe'], basePrice: 8500, currency: 'INR', qrIdentifier: 'qr_sec_r102_4b81c03e', qrCodeUrl: '/r/qr_sec_r102_4b81c03e', status: 'OCCUPIED', description: 'Standard King with private garden veranda' },
    { id: 'room_103', number: '103', floor: 1, type: 'STANDARD', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe'], basePrice: 8500, currency: 'INR', qrIdentifier: 'qr_sec_r103_a1f94d72', qrCodeUrl: '/r/qr_sec_r103_a1f94d72', status: 'AVAILABLE', description: 'Standard Queen with veranda' },
    { id: 'room_201', number: '201', floor: 2, type: 'DELUXE', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'ocean_view'], basePrice: 14500, currency: 'INR', qrIdentifier: 'qr_sec_r201_38f20b8e', qrCodeUrl: '/r/qr_sec_r201_38f20b8e', status: 'OCCUPIED', description: 'Deluxe Ocean View Suite with balcony' },
    { id: 'room_202', number: '202', floor: 2, type: 'DELUXE', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'ocean_view'], basePrice: 14500, currency: 'INR', qrIdentifier: 'qr_sec_r202_7dc9150a', qrCodeUrl: '/r/qr_sec_r202_7dc9150a', status: 'AVAILABLE', description: 'Deluxe Suite with sunset vista' },
    { id: 'room_301', number: '301', floor: 3, type: 'SUITE', capacity: 4, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'ocean_view', 'living_room', 'kitchenette'], basePrice: 25000, currency: 'INR', qrIdentifier: 'qr_sec_r301_9fa2e411', qrCodeUrl: '/r/qr_sec_r301_9fa2e411', status: 'OCCUPIED', description: 'Executive Panoramic Sea Suite' },
    { id: 'room_401', number: '401', floor: 4, type: 'PRESIDENTIAL', capacity: 6, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'ocean_view', 'private_pool', 'butler_service'], basePrice: 48000, currency: 'INR', qrIdentifier: 'qr_sec_r401_7c2b910d', qrCodeUrl: '/r/qr_sec_r401_7c2b910d', status: 'AVAILABLE', description: 'Grand Presidential Ocean Penthouse' },
    { id: 'room_402', number: '402', floor: 4, type: 'VILLA', capacity: 8, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'private_pool', 'garden', 'butler_service'], basePrice: 75000, currency: 'INR', qrIdentifier: 'qr_sec_r402_6b17c83f', qrCodeUrl: '/r/qr_sec_r402_6b17c83f', status: 'AVAILABLE', description: 'Private Lagoon Beachfront Villa' },
  ];

  const dayMs = 86400000;
  const now = new Date();
  const dMinus1 = new Date(now.getTime() - dayMs).toISOString().split('T')[0];
  const d0 = now.toISOString().split('T')[0];
  const d1 = new Date(now.getTime() + dayMs).toISOString().split('T')[0];
  const d2 = new Date(now.getTime() + dayMs * 2).toISOString().split('T')[0];
  const d3 = new Date(now.getTime() + dayMs * 3).toISOString().split('T')[0];
  const d4 = new Date(now.getTime() + dayMs * 4).toISOString().split('T')[0];
  const d5 = new Date(now.getTime() + dayMs * 5).toISOString().split('T')[0];
  const d6 = new Date(now.getTime() + dayMs * 6).toISOString().split('T')[0];

  return {
    settings: {
      resort_name: 'Grand Paradise Luxury Resort',
      resort_address: '123 Paradise Beach, Coastal Bay, Goa',
      resort_phone: '+91-800-PARADISE',
      resort_email: 'concierge@paradiseresort.com',
      wifi_ssid: 'Paradise_Guest_Ultra',
      wifi_password: 'paradise2024!',
      check_in_time: '15:00',
      check_out_time: '11:00',
      currency: 'INR',
      timezone: 'Asia/Kolkata'
    },
    rooms,
    guests: [
      { id: 'gst_101', email: 'john.doe@email.com', phone: '+919876543210', firstName: 'John', lastName: 'Doe', nationality: 'India' },
      { id: 'gst_102', email: 'jane.smith@email.com', phone: '+919876543211', firstName: 'Jane', lastName: 'Smith', nationality: 'United Kingdom' },
      { id: 'gst_201', email: 'marie.dubois@email.com', phone: '+919876543212', firstName: 'Marie', lastName: 'Dubois', nationality: 'France' },
      { id: 'gst_301', email: 'carlos.rodriguez@email.com', phone: '+919876543213', firstName: 'Carlos', lastName: 'Rodriguez', nationality: 'Spain' },
      { id: 'gst_103', email: 'ananya.roy@aiims.edu', phone: '+919876543214', firstName: 'Dr. Ananya', lastName: 'Roy', nationality: 'India' },
      { id: 'gst_401', email: 'singhania.v@dynasty.in', phone: '+919876543215', firstName: 'Vikramaditya', lastName: 'Singhania', nationality: 'India' },
      { id: 'gst_402', email: 'elena.r@luxurytravel.ch', phone: '+919876543216', firstName: 'Elena', lastName: 'Rostova', nationality: 'Switzerland' },
    ],
    bookings: [
      { id: 'bkg_101', guestId: 'gst_101', roomId: 'room_101', checkIn: `${dMinus1}T15:00:00.000Z`, checkOut: `${d4}T11:00:00.000Z`, status: 'CHECKED_IN', totalAmount: 42500, currency: 'INR' },
      { id: 'bkg_102', guestId: 'gst_102', roomId: 'room_102', checkIn: `${dMinus1}T15:00:00.000Z`, checkOut: `${d1}T11:00:00.000Z`, status: 'CHECKED_IN', totalAmount: 25500, currency: 'INR' },
      { id: 'bkg_201', guestId: 'gst_201', roomId: 'room_201', checkIn: `${dMinus1}T15:00:00.000Z`, checkOut: `${d3}T11:00:00.000Z`, status: 'CHECKED_IN', totalAmount: 87000, currency: 'INR' },
      { id: 'bkg_301', guestId: 'gst_301', roomId: 'room_301', checkIn: `${dMinus1}T15:00:00.000Z`, checkOut: `${d5}T11:00:00.000Z`, status: 'CHECKED_IN', totalAmount: 175000, currency: 'INR' },
      { id: 'bkg_103', guestId: 'gst_103', roomId: 'room_102', checkIn: `${d1}T15:00:00.000Z`, checkOut: `${d4}T11:00:00.000Z`, status: 'RESERVED', totalAmount: 34000, currency: 'INR' },
      { id: 'bkg_401', guestId: 'gst_401', roomId: 'room_401', checkIn: `${d1}T16:00:00.000Z`, checkOut: `${d3}T11:00:00.000Z`, status: 'RESERVED', totalAmount: 96000, currency: 'INR' },
      { id: 'bkg_402', guestId: 'gst_402', roomId: 'room_402', checkIn: `${d2}T15:00:00.000Z`, checkOut: `${d6}T11:00:00.000Z`, status: 'RESERVED', totalAmount: 300000, currency: 'INR' },
    ],
    stays: [
      { id: 'sty_101', bookingId: 'bkg_101', roomId: 'room_101', guestId: 'gst_101', checkInAt: `${dMinus1}T15:00:00.000Z`, checkOutAt: `${d4}T11:00:00.000Z`, status: 'ACTIVE', adults: 2, children: 0 },
      { id: 'sty_102', bookingId: 'bkg_102', roomId: 'room_102', guestId: 'gst_102', checkInAt: `${dMinus1}T15:00:00.000Z`, checkOutAt: `${d1}T11:00:00.000Z`, status: 'ACTIVE', adults: 2, children: 1 },
      { id: 'sty_201', bookingId: 'bkg_201', roomId: 'room_201', guestId: 'gst_201', checkInAt: `${dMinus1}T15:00:00.000Z`, checkOutAt: `${d3}T11:00:00.000Z`, status: 'ACTIVE', adults: 2, children: 0 },
      { id: 'sty_301', bookingId: 'bkg_301', roomId: 'room_301', guestId: 'gst_301', checkInAt: `${dMinus1}T15:00:00.000Z`, checkOutAt: `${d5}T11:00:00.000Z`, status: 'ACTIVE', adults: 4, children: 2 },
    ],
    sessions: [],
    requests: [],
    conversations: [],
    messages: [],
    auditLogs: [],
    inventoryItems: [
      { id: 'fnb_01', name: 'Fresh Malai Paneer', category: 'DAIRY', currentStock: 35, unit: 'kg', unitCostINR: 320, batchNumber: 'BCH-PNR-101', batchExpiryDate: new Date(Date.now() + 86400000 * 4).toISOString(), dailyUsagePerGuest: 0.20, supplierLeadTimeDays: 2, minSafetyStock: 15, menuDishNames: ['Malai Paneer Tikka', 'Paneer Butter Masala'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'fnb_02', name: 'Coastal Tiger Prawns', category: 'PROTEINS', currentStock: 18, unit: 'kg', unitCostINR: 950, batchNumber: 'BCH-PRW-204', batchExpiryDate: new Date(Date.now() + 86400000 * 3).toISOString(), dailyUsagePerGuest: 0.15, supplierLeadTimeDays: 1, minSafetyStock: 10, menuDishNames: ['Tandoori Prawns', 'Seafood Pulao'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'fnb_03', name: 'Fresh Kingfish & Pomfret', category: 'PROTEINS', currentStock: 22, unit: 'kg', unitCostINR: 780, batchNumber: 'BCH-FSH-305', batchExpiryDate: new Date(Date.now() + 86400000 * 3).toISOString(), dailyUsagePerGuest: 0.18, supplierLeadTimeDays: 1, minSafetyStock: 12, menuDishNames: ['Rava Fried Fish', 'Coastal Fish Curry'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'fnb_04', name: 'Tender Chicken & Pure Ghee', category: 'PROTEINS', currentStock: 45, unit: 'kg', unitCostINR: 340, batchNumber: 'BCH-CHK-402', batchExpiryDate: new Date(Date.now() + 86400000 * 8).toISOString(), dailyUsagePerGuest: 0.35, supplierLeadTimeDays: 2, minSafetyStock: 20, menuDishNames: ['Chicken Ghee Roast', 'Butter Chicken'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'fnb_05', name: 'Fior di Latte Mozzarella', category: 'DAIRY', currentStock: 20, unit: 'kg', unitCostINR: 550, batchNumber: 'BCH-MOZ-511', batchExpiryDate: new Date(Date.now() + 86400000 * 12).toISOString(), dailyUsagePerGuest: 0.12, supplierLeadTimeDays: 3, minSafetyStock: 10, menuDishNames: ['Margherita Pizza', 'Pepperoni Pizza'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'fnb_06', name: 'Durum Wheat Penne & Fettuccine', category: 'STAPLES', currentStock: 60, unit: 'kg', unitCostINR: 180, batchNumber: 'BCH-PST-601', batchExpiryDate: new Date(Date.now() + 86400000 * 90).toISOString(), dailyUsagePerGuest: 0.15, supplierLeadTimeDays: 5, minSafetyStock: 30, menuDishNames: ['Penne Arrabbiata', 'Fettuccine Alfredo'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'fnb_07', name: 'Italian Mascarpone & Coffee Beans', category: 'DAIRY', currentStock: 15, unit: 'kg', unitCostINR: 1250, batchNumber: 'BCH-TMS-709', batchExpiryDate: new Date(Date.now() + 86400000 * 14).toISOString(), dailyUsagePerGuest: 0.06, supplierLeadTimeDays: 4, minSafetyStock: 8, menuDishNames: ['Classic Tiramisu'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'fnb_08', name: 'Fresh Tender Coconut & Kokum', category: 'PRODUCE', currentStock: 40, unit: 'kg', unitCostINR: 90, batchNumber: 'BCH-COC-802', batchExpiryDate: new Date(Date.now() + 86400000 * 5).toISOString(), dailyUsagePerGuest: 0.25, supplierLeadTimeDays: 2, minSafetyStock: 20, menuDishNames: ['Tender Coconut Payasam', 'Kokum Sherbet', 'Coastal Fish Curry'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'fnb_09', name: 'Single Malt Scotch & Tequila', category: 'BEVERAGES', currentStock: 28, unit: 'bottles', unitCostINR: 3200, batchNumber: 'BCH-BAR-901', batchExpiryDate: new Date(Date.now() + 86400000 * 365).toISOString(), dailyUsagePerGuest: 0.08, supplierLeadTimeDays: 7, minSafetyStock: 15, menuDishNames: ['Premium Scotch (30ml)', 'Beachside Margarita', 'Classic Mojito'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    ],
    staffMembers: [
      // FRONT DESK (4 staff)
      { id: 'usr_fd_1', name: 'Maria Rodriguez', email: 'maria@paradiseresort.com', phone: '+91-98765-0101', department: 'FRONT_DESK', role: 'Front Desk Supervisor', createdAt: now.toISOString() },
      { id: 'usr_fd_2', name: 'Vikram Singh', email: 'vikram@paradiseresort.com', phone: '+91-98765-0102', department: 'FRONT_DESK', role: 'Senior Concierge & Transport', createdAt: now.toISOString() },
      { id: 'usr_fd_3', name: 'Rahul Mehta', email: 'rahul.m@paradiseresort.com', phone: '+91-98765-0103', department: 'FRONT_DESK', role: 'Guest Experience Agent', createdAt: now.toISOString() },
      { id: 'usr_fd_4', name: 'Priya Nair', email: 'priya.n@paradiseresort.com', phone: '+91-98765-0104', department: 'FRONT_DESK', role: 'Night Auditor & Reception', createdAt: now.toISOString() },

      // HOUSEKEEPING (5 staff)
      { id: 'usr_hk_1', name: 'James Chen', email: 'james@paradiseresort.com', phone: '+91-98765-0105', department: 'HOUSEKEEPING', role: 'Housekeeping Operations Lead', createdAt: now.toISOString() },
      { id: 'usr_hk_2', name: 'Sunita Sharma', email: 'sunita@paradiseresort.com', phone: '+91-98765-0106', department: 'HOUSEKEEPING', role: 'Senior Suite Attendant', createdAt: now.toISOString() },
      { id: 'usr_hk_3', name: 'Amit Verma', email: 'amit.v@paradiseresort.com', phone: '+91-98765-0107', department: 'HOUSEKEEPING', role: 'Floor Operations Supervisor', createdAt: now.toISOString() },
      { id: 'usr_hk_4', name: 'Meena Kumari', email: 'meena.k@paradiseresort.com', phone: '+91-98765-0108', department: 'HOUSEKEEPING', role: 'Turnaround Room Specialist', createdAt: now.toISOString() },
      { id: 'usr_hk_5', name: 'Rajesh Kumar', email: 'rajesh.k@paradiseresort.com', phone: '+91-98765-0109', department: 'HOUSEKEEPING', role: 'Public Area & Linen Steward', createdAt: now.toISOString() },

      // RESTAURANT & F&B (4 staff)
      { id: 'usr_rt_1', name: 'Sofia Garcia', email: 'sofia@paradiseresort.com', phone: '+91-98765-0110', department: 'RESTAURANT', role: 'Executive Chef', createdAt: now.toISOString() },
      { id: 'usr_rt_2', name: 'Arjun Kapoor', email: 'arjun.k@paradiseresort.com', phone: '+91-98765-0111', department: 'RESTAURANT', role: 'Sous Chef & In-Room Dining', createdAt: now.toISOString() },
      { id: 'usr_rt_3', name: 'Kavita Rao', email: 'kavita.r@paradiseresort.com', phone: '+91-98765-0112', department: 'RESTAURANT', role: 'F&B Service Captain', createdAt: now.toISOString() },
      { id: 'usr_rt_4', name: 'Rohan Sharma', email: 'rohan.s@paradiseresort.com', phone: '+91-98765-0113', department: 'RESTAURANT', role: 'Room Service Steward', createdAt: now.toISOString() },

      // MAINTENANCE & ENGINEERING (3 staff)
      { id: 'usr_mt_1', name: 'Robert Kim', email: 'robert@paradiseresort.com', phone: '+91-98765-0114', department: 'MAINTENANCE', role: 'Chief Facilities Engineer', createdAt: now.toISOString() },
      { id: 'usr_mt_2', name: 'Dinesh Patel', email: 'dinesh.p@paradiseresort.com', phone: '+91-98765-0115', department: 'MAINTENANCE', role: 'Senior Electrical & HVAC Tech', createdAt: now.toISOString() },
      { id: 'usr_mt_3', name: 'Suresh Nair', email: 'suresh.n@paradiseresort.com', phone: '+91-98765-0116', department: 'MAINTENANCE', role: 'Plumbing & Pool Systems Specialist', createdAt: now.toISOString() },
    ],
    staffShifts: [
      // Today (d0)
      { id: 'shf_01', staffId: 'usr_hk_1', staffName: 'James Chen', department: 'HOUSEKEEPING', date: d0, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_02', staffId: 'usr_hk_2', staffName: 'Sunita Sharma', department: 'HOUSEKEEPING', date: d0, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_03', staffId: 'usr_hk_3', staffName: 'Amit Verma', department: 'HOUSEKEEPING', date: d0, shiftType: 'AFTERNOON', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_04', staffId: 'usr_fd_1', staffName: 'Maria Rodriguez', department: 'FRONT_DESK', date: d0, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_05', staffId: 'usr_fd_2', staffName: 'Vikram Singh', department: 'FRONT_DESK', date: d0, shiftType: 'AFTERNOON', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_06', staffId: 'usr_fd_4', staffName: 'Priya Nair', department: 'FRONT_DESK', date: d0, shiftType: 'NIGHT', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_07', staffId: 'usr_rt_1', staffName: 'Sofia Garcia', department: 'RESTAURANT', date: d0, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_08', staffId: 'usr_rt_3', staffName: 'Kavita Rao', department: 'RESTAURANT', date: d0, shiftType: 'AFTERNOON', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_09', staffId: 'usr_mt_1', staffName: 'Robert Kim', department: 'MAINTENANCE', date: d0, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },

      // Tomorrow (d1)
      { id: 'shf_10', staffId: 'usr_hk_1', staffName: 'James Chen', department: 'HOUSEKEEPING', date: d1, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_11', staffId: 'usr_hk_4', staffName: 'Meena Kumari', department: 'HOUSEKEEPING', date: d1, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_12', staffId: 'usr_hk_2', staffName: 'Sunita Sharma', department: 'HOUSEKEEPING', date: d1, shiftType: 'AFTERNOON', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_13', staffId: 'usr_fd_1', staffName: 'Maria Rodriguez', department: 'FRONT_DESK', date: d1, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_14', staffId: 'usr_fd_3', staffName: 'Rahul Mehta', department: 'FRONT_DESK', date: d1, shiftType: 'AFTERNOON', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_15', staffId: 'usr_fd_2', staffName: 'Vikram Singh', department: 'FRONT_DESK', date: d1, shiftType: 'AFTERNOON', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_16', staffId: 'usr_fd_4', staffName: 'Priya Nair', department: 'FRONT_DESK', date: d1, shiftType: 'NIGHT', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_17', staffId: 'usr_rt_2', staffName: 'Arjun Kapoor', department: 'RESTAURANT', date: d1, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_18', staffId: 'usr_rt_4', staffName: 'Rohan Sharma', department: 'RESTAURANT', date: d1, shiftType: 'AFTERNOON', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_19', staffId: 'usr_mt_2', staffName: 'Dinesh Patel', department: 'MAINTENANCE', date: d1, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },

      // Day after tomorrow (d2)
      { id: 'shf_20', staffId: 'usr_hk_3', staffName: 'Amit Verma', department: 'HOUSEKEEPING', date: d2, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_21', staffId: 'usr_hk_5', staffName: 'Rajesh Kumar', department: 'HOUSEKEEPING', date: d2, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_22', staffId: 'usr_fd_1', staffName: 'Maria Rodriguez', department: 'FRONT_DESK', date: d2, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_23', staffId: 'usr_fd_2', staffName: 'Vikram Singh', department: 'FRONT_DESK', date: d2, shiftType: 'AFTERNOON', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_24', staffId: 'usr_rt_1', staffName: 'Sofia Garcia', department: 'RESTAURANT', date: d2, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_25', staffId: 'usr_mt_3', staffName: 'Suresh Nair', department: 'MAINTENANCE', date: d2, shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
    ],
    purchaseOrders: [
      { 
        id: 'po_101', 
        itemId: 'fnb_02', 
        itemName: 'Coastal Tiger Prawns (Batch Order)', 
        category: 'PROTEINS', 
        requestedBy: 'Chef Sofia Garcia (Executive Head Chef)', 
        vendorName: 'Goa Coastal Fishery Co.', 
        quantity: 15, 
        unit: 'kg', 
        estimatedCostINR: 14250, 
        status: 'PENDING_APPROVAL', 
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        items: [
          { itemId: 'fnb_02', itemName: 'Coastal Tiger Prawns', quantity: 15, unit: 'kg', costINR: 14250 }
        ]
      },
      { 
        id: 'po_102', 
        itemId: 'fnb_01', 
        itemName: 'Fresh Malai Paneer & Mozzarella Bundle', 
        category: 'DAIRY', 
        requestedBy: 'Chef Sofia Garcia (Executive Head Chef)', 
        vendorName: 'Coastal Dairy Farms', 
        quantity: 30, 
        unit: 'kg', 
        estimatedCostINR: 11900, 
        status: 'PENDING_APPROVAL', 
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        items: [
          { itemId: 'fnb_01', itemName: 'Fresh Malai Paneer', quantity: 20, unit: 'kg', costINR: 6400 },
          { itemId: 'fnb_05', itemName: 'Fior di Latte Mozzarella', quantity: 10, unit: 'kg', costINR: 5500 }
        ]
      },
      { 
        id: 'po_103', 
        itemId: 'fnb_07', 
        itemName: 'Beachside Spirits Restock', 
        category: 'BEVERAGES', 
        requestedBy: 'Management Procurement Desk', 
        vendorName: 'Imperial Spirits & Wines', 
        quantity: 12, 
        unit: 'bottles', 
        estimatedCostINR: 38400, 
        status: 'APPROVED', 
        createdAt: new Date(Date.now() - 86400000).toISOString(), 
        approvedAt: new Date().toISOString() 
      },
    ],
    staffingRules: {
      frontDesk: { morning: 1, afternoon: 2, night: 1 },
      housekeeping: { morning: 2, afternoon: 1 },
      restaurant: { morning: 2, afternoon: 2 },
      maintenance: { morning: 1 },
    },
    dishOrdersCount: {
      'Tandoori Coastal Prawns': 18,
      'Malai Paneer Tikka': 14,
      'Fresh Kingfish Curry': 12,
      'Fior di Latte Margherita Pizza': 16,
      'Beachside Single Malt Scotch': 22,
    },
    rateSnapshots: [],
    modelTrainingLogs: [
      { id: 'tr_log_01', modelName: 'DynamicPricingElasticityEngine', version: 'v2.5-SGD', trainedAt: new Date().toISOString(), sampleSize: 148, accuracyScore: 94.8, weightsJson: { occupancy: 0.35, velocity: 0.25, leadTime: 0.15, weekend: 0.15, seasonality: 0.10 }, trigger: 'AUTO_WEEKLY', createdAt: new Date().toISOString() }
    ]
  };
}

export { RESORT_DINING_CATALOG, RESORT_TRANSPORT_CATALOG } from '@/lib/data/catalog';
export type { MenuItem, TransportOption } from '@/lib/data/catalog';

// Load or Initialize persistent database
function loadStore(): MemoryStoreData {
  const seed = initSeedStore();
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rooms)) {
        if (!parsed.stays || parsed.stays.length === 0 || !parsed.bookings || parsed.bookings.length < 7) {
          parsed.guests = seed.guests;
          parsed.bookings = seed.bookings;
          parsed.stays = seed.stays;
        }
        if (!parsed.inventoryItems || parsed.inventoryItems.length === 0 || !parsed.inventoryItems[0].menuDishNames) {
          parsed.inventoryItems = seed.inventoryItems;
        }
        if (!parsed.staffMembers || parsed.staffMembers.length < 16) {
          parsed.staffMembers = seed.staffMembers;
          parsed.staffShifts = seed.staffShifts;
        }
        if (!parsed.purchaseOrders || parsed.purchaseOrders.length === 0) {
          parsed.purchaseOrders = seed.purchaseOrders;
        }
        if (!parsed.staffingRules) {
          parsed.staffingRules = seed.staffingRules;
        }
        if (!parsed.dishOrdersCount) {
          parsed.dishOrdersCount = seed.dishOrdersCount;
        }
        if (!parsed.modelTrainingLogs || parsed.modelTrainingLogs.length === 0) {
          parsed.modelTrainingLogs = seed.modelTrainingLogs;
        }
        if (!parsed.rateSnapshots) {
          parsed.rateSnapshots = [];
        }
        // Upgrade rooms to luxury resort rates if they were on old low tier
        if (parsed.rooms && parsed.rooms.length > 0 && parsed.rooms[0].basePrice < 8000) {
          parsed.rooms = seed.rooms;
        }
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[DB Load Warning] Using clean default store:', err);
  }

  saveStore(seed);
  return seed;
}

export function persistStore(): void {
  saveStore(memoryStore);
}

function saveStore(data: MemoryStoreData): void {
  try {
    const dir = path.dirname(DB_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('[DB Save Error]', err);
  }
}

// Find room by number, ID, or secure QR identifier
export function findRoomByCodeOrQr(identifier: string): MemoryStoreData['rooms'][0] | undefined {
  if (!identifier) return undefined;
  const target = identifier.trim();
  return memoryStore.rooms.find(
    (r) =>
      r.qrIdentifier === target ||
      r.number === target ||
      r.id === target ||
      target.endsWith(r.number) ||
      target.includes(`r${r.number}`)
  );
}

// Global in-memory singleton
const globalStore = globalThis as unknown as {
  smartResortStore?: MemoryStoreData;
};

export const memoryStore: MemoryStoreData = (() => {
  const store = globalStore.smartResortStore || (globalStore.smartResortStore = loadStore());
  const seed = initSeedStore();

  if (!store.stays || store.stays.length === 0 || store.bookings.length < 7) {
    store.guests = seed.guests;
    store.bookings = seed.bookings;
    store.stays = seed.stays;
  }
  if (!store.inventoryItems || store.inventoryItems.length === 0 || !store.inventoryItems[0].menuDishNames) {
    store.inventoryItems = seed.inventoryItems;
  }
  if (!store.staffMembers || store.staffMembers.length < 16) {
    store.staffMembers = seed.staffMembers;
    store.staffShifts = seed.staffShifts;
  }
  if (!store.purchaseOrders || store.purchaseOrders.length === 0) {
    store.purchaseOrders = seed.purchaseOrders;
  }
  if (!store.staffingRules) {
    store.staffingRules = seed.staffingRules;
  }
  if (!store.dishOrdersCount) {
    store.dishOrdersCount = seed.dishOrdersCount;
  }
  if (!store.modelTrainingLogs || store.modelTrainingLogs.length === 0) {
    store.modelTrainingLogs = seed.modelTrainingLogs;
  }
  if (!store.rateSnapshots) {
    store.rateSnapshots = [];
  }
  if (store.rooms && store.rooms.length > 0 && store.rooms[0].basePrice < 8000) {
    store.rooms = seed.rooms;
  }
  return store;
})();

export function resetStore(): void {
  globalStore.smartResortStore = initSeedStore();
  globalStore.smartResortStore.requests = [];
  globalStore.smartResortStore.messages = [];
  globalStore.smartResortStore.conversations = [];
  saveStore(globalStore.smartResortStore);
}
