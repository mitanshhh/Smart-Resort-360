import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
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
  const req = memoryStore.requests.find(r => r.id === id);
  if (!req) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Service request not found', undefined, 404),
      { status: 404 }
    );
  }

  const room = memoryStore.rooms.find(rm => rm.id === req.roomId);
  const guest = memoryStore.guests.find(g => g.id === req.guestId);

  return NextResponse.json(
    successResponse({
      request: {
        ...req,
        roomNumber: room?.number || '101',
        guestName: guest ? `${guest.firstName} ${guest.lastName}` : 'Guest',
      }
    })
  );
}

export async function PATCH(
  request: NextRequest,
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
  const body = await request.json().catch(() => ({}));
  const req = memoryStore.requests.find(r => r.id === id);

  if (!req) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Service request not found', undefined, 404),
      { status: 404 }
    );
  }

  const nowIso = new Date().toISOString();

  if (body.status) {
    req.status = body.status;
    if (body.status === 'ACCEPTED' && !req.acceptedAt) {
      req.acceptedAt = nowIso;
    }
    if (body.status === 'IN_PROGRESS' && !req.startedAt) {
      req.startedAt = nowIso;
    }
    if (body.status === 'COMPLETED' && !req.completedAt) {
      req.completedAt = nowIso;

      // If this was a cleaning task and room was in CLEANING status, return it to AVAILABLE!
      if (req.type === 'HOUSEKEEPING') {
        const room = memoryStore.rooms.find(r => r.id === req.roomId || r.number === req.roomId);
        if (room && room.status === 'CLEANING') {
          room.status = 'AVAILABLE';
        }
      }
    }
    if (body.status === 'CANCELLED' && !req.cancelledAt) {
      req.cancelledAt = nowIso;
      req.cancelledReason = body.cancelledReason || 'Cancelled by staff';
    }
  }

  if (body.assignedStaffId !== undefined) {
    req.assignedStaffId = body.assignedStaffId || staff.id;
  }

  // Persist to disk
  persistStore();

  try {
    await prisma.serviceRequest.update({
      where: { id },
      data: {
        status: req.status,
        acceptedAt: req.acceptedAt ? new Date(req.acceptedAt) : undefined,
        startedAt: req.startedAt ? new Date(req.startedAt) : undefined,
        completedAt: req.completedAt ? new Date(req.completedAt) : undefined,
        cancelledAt: req.cancelledAt ? new Date(req.cancelledAt) : undefined,
        cancelledReason: req.cancelledReason,
        assignedStaffId: req.assignedStaffId,
      },
    });
  } catch {}

  return NextResponse.json(
    successResponse({
      request: req,
      message: `Request status updated to ${req.status}`,
    })
  );
}
