from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import enum
from pydantic import BaseModel
from sqlmodel import Field, SQLModel, Relationship, Column, String, JSON, DateTime
from sqlalchemy.dialects.postgresql import ARRAY


def utcnow():
    return datetime.now(timezone.utc)

# Enums
class RoleName(str, enum.Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    ADMIN = "ADMIN"
    FRONT_DESK = "FRONT_DESK"
    HOUSEKEEPING = "HOUSEKEEPING"
    RESTAURANT = "RESTAURANT"
    SPA = "SPA"
    MAINTENANCE = "MAINTENANCE"
    GUEST = "GUEST"

class BookingStatus(str, enum.Enum):
    RESERVED = "RESERVED"
    CHECKED_IN = "CHECKED_IN"
    CHECKED_OUT = "CHECKED_OUT"
    CANCELLED = "CANCELLED"
    NO_SHOW = "NO_SHOW"

class RoomType(str, enum.Enum):
    STANDARD = "STANDARD"
    DELUXE = "DELUXE"
    SUITE = "SUITE"
    PRESIDENTIAL = "PRESIDENTIAL"
    VILLA = "VILLA"

class RoomStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    OCCUPIED = "OCCUPIED"
    CHECKOUT_PENDING = "CHECKOUT_PENDING"
    CLEANING = "CLEANING"
    INSPECTION = "INSPECTION"

class StayStatus(str, enum.Enum):
    RESERVED = "RESERVED"
    CHECKED_IN = "CHECKED_IN"
    ACTIVE = "ACTIVE"
    CHECKED_OUT = "CHECKED_OUT"
    CLOSED = "CLOSED"

class SessionStatus(str, enum.Enum):
    CREATED = "CREATED"
    ACTIVE = "ACTIVE"
    REVOKED = "REVOKED"
    EXPIRED = "EXPIRED"

class ServiceRequestType(str, enum.Enum):
    HOUSEKEEPING = "HOUSEKEEPING"
    MAINTENANCE = "MAINTENANCE"
    ROOM_SERVICE = "ROOM_SERVICE"
    RECEPTION = "RECEPTION"
    TRANSPORT = "TRANSPORT"
    OTHER = "OTHER"
    SPA = "SPA"


class Priority(str, enum.Enum):
    LOW = "LOW"
    NORMAL = "NORMAL"
    HIGH = "HIGH"
    URGENT = "URGENT"

class ServiceRequestStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"

class MessageRole(str, enum.Enum):
    USER = "USER"
    ASSISTANT = "ASSISTANT"
    TOOL = "TOOL"
    SYSTEM = "SYSTEM"

class AuditAction(str, enum.Enum):
    LOGIN = "LOGIN"
    LOGOUT = "LOGOUT"
    ROOM_CREATED = "ROOM_CREATED"
    ROOM_UPDATED = "ROOM_UPDATED"
    ROOM_DELETED = "ROOM_DELETED"
    QR_GENERATED = "QR_GENERATED"
    QR_REGENERATED = "QR_REGENERATED"
    GUEST_CREATED = "GUEST_CREATED"
    GUEST_UPDATED = "GUEST_UPDATED"
    GUEST_VERIFIED = "GUEST_VERIFIED"
    BOOKING_CREATED = "BOOKING_CREATED"
    BOOKING_UPDATED = "BOOKING_UPDATED"
    CHECK_IN = "CHECK_IN"
    CHECK_OUT = "CHECK_OUT"
    SESSION_CREATED = "SESSION_CREATED"
    SESSION_REVOKED = "SESSION_REVOKED"
    SESSION_EXPIRED = "SESSION_EXPIRED"
    SERVICE_REQUEST_CREATED = "SERVICE_REQUEST_CREATED"
    SERVICE_REQUEST_UPDATED = "SERVICE_REQUEST_UPDATED"
    SERVICE_REQUEST_CANCELLED = "SERVICE_REQUEST_CANCELLED"
    ADMIN_ACTION = "ADMIN_ACTION"
    STAFF_ACTION = "STAFF_ACTION"
    AI_TOOL_CALL = "AI_TOOL_CALL"

class AuditResult(str, enum.Enum):
    SUCCESS = "SUCCESS"
    FAILURE = "FAILURE"

class InventoryCategory(str, enum.Enum):
    DAIRY = "DAIRY"
    PROTEINS = "PROTEINS"
    BEVERAGES = "BEVERAGES"
    STAPLES = "STAPLES"
    PRODUCE = "PRODUCE"

class ShiftType(str, enum.Enum):
    MORNING = "MORNING"
    AFTERNOON = "AFTERNOON"
    NIGHT = "NIGHT"

class ShiftStatus(str, enum.Enum):
    SCHEDULED = "SCHEDULED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"

import uuid

def generate_cuid():
    return uuid.uuid4().hex

# Models

class User(SQLModel, table=True):
    __tablename__ = "users"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    email: str = Field(unique=True, index=True)
    passwordHash: str
    role: RoleName = Field(default=RoleName.GUEST)
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class StaffProfile(SQLModel, table=True):
    __tablename__ = "staff_profiles"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    userId: str = Field(unique=True, index=True, foreign_key="users.id")
    name: str
    department: str
    phone: Optional[str] = None
    avatarUrl: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class UserSession(SQLModel, table=True):
    __tablename__ = "user_sessions"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    userId: str = Field(index=True, foreign_key="users.id")
    tokenHash: str = Field(unique=True, index=True)
    deviceId: Optional[str] = None
    deviceInfo: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))
    ipAddress: Optional[str] = None
    userAgent: Optional[str] = None
    status: SessionStatus = Field(default=SessionStatus.ACTIVE)
    expiresAt: datetime
    revokedAt: Optional[datetime] = None
    revokedReason: Optional[str] = None
    lastActiveAt: datetime = Field(default_factory=utcnow)
    createdAt: datetime = Field(default_factory=utcnow)

