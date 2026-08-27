import { z } from "zod";

/**
 * Common validation schemas
 */

export const phoneSchema = z.string()
  .transform((val) => {
    let clean = val.trim().replace(/[\s\-\(\)\.]/g, '');
    if (!clean.startsWith('+')) {
      if (clean.startsWith('00')) {
        clean = `+${clean.slice(2)}`;
      } else {
        clean = `+${clean.replace(/^0+/, '')}`;
      }
    }
    return clean;
  })
  .refine((val) => /^\+[1-9]\d{5,15}$/.test(val), {
    message: "Invalid phone number format. Must contain valid country code and digits.",
  });

// Email
export const emailSchema = z.string().email("Invalid email address");

// OTP (6 digits)
export const otpSchema = z.string().regex(/^\d{6}$/, "OTP must be 6 digits");

// UUID / CUID
export const idSchema = z.string().cuid("Invalid ID format");

// Pagination
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

// Date range
export const dateRangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
}).refine(data => !data.from || !data.to || data.from <= data.to, {
  message: "From date must be before to date",
  path: ["from"],
});

/**
 * Auth schemas
 */
export const requestOtpSchema = z.object({
  phone: phoneSchema,
  roomCode: z.string().min(1).optional(), // From QR code
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  otp: otpSchema,
  roomCode: z.string().min(1), // Required from QR
});

/**
 * Room schemas
 */
export const roomCreateSchema = z.object({
  number: z.string().min(1).max(20),
  floor: z.number().int().positive(),
  type: z.enum(["STANDARD", "DELUXE", "SUITE", "PRESIDENTIAL", "VILLA"]),
  capacity: z.number().int().positive().max(10),
  amenities: z.array(z.string()).default([]),
  basePrice: z.number().nonnegative().optional(),
  description: z.string().optional(),
  images: z.array(z.string().url()).default([]),
});

export const roomUpdateSchema = roomCreateSchema.partial();

export const roomIdParamSchema = z.object({
  id: idSchema,
});

/**
 * Booking schemas
 */
export const bookingCreateSchema = z.object({
  guestId: idSchema,
  roomId: idSchema,
  checkIn: z.coerce.date(),
  checkOut: z.coerce.date(),
  totalAmount: z.number().nonnegative().optional(),
  currency: z.string().length(3).default("USD"),
  source: z.string().optional(),
  notes: z.string().optional(),
}).refine(data => data.checkIn < data.checkOut, {
  message: "Check-in must be before check-out",
  path: ["checkOut"],
});

export const checkInSchema = z.object({
  bookingId: idSchema,
  actualCheckIn: z.coerce.date().optional(),
});

export const checkOutSchema = z.object({
  stayId: idSchema,
  actualCheckOut: z.coerce.date().optional(),
});

/**
 * Guest schemas
 */
export const guestCreateSchema = z.object({
  email: emailSchema,
  phone: phoneSchema,
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  nationality: z.string().max(100).optional(),
  idDocument: z.string().max(100).optional(),
  dateOfBirth: z.coerce.date().optional(),
  preferences: z.record(z.unknown()).optional(),
});

export const guestUpdateSchema = guestCreateSchema.partial();

/**
 * Service Request schemas
 */
export const serviceRequestCreateSchema = z.object({
  type: z.enum(["HOUSEKEEPING", "MAINTENANCE", "ROOM_SERVICE", "RECEPTION", "TRANSPORT", "OTHER"]),
  description: z.string().min(1).max(1000),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  idempotencyKey: z.string().uuid().optional(),
});

export const serviceRequestUpdateSchema = z.object({
  status: z.enum(["PENDING", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional(),
  assignedStaffId: idSchema.optional(),
  cancelledReason: z.string().max(500).optional(),
});

export const serviceRequestIdParamSchema = z.object({
  id: idSchema,
});

/**
 * Chat schemas
 */
export const chatMessageSchema = z.object({
  conversationId: idSchema.optional(),
  message: z.string().min(1).max(4000),
  stream: z.boolean().default(true),
});

export const conversationIdParamSchema = z.object({
  id: idSchema,
});

/**
 * Admin schemas
 */
export const sessionRevokeSchema = z.object({
  reason: z.enum(["CHECKOUT", "SECURITY", "EXPIRED", "ADMIN", "MAX_SESSIONS_EXCEEDED"]).default("ADMIN"),
});

export const auditLogQuerySchema = paginationSchema.merge(
  z.object({
    action: z.string().optional(),
    actorType: z.enum(["USER", "GUEST", "SYSTEM"]).optional(),
    resource: z.string().optional(),
    result: z.enum(["SUCCESS", "FAILURE"]).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
);

/**
 * Settings schemas
 */
export const settingUpdateSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.string(),
  description: z.string().optional(),
});

/**
 * Validation helper
 */
export function validate<T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; errors: z.ZodIssue[] } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, errors: result.error.issues };
}

/**
 * API response helpers
 */
export function successResponse<T>(data: T, meta?: Record<string, unknown>) {
  return { success: true, data, meta };
}

export function errorResponse(code: string, message: string, details?: Record<string, unknown>, statusCode = 400) {
  return {
    success: false,
    error: { code, message, details },
    statusCode,
  };
}
