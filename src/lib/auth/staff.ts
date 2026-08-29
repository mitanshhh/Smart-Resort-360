import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { RoleName } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import type { StaffUserSession } from '@/types';

export const STAFF_COOKIE_NAME = 'resort_staff_session';
const JWT_SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || 'resort-super-secret-key-360-default-session-signature'
);

export const ROLE_PERMISSIONS: Record<RoleName, string[]> = {
  SUPER_ADMIN: ['*'],
  ADMIN: [
    'ROOM_CREATE', 'ROOM_READ', 'ROOM_UPDATE', 'ROOM_DELETE', 'ROOM_QR_REGENERATE',
    'BOOKING_CREATE', 'BOOKING_READ', 'BOOKING_UPDATE', 'BOOKING_DELETE', 'BOOKING_CHECK_IN', 'BOOKING_CHECK_OUT',
    'GUEST_CREATE', 'GUEST_READ', 'GUEST_UPDATE', 'GUEST_DELETE', 'GUEST_SESSION_REVOKE',
    'REQUEST_READ_ALL', 'REQUEST_UPDATE_STATUS', 'REQUEST_ASSIGN',
    'SESSION_READ_ALL', 'SESSION_REVOKE_ALL',
    'ADMIN_DASHBOARD', 'SETTINGS_READ', 'SETTINGS_UPDATE', 'AUDIT_LOG_READ', 'STAFF_MANAGE'
  ],
  FRONT_DESK: [
    'ROOM_READ', 'ROOM_UPDATE',
    'BOOKING_CREATE', 'BOOKING_READ', 'BOOKING_UPDATE', 'BOOKING_CHECK_IN', 'BOOKING_CHECK_OUT',
    'GUEST_CREATE', 'GUEST_READ', 'GUEST_UPDATE', 'GUEST_SESSION_REVOKE',
    'REQUEST_READ_ALL', 'REQUEST_READ_RECEPTION', 'REQUEST_READ_TRANSPORT', 'REQUEST_UPDATE_STATUS',
    'SESSION_READ_ALL', 'SESSION_REVOKE_ALL'
  ],
  HOUSEKEEPING: [
    'ROOM_READ', 'ROOM_UPDATE',
    'REQUEST_READ_HOUSEKEEPING', 'REQUEST_UPDATE_STATUS'
  ],
  MAINTENANCE: [
    'ROOM_READ', 'ROOM_UPDATE',
    'REQUEST_READ_MAINTENANCE', 'REQUEST_UPDATE_STATUS'
  ],
  RESTAURANT: [
    'REQUEST_READ_ROOM_SERVICE', 'REQUEST_UPDATE_STATUS'
  ],
  SPA: [
    'REQUEST_READ_ALL', 'REQUEST_UPDATE_STATUS'
  ],
  GUEST: []
};

// Demo staff users for instant fallback
export const DEMO_STAFF: StaffUserSession[] = [
  { id: 'usr_admin', email: 'admin@resort.demo', role: 'SUPER_ADMIN', name: 'Super Admin', department: 'Management' },
  { id: 'usr_manager', email: 'manager@resort.demo', role: 'ADMIN', name: 'David Thompson', department: 'Management' },
  { id: 'usr_frontdesk', email: 'frontdesk@resort.demo', role: 'FRONT_DESK', name: 'Maria Rodriguez', department: 'Front Desk', phone: '+1555100001' },
  { id: 'usr_housekeeping', email: 'housekeeping@resort.demo', role: 'HOUSEKEEPING', name: 'James Chen', department: 'Housekeeping', phone: '+1555100002' },
  { id: 'usr_maintenance', email: 'maintenance@resort.demo', role: 'MAINTENANCE', name: 'Robert Kim', department: 'Maintenance', phone: '+1555100003' },
  { id: 'usr_restaurant', email: 'restaurant@resort.demo', role: 'RESTAURANT', name: 'Sofia Garcia', department: 'Restaurant', phone: '+1555100004' },
  { id: 'usr_traveldesk', email: 'traveldesk@resort.demo', role: 'FRONT_DESK', name: 'Vikram Singh', department: 'Travel Desk', phone: '+919876500001' },
  { id: 'usr_spa', email: 'spa@resort.demo', role: 'SPA', name: 'Aisha Patel', department: 'Spa', phone: '+1555100005' },
];

export async function createStaffToken(user: StaffUserSession): Promise<string> {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    department: user.department,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(JWT_SECRET);
}

export async function setStaffSessionCookie(token: string): Promise<void> {
  const cookieStore = cookies();
  cookieStore.set(STAFF_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24, // 24 hours
  });
}

export function clearStaffSessionCookie(): void {
  const cookieStore = cookies();
  cookieStore.set(STAFF_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function validateStaffSession(): Promise<StaffUserSession | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(STAFF_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    if (!payload.sub || !payload.email || !payload.role) {
      return null;
    }

    return {
      id: payload.sub as string,
      email: payload.email as string,
      role: payload.role as RoleName,
      name: (payload.name as string) || 'Staff User',
      department: (payload.department as string) || 'Operations',
    };
  } catch {
    return null;
  }
}

export function hasPermission(role: RoleName, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(permission);
}