class Guest(SQLModel, table=True):
    __tablename__ = "guests"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    email: str = Field(unique=True, index=True)
    phone: str = Field(unique=True, index=True)
    firstName: str
    lastName: str
    nationality: Optional[str] = None
    idDocument: Optional[str] = None
    dateOfBirth: Optional[datetime] = None
    preferences: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class Room(SQLModel, table=True):
    __tablename__ = "rooms"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    number: str = Field(unique=True, index=True)
    floor: int
    type: RoomType
    capacity: int
    amenities: List[str] = Field(default=[], sa_column=Column(JSON))
    basePrice: float = Field(default=0.0)
    currency: str = Field(default="USD")
    qrIdentifier: str = Field(unique=True, index=True, default_factory=generate_cuid)
    qrCodeUrl: str
    status: RoomStatus = Field(default=RoomStatus.AVAILABLE)
    description: Optional[str] = None
    images: List[str] = Field(default=[], sa_column=Column(JSON))
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class Booking(SQLModel, table=True):
    __tablename__ = "bookings"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    guestId: str = Field(index=True, foreign_key="guests.id")
    roomId: str = Field(index=True, foreign_key="rooms.id")
    checkIn: datetime
    checkOut: datetime
    status: BookingStatus = Field(default=BookingStatus.RESERVED)
    totalAmount: float = Field(default=0.0)
    currency: str = Field(default="USD")
    source: Optional[str] = None
    notes: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class Stay(SQLModel, table=True):
    __tablename__ = "stays"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    bookingId: str = Field(unique=True, index=True, foreign_key="bookings.id")
    roomId: str = Field(index=True, foreign_key="rooms.id")
    guestId: str = Field(index=True, foreign_key="guests.id")
    checkInAt: Optional[datetime] = None
    checkOutAt: Optional[datetime] = None
    status: StayStatus = Field(default=StayStatus.RESERVED)
    adults: int = Field(default=1)
    children: int = Field(default=0)
    specialRequests: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class GuestSession(SQLModel, table=True):
    __tablename__ = "guest_sessions"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    stayId: str = Field(index=True, foreign_key="stays.id")
    tokenHash: str = Field(unique=True, index=True)
    deviceId: Optional[str] = None
    deviceInfo: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))
    ipAddress: Optional[str] = None
    userAgent: Optional[str] = None
    status: SessionStatus = Field(default=SessionStatus.CREATED)
    expiresAt: datetime
    revokedAt: Optional[datetime] = None
    revokedReason: Optional[str] = None
    lastActiveAt: datetime = Field(default_factory=utcnow)
    createdAt: datetime = Field(default_factory=utcnow)

class ServiceRequest(SQLModel, table=True):
    __tablename__ = "service_requests"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    stayId: str = Field(index=True, foreign_key="stays.id")
    roomId: str = Field(index=True, foreign_key="rooms.id")
    guestId: str = Field(index=True, foreign_key="guests.id")
    type: ServiceRequestType
    description: str
    priority: Priority = Field(default=Priority.NORMAL)
    status: ServiceRequestStatus = Field(default=ServiceRequestStatus.PENDING)
    assignedStaffId: Optional[str] = Field(default=None, index=True, foreign_key="users.id")
    idempotencyKey: Optional[str] = Field(default=None, unique=True, index=True)
    source: Optional[str] = None
    metadata_: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column("metadata", JSON))
    createdAt: datetime = Field(default_factory=utcnow)
    acceptedAt: Optional[datetime] = None
    startedAt: Optional[datetime] = None
    completedAt: Optional[datetime] = None
    cancelledAt: Optional[datetime] = None
    cancelledReason: Optional[str] = None

