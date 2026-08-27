import { NextRequest, NextResponse } from 'next/server';
import { validateGuestSession } from '@/lib/session/session';
import { serviceRequestCreateSchema, validate, successResponse, errorResponse } from '@/lib/validation/schemas';
import { prisma, isPrismaAvailable } from '@/lib/db/prisma';
import { memoryStore, persistStore } from '@/lib/db/store';
import { randomUUID } from 'crypto';

export async function GET() {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401),
      { status: 401 }
    );
  }

  // Retrieve requests from local store
  const storeRequests = memoryStore.requests.filter(
    r => r.stayId === context.stay.id || r.roomId === context.room.id
  );

  return NextResponse.json(
    successResponse({
      requests: storeRequests.map(r => ({
        id: r.id,
        type: r.type,
        description: r.description,
        priority: r.priority,
        status: r.status,
        assignedStaffName: null,
        roomNumber: context.room.number,
        createdAt: r.createdAt,
        acceptedAt: r.acceptedAt,
        startedAt: r.startedAt,
        completedAt: r.completedAt,
        cancelledAt: r.cancelledAt,
        cancelledReason: r.cancelledReason,
      })),
    })
  );
}

export async function POST(request: NextRequest) {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401),
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const validation = validate(serviceRequestCreateSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'Invalid request parameters', { issues: validation.errors }, 400),
        { status: 400 }
      );
    }

    const { type, description, priority, idempotencyKey: bodyIdemKey } = validation.data;
    const idempotencyKey = request.headers.get('Idempotency-Key') || bodyIdemKey || `idem_${Date.now()}_${randomUUID().slice(0, 8)}`;

    const existingReq = memoryStore.requests.find(r => r.idempotencyKey === idempotencyKey);
    if (existingReq) {
      return NextResponse.json(successResponse({ request: existingReq }), { status: 200 });
    }

    const nowIso = new Date().toISOString();
    const reqId = `req_${Date.now()}_${randomUUID().slice(0, 6)}`;

    const newRequest = {
      id: reqId,
      stayId: context.stay.id,
      roomId: context.room.id,
      guestId: context.guest.id,
      type,
      description,
      priority: (priority || 'NORMAL') as any,
      status: 'PENDING' as const,
      idempotencyKey,
      source: 'guest_app',
      createdAt: nowIso,
    };

    memoryStore.requests.unshift(newRequest);
    persistStore();

    try {
      if (await isPrismaAvailable()) {
        await prisma.serviceRequest.create({
          data: {
            id: reqId,
            stayId: context.stay.id,
            roomId: context.room.id,
            guestId: context.guest.id,
            type,
            description,
            priority: priority as any,
            status: 'PENDING',
            idempotencyKey,
            source: 'guest_app',
          },
        });
      }
    } catch {}

    return NextResponse.json(
      successResponse({
        request: {
          id: newRequest.id,
          type: newRequest.type,
          description: newRequest.description,
          priority: newRequest.priority,
          status: newRequest.status,
          roomNumber: context.room.number,
          createdAt: newRequest.createdAt,
        }
      }),
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Create Request Error:', error);
    return NextResponse.json(
      errorResponse('INTERNAL_ERROR', error.message || 'Failed to create service request', undefined, 500),
      { status: 500 }
    );
  }
}
