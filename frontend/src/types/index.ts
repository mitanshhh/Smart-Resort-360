export type RoleName = 
  | 'SUPER_ADMIN' 
  | 'ADMIN' 
  | 'FRONT_DESK' 
  | 'HOUSEKEEPING' 
  | 'RESTAURANT' 
  | 'SPA' 
  | 'MAINTENANCE' 
  | 'GUEST';

export type RoomType = 
  | 'STANDARD' 
  | 'DELUXE' 
  | 'SUITE' 
  | 'PRESIDENTIAL' 
  | 'VILLA';

export type RoomStatus = 
  | 'AVAILABLE' 
  | 'OCCUPIED' 
  | 'CHECKOUT_PENDING' 
  | 'CLEANING' 
  | 'INSPECTION';

export type BookingStatus = 
  | 'RESERVED' 
  | 'CHECKED_IN' 
  | 'CHECKED_OUT' 
  | 'CANCELLED' 
  | 'NO_SHOW';

export type StayStatus = 
  | 'RESERVED' 
  | 'CHECKED_IN' 
  | 'ACTIVE' 
  | 'CHECKED_OUT' 
  | 'CLOSED';

export type SessionStatus = 
  | 'CREATED' 
  | 'ACTIVE' 
  | 'REVOKED' 
  | 'EXPIRED';

export type ServiceRequestType = 
  | 'HOUSEKEEPING' 
  | 'MAINTENANCE' 
  | 'ROOM_SERVICE' 
  | 'RECEPTION' 
  | 'TRANSPORT' 
  | 'OTHER'
  | 'SPA';

export type Priority = 
  | 'LOW' 
  | 'NORMAL' 
  | 'HIGH' 
  | 'URGENT';

export type ServiceRequestStatus = 
  | 'PENDING' 
  | 'ACCEPTED' 
  | 'IN_PROGRESS' 
  | 'COMPLETED' 
  | 'CANCELLED';

export type MessageRole = 
  | 'USER' 
  | 'ASSISTANT' 
  | 'TOOL' 
  | 'SYSTEM';

export type AuditAction = 
  | 'LOGIN' 
  | 'LOGOUT' 
  | 'ROOM_CREATED' 
  | 'ROOM_UPDATED' 
  | 'ROOM_DELETED' 
  | 'QR_GENERATED' 
  | 'QR_REGENERATED' 
  | 'GUEST_CREATED' 
  | 'GUEST_UPDATED' 
  | 'GUEST_VERIFIED' 
  | 'BOOKING_CREATED' 
  | 'BOOKING_UPDATED' 
  | 'CHECK_IN' 
  | 'CHECK_OUT' 
  | 'SESSION_CREATED' 
  | 'SESSION_REVOKED' 
  | 'SESSION_EXPIRED' 
  | 'SERVICE_REQUEST_CREATED' 
  | 'SERVICE_REQUEST_UPDATED' 
  | 'SERVICE_REQUEST_CANCELLED' 
  | 'ADMIN_ACTION' 
  | 'STAFF_ACTION' 
  | 'AI_TOOL_CALL';

export type AuditResult = 'SUCCESS' | 'FAILURE';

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

export interface BillLineItem {
  id: string;
  category: string;
  description: string;
  date?: string;
  orderedAt?: string | null;
  quantity: number;
  unitPrice: number;
  amount: number;
  details?: string;
}

export interface GuestBillData {
  id: string;
  invoiceNumber: string;
  stayId: string;
  guestId?: string;
  roomId?: string;
  lineItems: BillLineItem[];
  subtotal: number;
  serviceChargeRate: number;
  serviceCharge: number;
  taxRate: number;
  tax: number;
  taxLabel: string;
  tip: number;
  grandTotal: number;
  currency: string;
  paymentStatus: string;
  notes?: string;
  generatedAt?: string;
  paidAt?: string;
  guest?: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  room?: {
    number: string;
    type: string;
  };
  stay?: {
    checkIn: string | null;
    checkOut: string | null;
  };
  resort?: {
    name: string;
    address: string;
    phone: string;
    email: string;
    logoUrl?: string;
  };
}

export interface GuestSurveySubmission {
  id?: string;
  stayId?: string;
  roomCode?: string;
  overallRating: number;
  roomCleanliness: number;
  staffHelpfulness: number;
  foodQuality?: number | null;
  valueForMoney: number;
  categoryRatings?: Record<string, number>;
  itemFeedback?: Record<string, any>;
  highlights?: string;
  improvements?: string;
  wouldRecommend: boolean;
  tipAmount?: number;
}

export interface SurveyAnalyticsData {
  totalSurveys: number;
  npsScore: number;
  averageOverall: number;
  averageCleanliness: number;
  averageStaff: number;
  averageFood: number;
  averageValue: number;
  recommendationRate: number;
  sentimentDistribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
  promotersCount: number;
  passivesCount: number;
  detractorsCount: number;
  categoryBreakdown: {
    name: string;
    score: number;
    max: number;
  }[];
  recentFeedback: {
    id: string;
    guestName: string;
    roomNumber: string;
    overallRating: number;
    roomCleanliness: number;
    staffHelpfulness: number;
    foodQuality?: number | null;
    valueForMoney: number;
    categoryRatings?: Record<string, number>;
    highlights: string;
    improvements: string;
    wouldRecommend: boolean;
    sentimentScore: number;
    sentimentLabel: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    tipAmount: number;
    createdAt: string;
  }[];
}

export interface ResortFeatureItem {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  currency?: string;
  capacity: number;
  duration?: string;
  images: string[];
  isPaid: boolean;
  isActive?: boolean;
  availabilitySchedule?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SurveyQuestionItem {
  id: string;
  categoryKey: string;
  label: string;
  description: string;
  icon: string;
  isDynamic: boolean;
  requiredService?: string | null;
  minRating?: number;
  maxRating?: number;
  sortOrder?: number;
  isActive?: boolean;
  contextItems?: string[];
}

export interface UsedServiceItem {
  key: string;
  name: string;
  icon: string;
  used: boolean;
  requiredService?: string | null;
  details: string;
  items: string[];
}


