import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { revokeAllSessionsForStay } from '@/lib/session/session';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { prisma } from '@/lib/db/prisma';

export async function POST(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff || (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN' && staff.role !== 'FRONT_DESK')) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Admin or Front Desk role required', undefined, 403),
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const { stayId, roomId } = body;

  let stay = memoryStore.stays.find(s => s.id === stayId);
  if (!stay && roomId) {
    stay = memoryStore.stays.find(s => (s.roomId === roomId || s.roomId === `room_${roomId}`) && s.status === 'ACTIVE');
  }

  if (!stay) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Active stay not found', undefined, 404),
      { status: 404 }
    );
  }

  const nowIso = new Date().toISOString();
  const room = memoryStore.rooms.find(r => r.id === stay!.roomId || r.number === stay!.roomId);
  const booking = memoryStore.bookings.find(b => b.id === stay!.bookingId);
  const guest = memoryStore.guests.find(g => g.id === stay!.guestId);

  // 1. Mark Stay as CHECKED_OUT
  stay.status = 'CHECKED_OUT' as any;
  stay.checkOutAt = nowIso;

  // 2. Mark Booking as CHECKED_OUT
  if (booking) {
    booking.status = 'CHECKED_OUT';
  }

  // 3. Mark Room as CLEANING
  if (room) {
    room.status = 'CLEANING';

    // 4. Automatically dispatch Housekeeping cleaning work order
    const cleaningReqId = `req_clean_${Date.now()}`;
    memoryStore.requests.unshift({
      id: cleaningReqId,
      stayId: stay.id,
      roomId: room.id,
      guestId: stay.guestId,
      type: 'HOUSEKEEPING',
      description: `Room ${room.number}: Post-checkout deep turnover clean and sanitization required`,
      priority: 'HIGH',
      status: 'PENDING',
      source: 'checkout_auto_dispatch',
      createdAt: nowIso,
    });
  }

  // 5. ATOMIC SESSION REVOCATION: Revoke all active sessions for this stay
  const revokedCount = await revokeAllSessionsForStay(stay.id, 'CHECKOUT');

  // 6. Persist to disk
  persistStore();

  // 7. DB Persistence if live Prisma
  try {
    await prisma.$transaction([
      prisma.stay.update({
        where: { id: stay.id },
        data: { status: 'CHECKED_OUT', checkOutAt: new Date(nowIso) },
      }),
      prisma.booking.update({
        where: { id: stay.bookingId },
        data: { status: 'CHECKED_OUT' },
      }),
      ...(room ? [
        prisma.room.update({
          where: { id: room.id },
          data: { status: 'CLEANING' },
        })
      ] : []),
    ]);
  } catch {}

  // 8. Audit logging
  memoryStore.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    actorId: staff.id,
    actorType: 'USER',
    action: 'CHECK_OUT',
    resource: 'Stay',
    resourceId: stay.id,
    timestamp: nowIso,
    result: 'SUCCESS',
    metadata: {
      room: room?.number,
      guest: guest ? `${guest.firstName} ${guest.lastName}` : 'Guest',
      revokedSessions: revokedCount,
    },
  });

  return NextResponse.json(
    successResponse({
      stay,
      revokedSessionsCount: revokedCount,
      roomStatus: room?.status || 'CLEANING',
      message: `Stay ended for Room ${room?.number || 'N/A'}. Housekeeping notified. ${revokedCount} active session(s) revoked.`,
    })
  );
}
