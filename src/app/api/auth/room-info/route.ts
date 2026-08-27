import { NextRequest, NextResponse } from 'next/server';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, findRoomByCodeOrQr, maskPhoneNumber } from '@/lib/db/store';
import { isPrismaAvailable, prisma } from '@/lib/db/prisma';
import { getOtpProvider, generateOtp } from '@/lib/auth/auth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const roomCode = searchParams.get('roomCode') || searchParams.get('r');
    const autoSendOtp = searchParams.get('autoSendOtp') !== 'false';

    if (!roomCode) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'Room code or QR identifier is required', undefined, 400),
        { status: 400 }
      );
    }

    // 1. Locate room
    let room = findRoomByCodeOrQr(roomCode);
    if (!room) {
      room = memoryStore.rooms.find(
        r => r.id === roomCode || r.number === roomCode || r.qrIdentifier === roomCode || (roomCode && roomCode.includes(r.number))
      );
    }
    let activeStay: any = null;
    let guest: any = null;

    if (await isPrismaAvailable()) {
      try {
        const dbRoom = await prisma.room.findFirst({
          where: {
            OR: [
              { qrIdentifier: roomCode },
              { number: roomCode },
              { id: roomCode },
            ],
          },
          include: {
            stays: {
              where: { status: 'ACTIVE' },
              include: { guest: true },
            },
          },
        });

        if (dbRoom) {
          room = {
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
            guest = activeStay.guest;
          }
        }
      } catch {}
    }

    if (!room) {
      return NextResponse.json(
        errorResponse('NOT_FOUND', `Room identifier "${roomCode}" not recognized.`, undefined, 404),
        { status: 404 }
      );
    }

    const currentRoom = room;

    // 2. If not found via Prisma, search memoryStore
    if (!activeStay) {
      activeStay = memoryStore.stays.find(
        (s) =>
          (s.roomId === currentRoom.id ||
            s.roomId === currentRoom.number ||
            s.roomId === `room_${currentRoom.number}` ||
            (currentRoom && s.roomId.endsWith(currentRoom.number))) &&
          s.status === 'ACTIVE'
      );
      if (activeStay) {
        guest = memoryStore.guests.find((g) => g.id === activeStay.guestId);
      }
    }

    if (!activeStay || !guest) {
      return NextResponse.json(
        successResponse({
          hasActiveStay: false,
          room: {
            id: currentRoom.id,
            number: currentRoom.number,
            type: currentRoom.type,
            description: currentRoom.description,
            qrIdentifier: currentRoom.qrIdentifier,
          },
          message: `No active reservation found for Room ${currentRoom.number}. Please check in at Front Desk to activate in-room service.`,
        }),
        { status: 200 }
      );
    }

    // 3. Active guest found: dispatch OTP if requested
    let otpSent = false;
    if (autoSendOtp && guest.phone) {
      try {
        const otp = generateOtp();
        const otpProvider = getOtpProvider();
        await otpProvider.send(guest.phone, otp);
        otpSent = true;
      } catch (err) {
        console.error('Auto send OTP failed:', err);
      }
    }

    const masked = maskPhoneNumber(guest.phone);

    return NextResponse.json(
      successResponse({
        hasActiveStay: true,
        room: {
          id: currentRoom.id,
          number: currentRoom.number,
          type: currentRoom.type,
          description: currentRoom.description,
          qrIdentifier: currentRoom.qrIdentifier,
        },
        guestName: guest.firstName,
        maskedPhone: masked,
        otpSent,
        status: activeStay.status,
      }),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Room Info Error:', error);
    return NextResponse.json(
      errorResponse('INTERNAL_ERROR', error.message || 'Failed to retrieve room information', undefined, 500),
      { status: 500 }
    );
  }
}
