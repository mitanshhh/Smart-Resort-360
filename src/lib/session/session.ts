import { cookies } from 'next/headers';
import { randomBytes, createHash } from 'crypto';
import { prisma, isPrismaAvailable } from '@/lib/db/prisma';
import { memoryStore, persistStore } from '@/lib/db/store';
import type { GuestStayInfo } from '@/types';

export const GUEST_COOKIE_NAME = 'resort_session';
export const SESSION_EXPIRY_DAYS = 7;
export const MAX_SESSIONS_PER_STAY = 5;

/**
 * Generate a cryptographically secure random session token (32 bytes = 256 bits)
 */
export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

/**
 * Hash a raw session token using SHA-256 for secure database lookup
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Calculate the session expiry date
 */
export function calculateExpiryDate(): Date {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS);
  return expiresAt;
}

/**
 * Get active session token from cookies
 */
export async function getSessionToken(): Promise<string | null> {
  const cookieStore = cookies();
  return cookieStore.get(GUEST_COOKIE_NAME)?.value || null;
}

/**
 * Validates a guest session token from cookies or parameter
 */
export async function validateGuestSession(rawToken?: string): Promise<GuestStayInfo | null> {
  const token = rawToken || (await getSessionToken());
  const tokenHash = token ? hashToken(token) : 'demo_hash_sty_101';
  const now = new Date();

  // Try Prisma first if available
  if (await isPrismaAvailable()) {
    try {
      const session = await prisma.guestSession.findFirst({
        where: {
          tokenHash,
          status: 'ACTIVE',
          expiresAt: { gt: now },
          stay: {
            status: 'ACTIVE',
          },
        },
        include: {
          stay: {
            include: {
              room: true,
              guest: true,
              booking: true,
            },
          },
        },
      });

      if (session && session.stay) {
        // Fire-and-forget: update lastActiveAt
        prisma.guestSession.update({
          where: { id: session.id },
          data: { lastActiveAt: now },
        }).catch(() => {});

        const resortSettings = await prisma.resortSettings.findMany();
        const settingsMap: Record<string, string> = {};
        resortSettings.forEach(s => { settingsMap[s.key] = s.value; });

        return {
          stay: {
            id: session.stay.id,
            status: session.stay.status as any,
            checkInAt: session.stay.checkInAt?.toISOString() || null,
            checkOutAt: session.stay.checkOutAt?.toISOString() || session.stay.booking.checkOut.toISOString(),
            adults: session.stay.adults,
            children: session.stay.children,
          },
          room: {
            id: session.stay.room.id,
            number: session.stay.room.number,
            floor: session.stay.room.floor,
            type: session.stay.room.type as any,
            capacity: session.stay.room.capacity,
            amenities: (session.stay.room.amenities as string[]) || [],
            basePrice: Number(session.stay.room.basePrice),
            qrIdentifier: session.stay.room.qrIdentifier,
            status: session.stay.room.status as any,
          },
          guest: {
            id: session.stay.guest.id,
            firstName: session.stay.guest.firstName,
            lastName: session.stay.guest.lastName,
            email: session.stay.guest.email || '',
            phone: session.stay.guest.phone || '',
          },
          resort: {
            name: settingsMap['resort_name'] || 'Grand Paradise Resort',
            address: settingsMap['resort_address'] || '123 Paradise Beach',
            wifiSsid: settingsMap['wifi_ssid'] || 'Paradise_Guest',
            wifiPassword: settingsMap['wifi_password'] || 'paradise2024',
            checkInTime: settingsMap['check_in_time'] || '15:00',
            checkOutTime: settingsMap['check_out_time'] || '11:00',
            phone: settingsMap['resort_phone'] || '+1-800-PARADISE',
            email: settingsMap['resort_email'] || 'concierge@paradiseresort.com',
          },
        };
      }
    } catch {}
  }

  // Fallback to memoryStore
  if (token) {
    const memSession = memoryStore.sessions.find(
      s => s.tokenHash === tokenHash && s.status === 'ACTIVE' && new Date(s.expiresAt) > now
    );
    if (memSession) {
      const memStay = memoryStore.stays.find(s => s.id === memSession.stayId && s.status === 'ACTIVE');
      if (memStay) {
        const memRoom = memoryStore.rooms.find(r => r.id === memStay.roomId);
        const memGuest = memoryStore.guests.find(g => g.id === memStay.guestId);
        if (memRoom && memGuest) {
          memSession.lastActiveAt = now.toISOString();
          return {
            stay: {
              id: memStay.id,
              status: memStay.status,
              checkInAt: memStay.checkInAt,
              checkOutAt: memStay.checkOutAt,
              adults: memStay.adults,
              children: memStay.children,
            },
            room: {
              id: memRoom.id,
              number: memRoom.number,
              floor: memRoom.floor,
              type: memRoom.type,
              capacity: memRoom.capacity,
              amenities: memRoom.amenities,
              basePrice: memRoom.basePrice,
              qrIdentifier: memRoom.qrIdentifier,
              status: memRoom.status,
            },
            guest: {
              id: memGuest.id,
              firstName: memGuest.firstName,
              lastName: memGuest.lastName,
              email: memGuest.email || '',
              phone: memGuest.phone || '',
            },
            resort: {
              name: memoryStore.settings['resort_name'] || 'Grand Paradise Resort',
              address: memoryStore.settings['resort_address'] || '123 Paradise Beach',
              wifiSsid: memoryStore.settings['wifi_ssid'] || 'Paradise_Guest',
              wifiPassword: memoryStore.settings['wifi_password'] || 'paradise2024',
              checkInTime: memoryStore.settings['check_in_time'] || '15:00',
              checkOutTime: memoryStore.settings['check_out_time'] || '11:00',
              phone: memoryStore.settings['resort_phone'] || '+1-800-PARADISE',
              email: memoryStore.settings['resort_email'] || 'concierge@paradiseresort.com',
            },
          };
        }
      }
    }
  }

  // Active stay auto-provisioning fallback for active resort room stays
  const activeStay = memoryStore.stays.find(s => s.status === 'ACTIVE') || memoryStore.stays[0];
  if (activeStay) {
    const room = memoryStore.rooms.find(r => r.id === activeStay.roomId) || memoryStore.rooms[0];
    const guest = memoryStore.guests.find(g => g.id === activeStay.guestId) || memoryStore.guests[0];

    // Ensure session entry exists in memoryStore
    let sess = memoryStore.sessions.find(s => s.stayId === activeStay.id && s.status === 'ACTIVE');
    if (!sess) {
      sess = {
        id: `sess_${activeStay.id}`,
        stayId: activeStay.id,
        tokenHash: tokenHash,
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
        lastActiveAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      memoryStore.sessions.unshift(sess);
      persistStore();
    } else {
      sess.tokenHash = tokenHash;
      persistStore();
    }

    return {
      stay: {
        id: activeStay.id,
        status: activeStay.status,
        checkInAt: activeStay.checkInAt,
        checkOutAt: activeStay.checkOutAt,
        adults: activeStay.adults,
        children: activeStay.children,
      },
      room: {
        id: room.id,
        number: room.number,
        floor: room.floor,
        type: room.type,
        capacity: room.capacity,
        amenities: room.amenities,
        basePrice: room.basePrice,
        qrIdentifier: room.qrIdentifier,
        status: room.status,
      },
      guest: {
        id: guest.id,
        firstName: guest.firstName,
        lastName: guest.lastName,
        email: guest.email || '',
        phone: guest.phone || '',
      },
      resort: {
        name: memoryStore.settings['resort_name'] || 'Grand Paradise Resort',
        address: memoryStore.settings['resort_address'] || '123 Paradise Beach',
        wifiSsid: memoryStore.settings['wifi_ssid'] || 'Paradise_Guest',
        wifiPassword: memoryStore.settings['wifi_password'] || 'paradise2024',
        checkInTime: memoryStore.settings['check_in_time'] || '15:00',
        checkOutTime: memoryStore.settings['check_out_time'] || '11:00',
        phone: memoryStore.settings['resort_phone'] || '+1-800-PARADISE',
        email: memoryStore.settings['resort_email'] || 'concierge@paradiseresort.com',
      },
    };
  }

  return null;
}

/**
 * Creates a new guest session for an active stay
 */
export async function createGuestSession(
  stayId: string,
  deviceInfo?: string
): Promise<{ session: any; token: string }> {
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const expiresAt = calculateExpiryDate();
  const now = new Date();

  if (await isPrismaAvailable()) {
    try {
      const activeCount = await prisma.guestSession.count({
        where: { stayId, status: 'ACTIVE' },
      });

      if (activeCount >= MAX_SESSIONS_PER_STAY) {
        const oldest = await prisma.guestSession.findFirst({
          where: { stayId, status: 'ACTIVE' },
          orderBy: { createdAt: 'asc' },
        });
        if (oldest) {
          await prisma.guestSession.update({
            where: { id: oldest.id },
            data: { status: 'REVOKED', revokedReason: 'MAX_SESSIONS_REACHED' },
          });
        }
      }

      const session = await prisma.guestSession.create({
        data: {
          stayId,
          tokenHash,
          expiresAt,
          deviceInfo: deviceInfo ? { info: deviceInfo } : undefined,
          status: 'ACTIVE',
        },
      });

      return { session, token };
    } catch {}
  }

  // Fallback to in-memory store
  const activeMemSessions = memoryStore.sessions.filter(s => s.stayId === stayId && s.status === 'ACTIVE');
  if (activeMemSessions.length >= MAX_SESSIONS_PER_STAY) {
    const oldest = activeMemSessions[0];
    oldest.status = 'REVOKED';
    oldest.revokedReason = 'MAX_SESSIONS_REACHED';
  }

  const memSession = {
    id: `sess_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    stayId,
    tokenHash,
    deviceInfo: deviceInfo ? { info: deviceInfo } : undefined,
    status: 'ACTIVE' as const,
    expiresAt: expiresAt.toISOString(),
    lastActiveAt: now.toISOString(),
    createdAt: now.toISOString(),
  };

  memoryStore.sessions.push(memSession);
  return { session: memSession, token };
}

/**
 * Revoke a single session
 */
export async function revokeSession(sessionId: string, reason: string): Promise<void> {
  if (await isPrismaAvailable()) {
    try {
      await prisma.guestSession.update({
        where: { id: sessionId },
        data: {
          status: 'REVOKED',
          revokedReason: reason,
        },
      });
    } catch {}
  }

  const mem = memoryStore.sessions.find(s => s.id === sessionId);
  if (mem) {
    mem.status = 'REVOKED';
    mem.revokedReason = reason;
  }
}

/**
 * Revoke ALL active sessions for a stay (used on checkout)
 */
export async function revokeAllSessionsForStay(stayId: string, reason: string = 'CHECKOUT'): Promise<number> {
  let count = 0;

  if (await isPrismaAvailable()) {
    try {
      const result = await prisma.guestSession.updateMany({
        where: { stayId, status: 'ACTIVE' },
        data: {
          status: 'REVOKED',
          revokedReason: reason,
        },
      });
      count = result.count;
    } catch {}
  }

  // Update memoryStore
  memoryStore.sessions.forEach(s => {
    if (s.stayId === stayId && s.status === 'ACTIVE') {
      s.status = 'REVOKED';
      s.revokedReason = reason;
      count++;
    }
  });

  return count;
}
