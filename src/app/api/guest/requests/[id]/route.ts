import { NextRequest, NextResponse } from 'next/server';
import { validateGuestSession } from '@/lib/session/session';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { prisma } from '@/lib/db/prisma';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401),
      { status: 401 }
    );
  }

  const { id } = params;
  let req: any = null;

  try {
    req = await prisma.serviceRequest.findFirst({
      where: { id, stayId: context.stay.id },
    });
  } catch {
    req = memoryStore.requests.find(r => r.id === id && r.stayId === context.stay.id);
  }

  if (!req) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Service request not found', undefined, 404),
      { status: 404 }
    );
  }

  return NextResponse.json(successResponse({ request: req }));
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401),
      { status: 401 }
    );
  }

  const { id } = params;
  const body = await request.json().catch(() => ({}));

  // Guest can cancel pending request
  if (body.action === 'CANCEL' || body.status === 'CANCELLED') {
    const reason = body.reason || 'Cancelled by guest';

    try {
      await prisma.serviceRequest.update({
        where: { id, stayId: context.stay.id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelledReason: reason,
        },
      });
    } catch {
      // Memory store fallback
    }

    const memReq = memoryStore.requests.find(r => r.id === id && r.stayId === context.stay.id);
    if (memReq) {
      memReq.status = 'CANCELLED';
      memReq.cancelledAt = new Date().toISOString();
      memReq.cancelledReason = reason;
      persistStore();
    }

    try {
      const { queryNeon } = require('@/lib/db/neon');
      queryNeon(`UPDATE "ServiceRequest" SET "status" = 'CANCELLED', "updatedAt" = NOW() WHERE "id" = $1`, [id]).catch(() => {});
    } catch {
      // ignore
    }

    return NextResponse.json(
      successResponse({ message: 'Request cancelled successfully' })
    );
  }

  return NextResponse.json(
    errorResponse('BAD_REQUEST', 'Unsupported action on request', undefined, 400),
    { status: 400 }
  );
}
