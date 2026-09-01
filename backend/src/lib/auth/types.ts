/**
 * Authentication related types
 */

export interface OtpProvider {
  send(phone: string, otp: string): Promise<void>;
  verify(phone: string, otp: string): Promise<boolean>;
}

export interface SessionContext {
  session: {
    id: string;
    stayId: string;
    status: string;
    expiresAt: Date;
    deviceId?: string;
  };
  stay: {
    id: string;
    roomId: string;
    guestId: string;
    status: string;
    room: {
      id: string;
      number: string;
      type: string;
      floor: number;
    };
    guest: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
    };
    booking: {
      id: string;
      checkIn: Date;
      checkOut: Date;
      status: string;
    };
  };
}

export interface AuthError {
  code: string;
  message: string;
  statusCode: number;
}

export const AUTH_ERRORS = {
  SESSION_MISSING: { code: 'SESSION_MISSING', message: 'Authentication required', statusCode: 401 },
  SESSION_INVALID: { code: 'SESSION_INVALID', message: 'Invalid session', statusCode: 401 },
  SESSION_REVOKED: { code: 'SESSION_REVOKED', message: 'Your stay has ended', statusCode: 401 },
  SESSION_EXPIRED: { code: 'SESSION_EXPIRED', message: 'Session expired', statusCode: 401 },
  STAY_INACTIVE: { code: 'STAY_INACTIVE', message: 'Stay is not active', statusCode: 403 },
  BOOKING_INVALID: { code: 'BOOKING_INVALID', message: 'Booking is not valid', statusCode: 403 },
  ROOM_INVALID: { code: 'ROOM_INVALID', message: 'Room is not available', statusCode: 403 },
  OTP_EXPIRED: { code: 'OTP_EXPIRED', message: 'OTP has expired', statusCode: 400 },
  OTP_INVALID: { code: 'OTP_INVALID', message: 'Invalid OTP', statusCode: 400 },
  OTP_RATE_LIMITED: { code: 'OTP_RATE_LIMITED', message: 'Too many requests', statusCode: 429 },
  FORBIDDEN: { code: 'FORBIDDEN', message: 'Insufficient permissions', statusCode: 403 },
} as const;

export type AuthErrorCode = keyof typeof AUTH_ERRORS;