class ChatConversation(SQLModel, table=True):
    __tablename__ = "chat_conversations"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    sessionId: str = Field(index=True, foreign_key="guest_sessions.id")
    stayId: str = Field(index=True, foreign_key="stays.id")
    title: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class ChatMessage(SQLModel, table=True):
    __tablename__ = "chat_messages"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    conversationId: str = Field(index=True, foreign_key="chat_conversations.id")
    role: MessageRole
    content: str
    toolCalls: Optional[List[Dict[str, Any]]] = Field(default=None, sa_column=Column(JSON))
    toolResults: Optional[List[Dict[str, Any]]] = Field(default=None, sa_column=Column(JSON))
    tokenCount: Optional[int] = None
    createdAt: datetime = Field(default_factory=utcnow)

class AuditLog(SQLModel, table=True):
    __tablename__ = "audit_logs"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    actorId: Optional[str] = None
    actorType: str
    action: AuditAction
    resource: str
    resourceId: Optional[str] = None
    timestamp: datetime = Field(default_factory=utcnow)
    result: AuditResult
    metadata_: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column("metadata", JSON))
    ipAddress: Optional[str] = None
    userAgent: Optional[str] = None

class ResortSettings(SQLModel, table=True):
    __tablename__ = "resort_settings"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    name: str = Field(default="Grand Paradise Resort")
    address: Optional[str] = Field(default="123 Paradise Beach, Tropical Bay")
    phone: Optional[str] = Field(default="+1-800-PARADISE")
    email: Optional[str] = Field(default="concierge@paradiseresort.com")
    wifiSsid: Optional[str] = Field(default="Paradise_Guest_Ultra")
    wifiPassword: Optional[str] = Field(default="paradise2024!")
    currency: Optional[str] = Field(default="INR")
    logoUrl: Optional[str] = Field(default=None)
    gstNumber: Optional[str] = Field(default="30AABCC1234D1Z5")
    panNumber: Optional[str] = Field(default="AABCC1234D")
    fssaiNumber: Optional[str] = Field(default="10020021000123")
    legalEntityName: Optional[str] = Field(default="Grand Paradise Hospitality Pvt Ltd")
    sacCode: Optional[str] = Field(default="996311")
    sacCodeDining: Optional[str] = Field(default="996331")
    invoicePrefix: Optional[str] = Field(default="INV-2026-")
    website: Optional[str] = Field(default="https://grandparadise.resort")
    updatedAt: datetime = Field(default_factory=utcnow)


class InventoryItem(SQLModel, table=True):
    __tablename__ = "inventory_items"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    sku: Optional[str] = None
    name: str
    category: str = Field(default="OTHER")
    quantity: float = Field(default=100.0)
    unit: str = Field(default="pcs")
    minThreshold: float = Field(default=20.0)
    unitCost: float = Field(default=50.0)
    supplier: Optional[str] = None
    lastRestockedAt: Optional[datetime] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class PurchaseOrder(SQLModel, table=True):
    __tablename__ = "purchase_orders"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    itemId: str = Field(foreign_key="inventory_items.id")
    itemName: str
    category: str
    requestedBy: str = Field(default="Executive Head Chef")
    vendorName: str = Field(default="Resort Wholesalers")
    quantity: float = Field(default=10.0)
    unit: str = Field(default="kg")
    estimatedCostINR: float = Field(default=0.0)
    status: str = Field(default="PENDING_APPROVAL")
    notes: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class StaffShiftSchedule(SQLModel, table=True):
    __tablename__ = "staff_shift_schedules"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    staffId: Optional[str] = None
    staffName: str
    department: str
    date: datetime
    shiftType: ShiftType
    shiftHours: int = Field(default=8)
    status: ShiftStatus = Field(default=ShiftStatus.SCHEDULED)
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class RevenueRateSnapshot(SQLModel, table=True):
    __tablename__ = "revenue_rate_snapshots"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    date: datetime
    roomType: str
    basePrice: float
    recommendedPrice: float
    demandScore: float
    projectedOccupancy: int
    applied: bool = Field(default=False)
    appliedAt: Optional[datetime] = None
    createdAt: datetime = Field(default_factory=utcnow)

class ModelTrainingLog(SQLModel, table=True):
    __tablename__ = "model_training_logs"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    modelName: str
    version: str
    trainedAt: datetime = Field(default_factory=utcnow)
    sampleSize: int
    accuracyScore: float
    weightsJson: Dict[str, Any] = Field(sa_column=Column(JSON))
    trigger: str
    createdAt: datetime = Field(default_factory=utcnow)


# Unified DTOs for Single Source of Truth
class GuestJourneyDTO(BaseModel):
    stayId: str
    bookingId: str
    guestId: str
    roomId: str
    roomNumber: str
    roomType: str
    guestName: str
    guestEmail: str
    guestPhone: str
    checkIn: datetime
    checkOut: datetime
    stayStatus: str
    bookingStatus: str
    totalAmount: float
    currency: str
    adults: int
    children: int
    specialRequests: Optional[str] = None

