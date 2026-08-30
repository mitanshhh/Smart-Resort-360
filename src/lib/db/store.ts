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
      { id: 'gst_102', email: 'jane.smith@email.com', phone: '+919876543211', firstName: 'Jane', lastName: 'Smith', nationality: 'UK' },
      { id: 'gst_201', email: 'marie.dubois@email.com', phone: '+919876543212', firstName: 'Marie', lastName: 'Dubois', nationality: 'France' },
      { id: 'gst_301', email: 'carlos.rodriguez@email.com', phone: '+919876543213', firstName: 'Carlos', lastName: 'Rodriguez', nationality: 'Spain' },
    ],
    bookings: [
      { id: 'bkg_101', guestId: 'gst_101', roomId: 'room_101', checkIn: new Date(Date.now() - 86400000).toISOString(), checkOut: new Date(Date.now() + 86400000 * 5).toISOString(), status: 'CHECKED_IN', totalAmount: 42500, currency: 'INR' },
      { id: 'bkg_102', guestId: 'gst_102', roomId: 'room_102', checkIn: new Date(Date.now() - 86400000).toISOString(), checkOut: new Date(Date.now() + 86400000 * 3).toISOString(), status: 'CHECKED_IN', totalAmount: 25500, currency: 'INR' },
      { id: 'bkg_201', guestId: 'gst_201', roomId: 'room_201', checkIn: new Date(Date.now() - 86400000 * 2).toISOString(), checkOut: new Date(Date.now() + 86400000 * 4).toISOString(), status: 'CHECKED_IN', totalAmount: 87000, currency: 'INR' },
      { id: 'bkg_301', guestId: 'gst_301', roomId: 'room_301', checkIn: new Date(Date.now() - 86400000).toISOString(), checkOut: new Date(Date.now() + 86400000 * 6).toISOString(), status: 'CHECKED_IN', totalAmount: 175000, currency: 'INR' },
    ],
    stays: [
      { id: 'sty_101', bookingId: 'bkg_101', roomId: 'room_101', guestId: 'gst_101', checkInAt: new Date(Date.now() - 86400000).toISOString(), checkOutAt: new Date(Date.now() + 86400000 * 5).toISOString(), status: 'ACTIVE', adults: 2, children: 0 },
      { id: 'sty_102', bookingId: 'bkg_102', roomId: 'room_102', guestId: 'gst_102', checkInAt: new Date(Date.now() - 86400000).toISOString(), checkOutAt: new Date(Date.now() + 86400000 * 3).toISOString(), status: 'ACTIVE', adults: 2, children: 1 },
      { id: 'sty_201', bookingId: 'bkg_201', roomId: 'room_201', guestId: 'gst_201', checkInAt: new Date(Date.now() - 86400000 * 2).toISOString(), checkOutAt: new Date(Date.now() + 86400000 * 4).toISOString(), status: 'ACTIVE', adults: 2, children: 0 },
      { id: 'sty_301', bookingId: 'bkg_301', roomId: 'room_301', guestId: 'gst_301', checkInAt: new Date(Date.now() - 86400000).toISOString(), checkOutAt: new Date(Date.now() + 86400000 * 6).toISOString(), status: 'ACTIVE', adults: 4, children: 2 },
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
      { id: 'usr_fd_1', name: 'Maria Rodriguez', email: 'maria@paradiseresort.com', phone: '+91-98765-0101', department: 'FRONT_DESK', role: 'Front Desk Supervisor', createdAt: new Date().toISOString() },
      { id: 'usr_hk_1', name: 'James Chen', email: 'james@paradiseresort.com', phone: '+91-98765-0102', department: 'HOUSEKEEPING', role: 'Housekeeping Lead', createdAt: new Date().toISOString() },
      { id: 'usr_hk_2', name: 'Sunita Sharma', email: 'sunita@paradiseresort.com', phone: '+91-98765-0103', department: 'HOUSEKEEPING', role: 'Senior Room Attendant', createdAt: new Date().toISOString() },
      { id: 'usr_mt_1', name: 'Robert Kim', email: 'robert@paradiseresort.com', phone: '+91-98765-0104', department: 'MAINTENANCE', role: 'Chief Engineer', createdAt: new Date().toISOString() },
      { id: 'usr_rt_1', name: 'Sofia Garcia', email: 'sofia@paradiseresort.com', phone: '+91-98765-0105', department: 'RESTAURANT', role: 'Head Chef & F&B Lead', createdAt: new Date().toISOString() },
      { id: 'usr_td_1', name: 'Vikram Singh', email: 'vikram@paradiseresort.com', phone: '+91-98765-0106', department: 'FRONT_DESK', role: 'Concierge & Transport Lead', createdAt: new Date().toISOString() },
      { id: 'usr_sp_1', name: 'Aisha Patel', email: 'aisha@paradiseresort.com', phone: '+91-98765-0107', department: 'SPA', role: 'Serenity Spa Director', createdAt: new Date().toISOString() },
    ],
    staffShifts: [
      { id: 'shf_01', staffId: 'usr_hk_1', staffName: 'James Chen', department: 'HOUSEKEEPING', date: new Date().toISOString().split('T')[0], shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_02', staffId: 'usr_hk_2', staffName: 'Sunita Sharma', department: 'HOUSEKEEPING', date: new Date().toISOString().split('T')[0], shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_03', staffId: 'usr_fd_1', staffName: 'Maria Rodriguez', department: 'FRONT_DESK', date: new Date().toISOString().split('T')[0], shiftType: 'AFTERNOON', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_04', staffId: 'usr_mt_1', staffName: 'Robert Kim', department: 'MAINTENANCE', date: new Date().toISOString().split('T')[0], shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' },
      { id: 'shf_05', staffId: 'usr_rt_1', staffName: 'Sofia Garcia', department: 'RESTAURANT', date: new Date().toISOString().split('T')[0], shiftType: 'MORNING', shiftHours: 8, status: 'SCHEDULED' }
    ],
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
        if (!parsed.stays || parsed.stays.length === 0) {
          parsed.guests = seed.guests;
          parsed.bookings = seed.bookings;
          parsed.stays = seed.stays;
        }
        if (!parsed.inventoryItems || parsed.inventoryItems.length === 0 || !parsed.inventoryItems[0].menuDishNames) {
          parsed.inventoryItems = seed.inventoryItems;
        }
        if (!parsed.staffShifts || parsed.staffShifts.length === 0) {
          parsed.staffShifts = seed.staffShifts;
        }
        if (!parsed.staffMembers || parsed.staffMembers.length === 0) {
          parsed.staffMembers = seed.staffMembers;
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

  if (!store.stays || store.stays.length === 0) {
    store.guests = seed.guests;
    store.bookings = seed.bookings;
    store.stays = seed.stays;
  }
  if (!store.inventoryItems || store.inventoryItems.length === 0 || !store.inventoryItems[0].menuDishNames) {
    store.inventoryItems = seed.inventoryItems;
  }
  if (!store.staffShifts || store.staffShifts.length === 0) {
    store.staffShifts = seed.staffShifts;
  }
  if (!store.staffMembers || store.staffMembers.length === 0) {
    store.staffMembers = seed.staffMembers;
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
