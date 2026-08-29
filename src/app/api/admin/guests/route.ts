import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { isPrismaAvailable, prisma } from '@/lib/db/prisma';
import { getOtpProvider, generateOtp } from '@/lib/auth/auth';

export async function GET() {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401),
      { status: 401 }
    );
  }

  const enrichedGuests = memoryStore.guests.map(g => {
    const stays = memoryStore.stays.filter(s => s.guestId === g.id);
    const activeStay = stays.find(s => s.status === 'ACTIVE');
    const room = activeStay ? memoryStore.rooms.find(r => r.id === activeStay.roomId || r.number === activeStay.roomId) : null;
    return {
      ...g,
      totalStays: stays.length,
      currentRoom: room?.number || null,
      activeStayId: activeStay?.id || null,
      qrIdentifier: room?.qrIdentifier || null,
      qrCodeUrl: room ? `/r/${room.qrIdentifier}` : null,
    };
  });

  return NextResponse.json(successResponse({ guests: enrichedGuests }));
}

export async function POST(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401),
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const { firstName, lastName, email, phone, nationality, roomNumber, checkInDate, checkOutDate } = body;

  if (!firstName || !phone) {
    return NextResponse.json(
      errorResponse('VALIDATION_ERROR', 'First name and phone number are required', undefined, 400),
      { status: 400 }
    );
  }

  const cleanPhone = phone.trim().replace(/[\s\-\(\)]/g, '');
  const normalizedPhone = cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`;

  let existingGuest = memoryStore.guests.find(g => {
    const gClean = (g.phone || '').replace(/[\s\-\(\)]/g, '');
    return gClean === cleanPhone || gClean === normalizedPhone;
  });

  let guestRecord: any;

  if (existingGuest) {
    existingGuest.firstName = firstName;
    if (lastName) existingGuest.lastName = lastName;
    if (email) existingGuest.email = email;
    if (nationality) existingGuest.nationality = nationality;
    existingGuest.phone = normalizedPhone;
    guestRecord = existingGuest;
  } else {
    const id = `gst_${Date.now()}`;
    guestRecord = {
      id,
      email: email || `guest_${normalizedPhone.replace(/\D/g, '')}@resort.demo`,
      phone: normalizedPhone,
      firstName,
      lastName: lastName || '',
      nationality: nationality || 'USA',
    };
    memoryStore.guests.unshift(guestRecord);
  }

  // If room number provided, automatically create a booking and active stay!
  let activeStay: any = null;
  let assignedRoom: any = null;

  if (roomNumber) {
    const room = memoryStore.rooms.find(r => r.number === roomNumber || r.id === roomNumber);
    if (room) {
      assignedRoom = room;
      const now = new Date();
      const checkInIso = checkInDate ? new Date(checkInDate).toISOString() : now.toISOString();
      const checkOutIso = checkOutDate ? new Date(checkOutDate).toISOString() : new Date(now.getTime() + 3 * 86400000).toISOString();
      const nights = Math.max(1, Math.ceil((new Date(checkOutIso).getTime() - new Date(checkInIso).getTime()) / 86400000));

      const bookingId = `bkg_${Date.now()}`;
      const stayId = `sty_${Date.now()}`;

      // Check if room already has an active stay
      const existingStay = memoryStore.stays.find(
        s => (s.roomId === room.id || s.roomId === room.number) && s.status === 'ACTIVE'
      );

      if (existingStay) {
        existingStay.guestId = guestRecord.id;
        existingStay.checkInAt = checkInIso;
        existingStay.checkOutAt = checkOutIso;
        activeStay = existingStay;
      } else {
        memoryStore.bookings.unshift({
          id: bookingId,
          guestId: guestRecord.id,
          roomId: room.id,
          checkIn: checkInIso,
          checkOut: checkOutIso,
          status: 'CHECKED_IN',
          totalAmount: room.basePrice * nights,
          currency: 'INR',
        });

        activeStay = {
          id: stayId,
          bookingId,
          roomId: room.id,
          guestId: guestRecord.id,
          checkInAt: checkInIso,
          checkOutAt: checkOutIso,
          status: 'ACTIVE' as const,
          adults: 2,
          children: 0,
        };
        memoryStore.stays.unshift(activeStay);
      }

      room.status = 'OCCUPIED';

      // Automatically dispatch initial OTP to guest's phone number!
      try {
        const otp = generateOtp();
        const otpProvider = getOtpProvider();
        await otpProvider.send(normalizedPhone, otp);
      } catch (e) {
        console.error('Auto OTP Dispatch Error:', e);
      }
    }
  }

  // Persist store to disk
  persistStore();

  return NextResponse.json(
    successResponse({ 
      guest: {
        ...guestRecord,
        currentRoom: roomNumber || null,
        activeStayId: activeStay?.id || null,
      },
      room: assignedRoom ? {
        id: assignedRoom.id,
        number: assignedRoom.number,
        type: assignedRoom.type,
        qrIdentifier: assignedRoom.qrIdentifier,
        qrCodeUrl: `/r/${assignedRoom.qrIdentifier}`,
        maskedUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/r/${assignedRoom.qrIdentifier}`,
      } : null,
    }), 
    { status: 201 }
  );
}