class ExtendStayRequest(BaseModel):
    newCheckOut: datetime
    notes: Optional[str] = None

class GuestBill(SQLModel, table=True):
    __tablename__ = "guest_bills"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    stayId: str = Field(unique=True, index=True)
    bookingId: Optional[str] = Field(default=None, index=True)
    guestId: Optional[str] = Field(default=None, index=True)
    roomId: Optional[str] = Field(default=None, index=True)
    invoiceNumber: str = Field(unique=True, index=True)
    lineItems: List[Dict[str, Any]] = Field(default=[], sa_column=Column(JSON))
    subtotal: float = Field(default=0.0)
    serviceChargeRate: float = Field(default=0.10)
    serviceCharge: float = Field(default=0.0)
    taxRate: float = Field(default=0.18)
    tax: float = Field(default=0.0)
    taxLabel: str = Field(default="GST (18%)")
    tip: float = Field(default=0.0)
    grandTotal: float = Field(default=0.0)
    currency: str = Field(default="INR")
    paymentStatus: str = Field(default="PAID")
    notes: Optional[str] = None
    generatedAt: datetime = Field(default_factory=utcnow)
    paidAt: Optional[datetime] = None

class ResortFeature(SQLModel, table=True):
    __tablename__ = "resort_features"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    name: str
    category: str = Field(default="EXPERIENCE")
    description: str
    price: float = Field(default=0.0)
    currency: str = Field(default="INR")
    capacity: int = Field(default=2)
    duration: Optional[str] = Field(default="60 mins")
    images: List[str] = Field(default=[], sa_column=Column(JSON))
    isPaid: bool = Field(default=False)
    isActive: bool = Field(default=True)
    availabilitySchedule: Optional[str] = Field(default="Daily 8:00 AM - 8:00 PM")
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)


class MenuItem(SQLModel, table=True):
    __tablename__ = "menu_items"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    name: str
    categoryKey: str = Field(default="mains_veg")
    categoryLabel: str = Field(default="Main Course (Veg)")
    description: str
    price: float = Field(default=0.0)
    portionWeight: Optional[str] = Field(default="300g")
    dietaryType: str = Field(default="VEG") # VEG, NON_VEG, VEGAN, GLUTEN_FREE
    isSpicy: bool = Field(default=False)
    allergens: List[str] = Field(default=[], sa_column=Column(JSON))
    ingredients: List[str] = Field(default=[], sa_column=Column(JSON))
    prepTimeMinutes: int = Field(default=25)
    imageUrl: Optional[str] = None
    isAvailable: bool = Field(default=True)
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)


class MenuChangeRequest(SQLModel, table=True):
    __tablename__ = "menu_change_requests"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    action: str = Field(default="ADD") # ADD, UPDATE, DELETE
    menuItemId: Optional[str] = Field(default=None, index=True)
    proposedData: Dict[str, Any] = Field(default={}, sa_column=Column(JSON))
    status: str = Field(default="PENDING") # PENDING, APPROVED, REJECTED
    submittedByUserId: Optional[str] = Field(default=None)
    submittedByName: Optional[str] = Field(default="Executive Chef")
    submittedNotes: Optional[str] = None
    adminNotes: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    reviewedAt: Optional[datetime] = None


class GuestFeedback(SQLModel, table=True):
    __tablename__ = "guest_feedbacks"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    eventId: Optional[str] = Field(default=None, index=True)
    eventType: Optional[str] = Field(default="FORM_RESPONSE")
    formId: Optional[str] = Field(default=None, index=True)
    formName: Optional[str] = Field(default="Guest Feedback Form")
    submissionId: Optional[str] = Field(default=None, index=True)
    respondentId: Optional[str] = Field(default=None)
    guestName: Optional[str] = Field(default="Guest")
    guestEmail: Optional[str] = Field(default=None)
    roomNumber: Optional[str] = Field(default=None)
    staffScore: Optional[int] = Field(default=5)
    roomScore: Optional[int] = Field(default=5)
    foodScore: Optional[int] = Field(default=5)
    npsScore: Optional[int] = Field(default=10)
    overallRating: Optional[float] = Field(default=5.0)
    comments: Optional[str] = Field(default=None)
    sentimentLabel: Optional[str] = Field(default="POSITIVE")
    sentimentScore: Optional[float] = Field(default=95.0)
    intentTags: List[str] = Field(default=["STAFF_PRAISE"], sa_column=Column(JSON))
    rawPayload: Dict[str, Any] = Field(default={}, sa_column=Column(JSON))
    createdAt: datetime = Field(default_factory=utcnow)




