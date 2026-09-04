from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import enum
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
    __tablename__ = "User"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    email: str = Field(unique=True, index=True)
    passwordHash: str
    role: RoleName = Field(default=RoleName.GUEST)
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class StaffProfile(SQLModel, table=True):
    __tablename__ = "StaffProfile"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    userId: str = Field(unique=True, index=True, foreign_key="User.id")
    name: str
    department: str
    phone: Optional[str] = None
    avatarUrl: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class UserSession(SQLModel, table=True):
    __tablename__ = "UserSession"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    userId: str = Field(index=True, foreign_key="User.id")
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
    __tablename__ = "Guest"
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
    __tablename__ = "Room"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    number: str = Field(unique=True, index=True)
    floor: int
    type: RoomType
    capacity: int
    amenities: List[str] = Field(default=[], sa_column=Column(ARRAY(String)))
    basePrice: float = Field(default=0.0)
    currency: str = Field(default="INR")
    qrIdentifier: str = Field(unique=True, index=True, default_factory=generate_cuid)
    qrCodeUrl: str
    status: RoomStatus = Field(default=RoomStatus.AVAILABLE)
    description: Optional[str] = None
    images: List[str] = Field(default=[], sa_column=Column(ARRAY(String)))
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class Booking(SQLModel, table=True):
    __tablename__ = "Booking"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    guestId: str = Field(index=True, foreign_key="Guest.id")
    roomId: str = Field(index=True, foreign_key="Room.id")
    checkIn: datetime
    checkOut: datetime
    status: BookingStatus = Field(default=BookingStatus.RESERVED)
    totalAmount: float = Field(default=0.0)
    currency: str = Field(default="INR")
    source: Optional[str] = None
    notes: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class Stay(SQLModel, table=True):
    __tablename__ = "Stay"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    bookingId: str = Field(unique=True, index=True, foreign_key="Booking.id")
    roomId: str = Field(index=True, foreign_key="Room.id")
    guestId: str = Field(index=True, foreign_key="Guest.id")
    checkInAt: Optional[datetime] = None
    checkOutAt: Optional[datetime] = None
    status: StayStatus = Field(default=StayStatus.RESERVED)
    adults: int = Field(default=1)
    children: int = Field(default=0)
    specialRequests: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class GuestSession(SQLModel, table=True):
    __tablename__ = "GuestSession"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    stayId: str = Field(index=True, foreign_key="Stay.id")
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
    __tablename__ = "ServiceRequest"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    stayId: str = Field(index=True, foreign_key="Stay.id")
    roomId: str = Field(index=True, foreign_key="Room.id")
    guestId: str = Field(index=True, foreign_key="Guest.id")
    type: ServiceRequestType
    description: str
    priority: Priority = Field(default=Priority.NORMAL)
    status: ServiceRequestStatus = Field(default=ServiceRequestStatus.PENDING)
    assignedStaffId: Optional[str] = Field(default=None, index=True, foreign_key="User.id")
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
    __tablename__ = "ChatConversation"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    sessionId: str = Field(index=True, foreign_key="GuestSession.id")
    stayId: str = Field(index=True, foreign_key="Stay.id")
    title: Optional[str] = None
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class ChatMessage(SQLModel, table=True):
    __tablename__ = "ChatMessage"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    conversationId: str = Field(index=True, foreign_key="ChatConversation.id")
    role: MessageRole
    content: str
    toolCalls: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))
    toolResults: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))
    tokenCount: Optional[int] = None
    createdAt: datetime = Field(default_factory=utcnow)

class AuditLog(SQLModel, table=True):
    __tablename__ = "AuditLog"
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
    __tablename__ = "ResortSettings"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    key: str = Field(unique=True, index=True)
    value: str
    description: Optional[str] = None
    updatedAt: datetime = Field(default_factory=utcnow)

class InventoryItem(SQLModel, table=True):
    __tablename__ = "InventoryItem"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    name: str
    category: InventoryCategory
    currentStock: float
    unit: str
    unitCostINR: float
    batchNumber: str
    batchExpiryDate: datetime
    dailyUsagePerGuest: float
    supplierLeadTimeDays: int
    minSafetyStock: float
    menuDishNames: List[str] = Field(default=[], sa_column=Column(JSON))
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)

class StaffShiftSchedule(SQLModel, table=True):
    __tablename__ = "StaffShiftSchedule"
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
    __tablename__ = "RevenueRateSnapshot"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    date: datetime
    roomType: RoomType
    basePrice: float
    recommendedPrice: float
    demandScore: float
    projectedOccupancy: int
    applied: bool = Field(default=False)
    appliedAt: Optional[datetime] = None
    createdAt: datetime = Field(default_factory=utcnow)

class ModelTrainingLog(SQLModel, table=True):
    __tablename__ = "ModelTrainingLog"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    modelName: str
    version: str
    trainedAt: datetime = Field(default_factory=utcnow)
    sampleSize: int
    accuracyScore: float
    weightsJson: Dict[str, Any] = Field(sa_column=Column(JSON))
    trigger: str
    createdAt: datetime = Field(default_factory=utcnow)

class GuestSurvey(SQLModel, table=True):
    __tablename__ = "GuestSurvey"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    stayId: str = Field(index=True, foreign_key="Stay.id")
    guestId: Optional[str] = Field(default=None, index=True, foreign_key="Guest.id")
    roomId: Optional[str] = Field(default=None, index=True, foreign_key="Room.id")
    # Ratings (1-5)
    overallRating: int = Field(default=5)
    roomCleanliness: int = Field(default=5)
    staffHelpfulness: int = Field(default=5)
    foodQuality: Optional[int] = Field(default=None)
    valueForMoney: int = Field(default=5)
    categoryRatings: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))
    itemFeedback: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))
    # Free text
    highlights: Optional[str] = None
    improvements: Optional[str] = None
    wouldRecommend: bool = Field(default=True)
    # Computed / Analyzed
    sentimentScore: Optional[float] = None
    sentimentLabel: Optional[str] = None
    tipAmount: Optional[float] = Field(default=0.0)
    createdAt: datetime = Field(default_factory=utcnow)

class GuestBill(SQLModel, table=True):
    __tablename__ = "GuestBill"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    stayId: str = Field(unique=True, index=True, foreign_key="Stay.id")
    bookingId: Optional[str] = Field(default=None, index=True, foreign_key="Booking.id")
    guestId: Optional[str] = Field(default=None, index=True, foreign_key="Guest.id")
    roomId: Optional[str] = Field(default=None, index=True, foreign_key="Room.id")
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
    __tablename__ = "ResortFeature"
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

class SurveyQuestion(SQLModel, table=True):
    __tablename__ = "SurveyQuestion"
    id: str = Field(default_factory=generate_cuid, primary_key=True)
    categoryKey: str = Field(index=True)
    label: str
    description: str
    icon: str = Field(default="✨")
    isDynamic: bool = Field(default=False)
    requiredService: Optional[str] = Field(default=None)
    minRating: int = Field(default=1)
    maxRating: int = Field(default=5)
    sortOrder: int = Field(default=0)
    isActive: bool = Field(default=True)
    createdAt: datetime = Field(default_factory=utcnow)
    updatedAt: datetime = Field(default_factory=utcnow)


