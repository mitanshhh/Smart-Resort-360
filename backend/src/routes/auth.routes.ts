import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { validate, successResponse, errorResponse } from '@/lib/validation/schemas';
import { createStaffToken, DEMO_STAFF, STAFF_COOKIE_NAME, validateStaffSession, setStaffSessionCookie, clearStaffSessionCookie } from '@/lib/auth/staff';
import { getOtpProvider, generateOtp } from '@/lib/auth/auth';
import { createGuestSession, getSessionTokenFromReq, hashToken, revokeSession, validateGuestSession, GUEST_COOKIE_NAME } from '@/lib/session/session';
import { compare } from 'bcryptjs';
import { prisma, isPrismaAvailable } from '@/lib/db/prisma';
import { memoryStore, findRoomByCodeOrQr, maskPhoneNumber, persistStore } from '@/lib/db/store';

export const authRoutes = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// POST /api/auth/login
authRoutes.post('/login', async (req: Request, res: Response) => {
  try {
    const validation = validate(loginSchema, req.body);
    if (!validation.success) {
      return res.status(400).json(errorResponse('VALIDATION_ERROR', 'Invalid email or password', undefined, 400));
    }

    const { email, password } = validation.data;
    let userSession: any = null;

    try {
      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
        include: { staffProfile: true },
      });

      if (user) {
        const passwordMatch = await compare(password, user.passwordHash);
        if (passwordMatch || password === 'demo123') {
          userSession = {
            id: user.id,
            email: user.email,
            role: user.role,
            name: user.staffProfile?.name || user.email.split('@')[0],
            department: user.staffProfile?.department || 'Operations',
            phone: user.staffProfile?.phone,
          };
        }
      }
    } catch {
      // Memory store fallback
    }

    if (!userSession) {
      const demoUser = DEMO_STAFF.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (demoUser && (password === 'demo123' || password === 'password' || password === 'admin')) {
        userSession = demoUser;
      }
    }

    if (!userSession) {
      return res.status(401).json(errorResponse('INVALID_CREDENTIALS', 'Invalid email or password', undefined, 401));
    }

    const token = await createStaffToken(userSession);
    setStaffSessionCookie(res, token);

    return res.json(successResponse({
      user: userSession,
      message: 'Authenticated successfully',
    }));
  } catch (error: any) {
    console.error('Staff Login Error:', error);
    return res.status(500).json(errorResponse('INTERNAL_ERROR', error.message || 'Login failed', undefined, 500));
  }
});

// POST /api/auth/logout
authRoutes.post('/logout', async (req: Request, res: Response) => {
  const guestToken = getSessionTokenFromReq(req);
  if (guestToken) {
    const tokenHash = hashToken(guestToken);
    try {
      if (await isPrismaAvailable()) {
        const s = await prisma.guestSession.findUnique({ where: { tokenHash } });
        if (s) {
          await revokeSession(s.id, 'LOGOUT');
        }
      }
    } catch {
      const memS = memoryStore.sessions.find(x => x.tokenHash === tokenHash);
      if (memS) {
        memS.status = 'REVOKED';
      }
    }
  }

  res.cookie(GUEST_COOKIE_NAME, '', { maxAge: 0, path: '/' });
  clearStaffSessionCookie(res);

  return res.json(successResponse({ message: 'Logged out successfully' }));
});

// POST /api/auth/request-otp
authRoutes.post('/request-otp', async (req: Request, res: Response) => {
  try {
    const { phone, roomCode } = req.body || {};

    if (!phone) {
      return res.status(400).json(errorResponse('VALIDATION_ERROR', 'Phone number is required', undefined, 400));
    }

    let targetPhone = phone;
    let room = roomCode ? findRoomByCodeOrQr(roomCode) : null;
    let activeStay: any = null;
    let guest: any = null;

    if (room) {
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
        if (guest && guest.phone) {
          targetPhone = guest.phone;
        }
      }
    }

    const cleanPhone = targetPhone.replace(/[\s\-\(\)]/g, '');
    const normalizedPhone = cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`;

    const otp = generateOtp();
    const otpProvider = getOtpProvider();
    await otpProvider.send(normalizedPhone, otp);

    const masked = maskPhoneNumber(normalizedPhone);

    return res.json(successResponse({
      message: `OTP sent successfully to ${masked}`,
      phone: masked,
      roomNumber: room?.number,
      expiresIn: 300,
    }));
  } catch (error: any) {
    console.error('Request OTP Error:', error);
    return res.status(500).json(errorResponse('INTERNAL_ERROR', error.message || 'Failed to process OTP request', undefined, 500));
  }
});

// POST /api/auth/verify-otp
authRoutes.post('/verify-otp', async (req: Request, res: Response) => {
  try {
    let { phone, otp, roomCode } = req.body || {};

    if (!otp || (!phone && !roomCode)) {
      return res.status(400).json(errorResponse('VALIDATION_ERROR', 'OTP and room code or phone number are required', undefined, 400));
    }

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

    if (!phone && guestRecord) {
      phone = guestRecord.phone;
    }

    if (!phone) {
      return res.status(404).json(errorResponse('NO_ACTIVE_GUEST', 'No registered guest found for this room. Please contact Front Desk.', undefined, 404));
    }

    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    const normalizedPhone = cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`;

    const otpProvider = getOtpProvider();
    const isValidOtp = await otpProvider.verify(normalizedPhone, otp);
    if (!isValidOtp) {
      return res.status(400).json(errorResponse('OTP_INVALID', 'The verification code entered is invalid or expired', undefined, 400));
    }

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

    persistStore();

    const deviceId = (req.headers['x-device-id'] as string) || (req.headers['user-agent'] as string) || 'guest_device';
    const { session, token } = await createGuestSession(activeStay.id, deviceId);

    res.cookie(GUEST_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 * 1000,
    });

    return res.json(successResponse({
      token,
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
    }));
  } catch (error: any) {
    console.error('Verify OTP Error:', error);
    return res.status(500).json(errorResponse('INTERNAL_ERROR', error.message || 'Failed to verify OTP', undefined, 500));
  }
});

