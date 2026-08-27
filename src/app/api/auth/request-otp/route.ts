import { NextRequest, NextResponse } from 'next/server';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { getOtpProvider, generateOtp, getOtpRateLimitKey } from '@/lib/auth/auth';
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit/rate-limit';
import { memoryStore, findRoomByCodeOrQr, maskPhoneNumber } from '@/lib/db/store';
import { isPrismaAvailable, prisma } from '@/lib/db/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    let phone = body.phone;
    const roomCode = body.roomCode || body.roomId;

    // If phone wasn't passed directly, resolve from room's active stay
    if ((!phone || phone.includes('•')) && roomCode) {
      let room = findRoomByCodeOrQr(roomCode);
      if (!room) {
        room = memoryStore.rooms.find(
          r => r.id === roomCode || r.number === roomCode || r.qrIdentifier === roomCode || roomCode.includes(r.number)
        );
      }

      if (room) {
        let activeStay: any = null;
        let guest: any = null;

        if (await isPrismaAvailable()) {
          try {
            activeStay = await prisma.stay.findFirst({
              where: { 
                OR: [
                  { roomId: room.id },
                  { roomId: room.number },
                  { roomId: `room_${room.number}` }
                ],
                status: 'ACTIVE' 
              },
              include: { guest: true },
            });
            if (activeStay) guest = activeStay.guest;
          } catch {}
        }

        if (!guest) {
          activeStay = memoryStore.stays.find(
            (s) =>
              (s.roomId === room?.id ||
                s.roomId === room?.number ||
                s.roomId === `room_${room?.number}` ||
                (room && s.roomId.endsWith(room.number))) &&
              s.status === 'ACTIVE'
          );
          if (activeStay) {
            guest = memoryStore.guests.find((g) => g.id === activeStay.guestId);
          }
        }

        if (guest) {
          phone = guest.phone;
        }
      }
    }

    if (!phone) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'Valid phone number or active room code is required', undefined, 400),
        { status: 400 }
      );
    }

    const cleanPhone = phone.trim().replace(/[\s\-\(\)]/g, '');
    const normalizedPhone = cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`;

    // Rate limiting
    if (process.env.NODE_ENV === 'production') {
      const rateLimit = await checkRateLimit(getOtpRateLimitKey(normalizedPhone), RATE_LIMITS.otpRequest);
      if (!rateLimit.allowed) {
        return NextResponse.json(
          errorResponse('OTP_RATE_LIMITED', 'Too many OTP requests. Please wait a few minutes.', undefined, 429),
          { status: 429 }
        );
      }
    }

    const otp = generateOtp();
    const otpProvider = getOtpProvider();
    await otpProvider.send(normalizedPhone, otp);

    return NextResponse.json(
      successResponse({
        message: 'OTP sent successfully',
        maskedPhone: maskPhoneNumber(normalizedPhone),
        expiresIn: 300,
      }),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Request OTP Error:', error);
    return NextResponse.json(
      errorResponse('INTERNAL_ERROR', error.message || 'Failed to process OTP request', undefined, 500),
      { status: 500 }
    );
  }
}
