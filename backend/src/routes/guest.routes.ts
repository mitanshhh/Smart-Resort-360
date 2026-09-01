import { Router, Request, Response } from 'express';
import { validateGuestSession, getSessionTokenFromReq } from '@/lib/session/session';
import { serviceRequestCreateSchema, validate, successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { prisma, isPrismaAvailable } from '@/lib/db/prisma';

export const guestRoutes = Router();

// Middleware helper to ensure guest session
async function getGuestContext(req: Request) {
  const token = getSessionTokenFromReq(req);
  return await validateGuestSession(token || undefined);
}

// GET /api/guest/stay
guestRoutes.get('/stay', async (req: Request, res: Response) => {
  const context = await getGuestContext(req);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Session invalid or stay ended', undefined, 401));
  }

  return res.json(successResponse({
    stay: context.stay,
    room: context.room,
    guest: context.guest,
    resort: context.resort,
  }));
});

// GET /api/guest/requests
guestRoutes.get('/requests', async (req: Request, res: Response) => {
  const context = await getGuestContext(req);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Session invalid or stay ended', undefined, 401));
  }

  const requests = memoryStore.requests.filter(r => r.stayId === context.stay.id);
  return res.json(successResponse({ requests }));
});

// POST /api/guest/requests
guestRoutes.post('/requests', async (req: Request, res: Response) => {
  const context = await getGuestContext(req);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Session invalid or stay ended', undefined, 401));
  }

  const validation = validate(serviceRequestCreateSchema, req.body);
  if (!validation.success) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'Invalid service request data', { issues: validation.errors }, 400));
  }

  const { type, description, priority, idempotencyKey } = validation.data;

  if (idempotencyKey) {
    const existing = memoryStore.requests.find(r => r.idempotencyKey === idempotencyKey);
    if (existing) {
      return res.json(successResponse({ request: existing, duplicate: true }));
    }
  }

  const reqId = `req_${type.toLowerCase().slice(0, 2)}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const newReq = {
    id: reqId,
    stayId: context.stay.id,
    roomId: context.room.id,
    guestId: context.guest.id,
    type: type as any,
    description,
    priority: (priority || 'NORMAL') as any,
    status: 'PENDING' as const,
    idempotencyKey: idempotencyKey || null,
    source: 'pwa',
    createdAt: new Date().toISOString(),
  };

  memoryStore.requests.unshift(newReq);
  persistStore();

  if (await isPrismaAvailable()) {
    try {
      await prisma.serviceRequest.create({
        data: {
          id: reqId,
          stayId: context.stay.id,
          roomId: context.room.id,
          guestId: context.guest.id,
          type: type as any,
          description,
          priority: (priority || 'NORMAL') as any,
          status: 'PENDING',
          idempotencyKey,
          source: 'pwa',
        },
      });
    } catch {}
  }

  return res.status(201).json(successResponse({
    request: newReq,
    message: `${type.replace('_', ' ')} request submitted successfully.`,
  }));
});

// GET /api/guest/requests/:id
guestRoutes.get('/requests/:id', async (req: Request, res: Response) => {
  const context = await getGuestContext(req);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Session invalid or stay ended', undefined, 401));
  }

  const request = memoryStore.requests.find(r => r.id === req.params.id && r.stayId === context.stay.id);
  if (!request) {
    return res.status(404).json(errorResponse('NOT_FOUND', 'Service request not found', undefined, 404));
  }

  return res.json(successResponse({ request }));
});

// PATCH /api/guest/requests/:id - Cancel request
guestRoutes.patch('/requests/:id', async (req: Request, res: Response) => {
  const context = await getGuestContext(req);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Session invalid or stay ended', undefined, 401));
  }

  const request = memoryStore.requests.find(r => r.id === req.params.id && r.stayId === context.stay.id);
  if (!request) {
    return res.status(404).json(errorResponse('NOT_FOUND', 'Service request not found', undefined, 404));
  }

  if (request.status === 'COMPLETED' || request.status === 'CANCELLED') {
    return res.status(400).json(errorResponse('INVALID_STATE', `Cannot cancel request in ${request.status} state`, undefined, 400));
  }

  request.status = 'CANCELLED';
  request.cancelledAt = new Date().toISOString();
  request.cancelledReason = req.body.reason || 'Cancelled by guest';

  persistStore();

  if (await isPrismaAvailable()) {
    try {
      await prisma.serviceRequest.update({
        where: { id: request.id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelledReason: request.cancelledReason,
        },
      });
    } catch {}
  }

  return res.json(successResponse({ request, message: 'Request cancelled successfully' }));
});