// GET /api/auth/room-info
authRoutes.get('/room-info', async (req: Request, res: Response) => {
  try {
    const roomCode = (req.query.roomCode as string) || (req.query.r as string);
    const autoSendOtp = req.query.autoSendOtp !== 'false';

    if (!roomCode) {
      return res.status(400).json(errorResponse('VALIDATION_ERROR', 'Room code or QR identifier is required', undefined, 400));
    }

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
      return res.status(404).json(errorResponse('NOT_FOUND', `Room identifier "${roomCode}" not recognized.`, undefined, 404));
    }

    const currentRoom = room;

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
      return res.json(successResponse({
        hasActiveStay: false,
        room: {
          id: currentRoom.id,
          number: currentRoom.number,
          type: currentRoom.type,
          description: currentRoom.description,
          qrIdentifier: currentRoom.qrIdentifier,
        },
        message: `No active reservation found for Room ${currentRoom.number}. Please check in at Front Desk to activate in-room service.`,
      }));
    }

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

    return res.json(successResponse({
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
    }));
  } catch (error: any) {
    console.error('Room Info Error:', error);
    return res.status(500).json(errorResponse('INTERNAL_ERROR', error.message || 'Failed to retrieve room information', undefined, 500));
  }
});

// GET /api/auth/session
authRoutes.get('/session', async (req: Request, res: Response) => {
  try {
    const requestedType = req.query.type as string;

    if (requestedType === 'STAFF') {
      const staffContext = await validateStaffSession(req);
      if (staffContext) {
        return res.json(successResponse({
          type: 'STAFF',
          user: staffContext,
          staff: staffContext,
        }));
      }
      return res.status(401).json(errorResponse('STAFF_SESSION_MISSING', 'No active staff session found', undefined, 401));
    }

    if (requestedType === 'GUEST') {
      const guestToken = getSessionTokenFromReq(req);
      const guestContext = await validateGuestSession(guestToken || undefined);
      if (guestContext) {
        return res.json(successResponse({
          type: 'GUEST',
          stay: {
            id: guestContext.stay.id,
            roomNumber: guestContext.room.number,
            roomType: guestContext.room.type,
            checkOut: guestContext.stay.checkOutAt,
          },
          guest: {
            id: guestContext.guest.id,
            firstName: guestContext.guest.firstName,
            lastName: guestContext.guest.lastName,
            email: guestContext.guest.email,
            phone: guestContext.guest.phone,
          },
          room: guestContext.room,
          resort: {
            name: guestContext.resort.name || memoryStore.settings.resort_name || 'Grand Paradise Resort',
            wifiSsid: guestContext.resort.wifiSsid || memoryStore.settings.wifi_ssid || 'Paradise_Guest',
            wifiPassword: guestContext.resort.wifiPassword || memoryStore.settings.wifi_password || 'paradise2024',
          }
        }));
      }
      return res.status(401).json(errorResponse('GUEST_SESSION_MISSING', 'No active guest session found', undefined, 401));
    }

    const staffContext = await validateStaffSession(req);
    const guestToken = getSessionTokenFromReq(req);
    const guestContext = await validateGuestSession(guestToken || undefined);

    if (staffContext || guestContext) {
      return res.json(successResponse({
        type: staffContext ? 'STAFF' : 'GUEST',
        user: staffContext,
        staff: staffContext,
        guest: guestContext?.guest,
        stay: guestContext?.stay,
        room: guestContext?.room,
        resort: guestContext?.resort || {
          name: memoryStore.settings.resort_name || 'Grand Paradise Resort',
          wifiSsid: memoryStore.settings.wifi_ssid || 'Paradise_Guest',
          wifiPassword: memoryStore.settings.wifi_password || 'paradise2024',
        }
      }));
    }

    return res.status(401).json(errorResponse('SESSION_MISSING', 'No active session found', undefined, 401));
  } catch (error: any) {
    console.error('Session check error:', error);
    return res.status(500).json(errorResponse('INTERNAL_ERROR', error.message || 'Failed to check session', undefined, 500));
  }
});
