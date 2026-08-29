import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { roomCreateSchema, validate, successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { prisma } from '@/lib/db/prisma';
import { randomUUID } from 'crypto';

export async function GET(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401),
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const floor = searchParams.get('floor');

  // Enforce 100% synchronization between rooms and active stays
  const enrichedRooms = memoryStore.rooms.map(r => {
    const activeStay = memoryStore.stays.find(
      s => (s.roomId === r.id || s.roomId === r.number || s.roomId === `room_${r.number}`) && s.status === 'ACTIVE'
    );
    const guest = activeStay ? memoryStore.guests.find(g => g.id === activeStay.guestId) : null;

    let computedStatus = r.status;
    if (activeStay) {
      computedStatus = 'OCCUPIED';
      r.status = 'OCCUPIED';
    } else if (computedStatus === 'OCCUPIED') {
      computedStatus = 'AVAILABLE';
      r.status = 'AVAILABLE';
    }

    return {
      ...r,
      status: computedStatus,
      currentGuest: guest ? `${guest.firstName} ${guest.lastName}` : null,
      activeStayId: activeStay?.id || null,
      checkOutAt: activeStay?.checkOutAt || null,
    };
  });

  let filtered = [...enrichedRooms];
  if (status && status !== 'ALL') {
    filtered = filtered.filter(r => r.status === status);
  }
  if (floor && floor !== 'ALL') {
    filtered = filtered.filter(r => r.floor === parseInt(floor, 10));
  }

  return NextResponse.json(successResponse({ rooms: filtered }));
}

export async function POST(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff || (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN')) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Admin role required', undefined, 403),
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const validation = validate(roomCreateSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'Invalid room data', { issues: validation.errors }, 400),
        { status: 400 }
      );
    }

    const data = validation.data;
    const existing = memoryStore.rooms.find(r => r.number === data.number);
    if (existing) {
      return NextResponse.json(
        errorResponse('CONFLICT', `Room ${data.number} already exists`, undefined, 409),
        { status: 409 }
      );
    }

    const id = `room_${data.number}_${Date.now()}`;
    const qrIdentifier = `qr_sec_r${data.number}_${randomUUID().slice(0, 8)}`;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const qrCodeUrl = `${appUrl}/r/${qrIdentifier}`;

    const newRoom = {
      id,
      number: data.number,
      floor: data.floor,
      type: data.type,
      capacity: data.capacity,
      amenities: data.amenities || ['wifi', 'tv', 'ac'],
      basePrice: data.basePrice || 2999,
      currency: 'INR',
      qrIdentifier,
      qrCodeUrl,
      status: 'AVAILABLE' as const,
      description: data.description || '',
    };

    memoryStore.rooms.push(newRoom);
    persistStore();

    try {
      await prisma.room.create({
        data: {
          ...newRoom,
          images: [],
        },
      });
    } catch {}

    // Audit log
    memoryStore.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      actorId: staff.id,
      actorType: 'USER',
      action: 'ROOM_CREATED',
      resource: 'Room',
      resourceId: newRoom.id,
      timestamp: new Date().toISOString(),
      result: 'SUCCESS',
      metadata: { number: newRoom.number, floor: newRoom.floor },
    });

    return NextResponse.json(successResponse({ room: newRoom }), { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      errorResponse('INTERNAL_ERROR', error.message || 'Failed to create room', undefined, 500),
      { status: 500 }
    );
  }
}
