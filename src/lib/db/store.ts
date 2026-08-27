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
    { id: 'room_101', number: '101', floor: 1, type: 'STANDARD', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe'], basePrice: 299, currency: 'USD', qrIdentifier: 'qr_sec_r101_e94a821f', qrCodeUrl: '/r/qr_sec_r101_e94a821f', status: 'AVAILABLE', description: 'Cozy ground-floor room with garden view' },
    { id: 'room_102', number: '102', floor: 1, type: 'STANDARD', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe'], basePrice: 299, currency: 'USD', qrIdentifier: 'qr_sec_r102_4b81c03e', qrCodeUrl: '/r/qr_sec_r102_4b81c03e', status: 'AVAILABLE', description: 'Standard King with easy beach access' },
    { id: 'room_103', number: '103', floor: 1, type: 'STANDARD', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe'], basePrice: 299, currency: 'USD', qrIdentifier: 'qr_sec_r103_a1f94d72', qrCodeUrl: '/r/qr_sec_r103_a1f94d72', status: 'AVAILABLE', description: 'Standard Queen with veranda' },
    { id: 'room_201', number: '201', floor: 2, type: 'DELUXE', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'ocean_view'], basePrice: 449, currency: 'USD', qrIdentifier: 'qr_sec_r201_38f20b8e', qrCodeUrl: '/r/qr_sec_r201_38f20b8e', status: 'AVAILABLE', description: 'Deluxe Ocean View with private balcony' },
    { id: 'room_202', number: '202', floor: 2, type: 'DELUXE', capacity: 2, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'ocean_view'], basePrice: 449, currency: 'USD', qrIdentifier: 'qr_sec_r202_7dc9150a', qrCodeUrl: '/r/qr_sec_r202_7dc9150a', status: 'AVAILABLE', description: 'Deluxe Suite with sunset vista' },
    { id: 'room_301', number: '301', floor: 3, type: 'SUITE', capacity: 4, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'ocean_view', 'living_room', 'kitchenette'], basePrice: 799, currency: 'USD', qrIdentifier: 'qr_sec_r301_9fa2e411', qrCodeUrl: '/r/qr_sec_r301_9fa2e411', status: 'AVAILABLE', description: 'Executive Panoramic Suite' },
    { id: 'room_401', number: '401', floor: 4, type: 'PRESIDENTIAL', capacity: 6, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'ocean_view', 'private_pool', 'butler_service'], basePrice: 1499, currency: 'USD', qrIdentifier: 'qr_sec_r401_7c2b910d', qrCodeUrl: '/r/qr_sec_r401_7c2b910d', status: 'AVAILABLE', description: 'The Grand Presidential Penthouse' },
    { id: 'room_402', number: '402', floor: 4, type: 'VILLA', capacity: 8, amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony', 'bathtub', 'private_pool', 'garden', 'butler_service'], basePrice: 1999, currency: 'USD', qrIdentifier: 'qr_sec_r402_6b17c83f', qrCodeUrl: '/r/qr_sec_r402_6b17c83f', status: 'AVAILABLE', description: 'Private Lagoon Beachfront Villa' },
  ];

  return {
    settings: {
      resort_name: 'Grand Paradise Resort',
      resort_address: '123 Paradise Beach, Tropical Bay',
      resort_phone: '+1-800-PARADISE',
      resort_email: 'concierge@paradiseresort.com',
      wifi_ssid: 'Paradise_Guest_Ultra',
      wifi_password: 'paradise2024!',
      check_in_time: '15:00',
      check_out_time: '11:00',
      currency: 'USD',
      timezone: 'America/New_York'
    },
    rooms,
    guests: [],
    bookings: [],
    stays: [],
    sessions: [],
    requests: [],
    conversations: [],
    messages: [],
    auditLogs: []
  };
}

// Load or Initialize persistent database
function loadStore(): MemoryStoreData {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rooms)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[DB Load Warning] Using clean default store:', err);
  }

  const cleanStore = initSeedStore();
  saveStore(cleanStore);
  return cleanStore;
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

export const memoryStore: MemoryStoreData =
  globalStore.smartResortStore || (globalStore.smartResortStore = loadStore());

export function resetStore(): void {
  globalStore.smartResortStore = initSeedStore();
  saveStore(globalStore.smartResortStore);
}
