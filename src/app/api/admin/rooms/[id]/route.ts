import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';
import { prisma } from '@/lib/db/prisma';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401),
      { status: 401 }
    );
  }

  const { id } = params;
  const room = memoryStore.rooms.find(r => r.id === id || r.number === id || r.qrIdentifier === id);
  if (!room) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Room not found', undefined, 404),
      { status: 404 }
    );
  }

  // Find active stay if any
  const stay = memoryStore.stays.find(s => s.roomId === room.id && s.status === 'ACTIVE');
  const guest = stay ? memoryStore.guests.find(g => g.id === stay.guestId) : null;

  return NextResponse.json(
    successResponse({
      room,
      currentStay: stay ? {
        ...stay,
        guest,
      } : null,
    })
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const staff = await validateStaffSession();
  if (!staff || (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN' && staff.role !== 'FRONT_DESK')) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Admin role required', undefined, 403),
      { status: 403 }
    );
  }

  const { id } = params;
  const body = await request.json().catch(() => ({}));
  const room = memoryStore.rooms.find(r => r.id === id || r.number === id);

  if (!room) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Room not found', undefined, 404),
      { status: 404 }
    );
  }

  if (body.status) room.status = body.status;
  if (body.basePrice !== undefined) room.basePrice = Number(body.basePrice);
  if (body.description !== undefined) room.description = body.description;
  if (body.amenities) room.amenities = body.amenities;

  try {
    await prisma.room.update({
      where: { id: room.id },
      data: {
        status: room.status,
        basePrice: room.basePrice,
        description: room.description,
        amenities: room.amenities,
      },
    });
  } catch {}

  memoryStore.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    actorId: staff.id,
    actorType: 'USER',
    action: 'ROOM_UPDATED',
    resource: 'Room',
    resourceId: room.id,
    timestamp: new Date().toISOString(),
    result: 'SUCCESS',
    metadata: { changes: body },
  });

  return NextResponse.json(successResponse({ room }));
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const staff = await validateStaffSession();
  if (!staff || staff.role !== 'SUPER_ADMIN') {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Super Admin role required', undefined, 403),
      { status: 403 }
    );
  }

  const { id } = params;
  const index = memoryStore.rooms.findIndex(r => r.id === id || r.number === id);
  if (index === -1) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Room not found', undefined, 404),
      { status: 404 }
    );
  }

  const removed = memoryStore.rooms.splice(index, 1)[0];
  try {
    await prisma.room.delete({ where: { id: removed.id } });
  } catch {}

  return NextResponse.json(
    successResponse({ message: `Room ${removed.number} deleted` })
  );
}
