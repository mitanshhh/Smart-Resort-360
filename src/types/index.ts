import type { 
  RoleName, 
  RoomType, 
  RoomStatus, 
  BookingStatus, 
  StayStatus, 
  SessionStatus, 
  ServiceRequestType, 
  Priority, 
  ServiceRequestStatus, 
  MessageRole, 
  AuditAction, 
  AuditResult 
} from '@prisma/client';

export type {
  RoleName,
  RoomType,
  RoomStatus,
  BookingStatus,
  StayStatus,
  SessionStatus,
  ServiceRequestType,
  Priority,
  ServiceRequestStatus,
  MessageRole,
  AuditAction,
  AuditResult
};

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: Record<string, unknown>;
}

export interface GuestStayInfo {
  stay: {
    id: string;
    status: StayStatus;
    checkInAt: string | null;
    checkOutAt: string | null;
    adults: number;
    children: number;
    specialRequests?: string | null;
  };
  room: {
    id: string;
    number: string;
    floor: number;
    type: RoomType;
    capacity: number;
    amenities: string[];
    basePrice: number;
    qrIdentifier: string;
    status: RoomStatus;
    description?: string;
  };
  guest: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    nationality?: string | null;
  };
  booking?: {
    id: string;
    checkIn: string;
    checkOut: string;
    status: BookingStatus;
    totalAmount: number;
    currency: string;
  };
  resort: {
    name: string;
    address: string;
    phone: string;
    email: string;
    wifiSsid: string;
    wifiPassword: string;
    checkInTime: string;
    checkOutTime: string;
  };
}

export interface ServiceRequestItem {
  id: string;
  stayId: string;
  roomId: string;
  guestId: string;
  assignedStaffId?: string | null;
  type: ServiceRequestType;
  description: string;
  priority: Priority;
  status: ServiceRequestStatus;
  notes?: string | null;
  assignedStaffName?: string | null;
  roomNumber?: string;
  guestName?: string;
  createdAt: string;
  acceptedAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancelledReason?: string | null;
}

export interface ChatMessageItem {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  toolCalls?: any;
  toolResults?: any;
  createdAt: string;
}

export interface ChatConversationItem {
  id: string;
  sessionId: string;
  stayId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages?: ChatMessageItem[];
}

export interface StaffUserSession {
  id: string;
  email: string;
  name: string;
  role: RoleName;
  department: string;
  phone?: string;
}

export interface DashboardStats {
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  cleaningRooms: number;
  occupancyRate: number;
  activeStays: number;
  activeSessions: number;
  pendingRequests: number;
  inProgressRequests: number;
  completedRequestsToday: number;
}
