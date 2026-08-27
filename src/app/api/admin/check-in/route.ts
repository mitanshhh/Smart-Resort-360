import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';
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
  const { bookingId } = body;

  const booking = memoryStore.bookings.find(b => b.id === bookingId);
  if (!booking) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Booking not found', undefined, 404),
      { status: 404 }
    );
  }

  const room = memoryStore.rooms.find(r => r.id === booking.roomId);
  const guest = memoryStore.guests.find(g => g.id === booking.guestId);
  const nowIso = new Date().toISOString();

  booking.status = 'CHECKED_IN';
  if (room) room.status = 'OCCUPIED';

  let stay = memoryStore.stays.find(s => s.bookingId === booking.id);
  if (!stay) {
    stay = {
      id: `sty_${Date.now()}`,
      bookingId: booking.id,
      roomId: booking.roomId,
      guestId: booking.guestId,
      checkInAt: nowIso,
      checkOutAt: booking.checkOut,
      status: 'ACTIVE',
      adults: 2,
      children: 0,
    };
    memoryStore.stays.push(stay);
  } else {
    stay.status = 'ACTIVE';
    stay.checkInAt = nowIso;
  }

  memoryStore.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    actorId: staff.id,
    actorType: 'USER',
    action: 'CHECK_IN',
    resource: 'Stay',
    resourceId: stay.id,
    timestamp: nowIso,
    result: 'SUCCESS',
    metadata: { guest: guest ? `${guest.firstName} ${guest.lastName}` : 'Guest', room: room?.number },
  });

  return NextResponse.json(
    successResponse({
      stay,
      room,
      guest,
      message: `Checked in successfully into Room ${room?.number || 'N/A'}`,
    })
  );
}
