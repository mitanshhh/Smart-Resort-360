import { NextRequest, NextResponse } from 'next/server';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { getOtpProvider } from '@/lib/auth/auth';
import { createGuestSession } from '@/lib/session/session';
import { isPrismaAvailable, prisma } from '@/lib/db/prisma';
import { memoryStore, findRoomByCodeOrQr, persistStore } from '@/lib/db/store';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    let { phone, otp, roomCode } = body;

    if (!otp || (!phone && !roomCode)) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'OTP and room code or phone number are required', undefined, 400),
        { status: 400 }
      );
    }

    // 1. Resolve room
    let roomRecord = findRoomByCodeOrQr(roomCode);
    if (!roomRecord) {
      roomRecord = memoryStore.rooms.find(
        r => r.id === roomCode || r.number === roomCode || r.qrIdentifier === roomCode || (roomCode && roomCode.includes(r.number))
      );
    }
    let activeStay: any = null;
    let guestRecord: any = null;
    const now = new Date();

    if (await isPrismaAvailable()) {
      try {
        const dbRoom = await prisma.room.findFirst({
          where: {
            OR: [
              { qrIdentifier: roomCode },
              { number: roomCode },
              { id: roomCode }
            ]
          },
          include: {
            stays: {
              where: { status: 'ACTIVE' },
              include: { guest: true, room: true, booking: true }
            }
          }
        });

        if (dbRoom) {
          roomRecord = {
            id: dbRoom.id,
            number: dbRoom.number,
            floor: dbRoom.floor,
            type: dbRoom.type as any,
            capacity: dbRoom.capacity,
            amenities: dbRoom.amenities,
            basePrice: Number(dbRoom.basePrice),
            currency: dbRoom.currency,
            qrIdentifier: dbRoom.qrIdentifier,
            qrCodeUrl: dbRoom.qrCodeUrl,
            status: dbRoom.status as any,
            description: dbRoom.description || '',
          };

          if (dbRoom.stays.length > 0) {
            activeStay = dbRoom.stays[0];
            guestRecord = activeStay.guest;
          }
        }
      } catch {}
    }

    if (!roomRecord) {
      roomRecord = memoryStore.rooms[0];
    }

    // 2. Resolve active stay and guest from memoryStore if not already found
    if (!activeStay) {
      activeStay = memoryStore.stays.find(
        s =>
          (s.roomId === roomRecord?.id ||
            s.roomId === roomRecord?.number ||
            s.roomId === `room_${roomRecord?.number}` ||
            (roomRecord && s.roomId.endsWith(roomRecord.number))) &&
          s.status === 'ACTIVE'
      );
      if (activeStay) {
        guestRecord = memoryStore.guests.find(g => g.id === activeStay.guestId);
      }
    }

    // Determine target phone to verify
    if (!phone && guestRecord) {
      phone = guestRecord.phone;
    }

    if (!phone) {
      return NextResponse.json(
        errorResponse('NO_ACTIVE_GUEST', 'No registered guest found for this room. Please contact Front Desk.', undefined, 404),
        { status: 404 }
      );
    }

    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    const normalizedPhone = cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`;

    // Verify OTP
    const otpProvider = getOtpProvider();
    const isValidOtp = await otpProvider.verify(normalizedPhone, otp);
    if (!isValidOtp) {
      return NextResponse.json(
        errorResponse('OTP_INVALID', 'The verification code entered is invalid or expired', undefined, 400),
        { status: 400 }
      );
    }

    // If still no active stay exists (e.g. walk-in activation), create one
    if (!activeStay) {
      let guest = memoryStore.guests.find(g => {
        const gClean = (g.phone || '').replace(/[\s\-\(\)]/g, '');
        return gClean === cleanPhone || gClean === normalizedPhone;
      });

      if (!guest) {
        guest = {
          id: `gst_${Date.now()}`,
          firstName: 'Guest',
          lastName: cleanPhone.slice(-4) || 'User',
          email: `guest_${cleanPhone.replace(/\D/g, '')}@resort.demo`,
          phone: normalizedPhone,
          nationality: 'Global',
        };
        memoryStore.guests.push(guest);
      }

      guestRecord = guest;

      const bookingId = `bkg_${Date.now()}`;
      const stayId = `sty_${Date.now()}`;

      memoryStore.bookings.push({
        id: bookingId,
        guestId: guestRecord.id,
        roomId: roomRecord.id,
        checkIn: now.toISOString(),
        checkOut: new Date(now.getTime() + 5 * 86400000).toISOString(),
        status: 'CHECKED_IN',
        totalAmount: roomRecord.basePrice * 5,
        currency: 'INR'
      });

      activeStay = {
        id: stayId,
        bookingId,
        roomId: roomRecord.id,
        guestId: guestRecord.id,
        checkInAt: now.toISOString(),
        checkOutAt: new Date(now.getTime() + 5 * 86400000).toISOString(),
        status: 'ACTIVE',
        adults: 2,
        children: 0,
      };
      memoryStore.stays.push(activeStay);
      roomRecord.status = 'OCCUPIED';
    }

    // Persist store to disk
    persistStore();

    const { session, token } = await createGuestSession(
      activeStay.id,
      request.headers.get('x-device-id') || request.headers.get('user-agent') || 'guest_device'
    );

    const response = NextResponse.json(
      successResponse({
        token, // Included for header-based multi-tab session testing
        session: {
          id: session.id,
          status: session.status,
          expiresAt: session.expiresAt
        },
        stay: {
          id: activeStay.id,
          roomNumber: roomRecord.number,
          roomType: roomRecord.type,
          checkOut: activeStay.checkOutAt
        },
        guest: {
          id: guestRecord?.id,
          firstName: guestRecord?.firstName || 'Guest',
          lastName: guestRecord?.lastName || '',
          phone: guestRecord?.phone || normalizedPhone,
          email: guestRecord?.email
        }
      }),
      { status: 200 }
    );

    // Set cookie on response object
    response.cookies.set('resort_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: any) {
    console.error('Verify OTP Error:', error);
    return NextResponse.json(
      errorResponse('INTERNAL_ERROR', error.message || 'Failed to verify OTP', undefined, 500),
      { status: 500 }
    );
  }
}
