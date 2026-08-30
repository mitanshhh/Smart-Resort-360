import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { bookingCreateSchema, validate, successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';

export async function GET() {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401),
      { status: 401 }
    );
  }

  const enrichedBookings = memoryStore.bookings.map(b => {
    const guest = memoryStore.guests.find(g => g.id === b.guestId);
    const room = memoryStore.rooms.find(r => r.id === b.roomId);
    const stay = memoryStore.stays.find(s => s.bookingId === b.id);
    return {
      ...b,
      guest: guest || { firstName: 'Guest', lastName: '', email: '', phone: '' },
      room: room || { number: '101', type: 'STANDARD', basePrice: 8000, qrIdentifier: 'qr_sec_r101' },
      stays: stay ? [stay] : [],
      guestName: guest ? `${guest.firstName} ${guest.lastName}` : 'Guest',
      guestEmail: guest?.email,
      guestPhone: guest?.phone,
      roomNumber: room?.number || 'N/A',
      roomType: room?.type || 'STANDARD',
      stayId: stay?.id,
      stayStatus: stay?.status,
    };
  });

  return NextResponse.json(successResponse({ bookings: enrichedBookings }));
}

export async function POST(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff || (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN' && staff.role !== 'FRONT_DESK')) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Admin or Front Desk role required', undefined, 403),
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const id = `bkg_${Date.now()}`;
  const room = memoryStore.rooms.find(r => r.id === body.roomId || r.number === body.roomId) || memoryStore.rooms[0];
  const guest = memoryStore.guests.find(g => g.id === body.guestId) || memoryStore.guests[0];

  const checkInDate = body.checkIn || new Date().toISOString();
  const checkOutDate = body.checkOut || new Date(Date.now() + 86400000 * 3).toISOString();

  const newBooking = {
    id,
    guestId: guest.id,
    roomId: room.id,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    status: (body.status || 'RESERVED') as any,
    totalAmount: body.totalAmount || room.basePrice * 3,
    currency: 'INR',
  };

  memoryStore.bookings.unshift(newBooking);

  return NextResponse.json(
    successResponse({
      booking: {
        ...newBooking,
        guestName: `${guest.firstName} ${guest.lastName}`,
        roomNumber: room.number,
      },
    }),
    { status: 201 }
  );
}
