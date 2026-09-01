import { Router, Request, Response } from 'express';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { prisma } from '@/lib/db/prisma';

export const staffRoutes = Router();

// GET /api/staff/requests
staffRoutes.get('/requests', async (req: Request, res: Response) => {
  const staff = await validateStaffSession(req);
  if (!staff) {
    return res.status(401).json(errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401));
  }

  const statusFilter = req.query.status as string;
  const typeFilter = req.query.type as string;

  let requests = [...memoryStore.requests];

  if (staff.role === 'HOUSEKEEPING') {
    requests = requests.filter(r => r.type === 'HOUSEKEEPING');
  } else if (staff.role === 'MAINTENANCE') {
    requests = requests.filter(r => r.type === 'MAINTENANCE');
  } else if (staff.role === 'RESTAURANT') {
    requests = requests.filter(r => r.type === 'ROOM_SERVICE');
  } else if (staff.role === 'FRONT_DESK') {
    requests = requests.filter(r => r.type === 'RECEPTION' || r.type === 'TRANSPORT');
  }

  if (statusFilter && statusFilter !== 'ALL') {
    requests = requests.filter(r => r.status === statusFilter);
  }

  if (typeFilter && typeFilter !== 'ALL') {
    requests = requests.filter(r => r.type === typeFilter);
  }

  const enrichedRequests = requests.map(r => {
    const room = memoryStore.rooms.find(rm => rm.id === r.roomId || rm.number === r.roomId);
    const guest = memoryStore.guests.find(g => g.id === r.guestId);
    return {
      ...r,
      roomNumber: room?.number || '101',
      guestName: guest ? `${guest.firstName} ${guest.lastName}` : (r.source === 'system_turnover' ? 'Room Turnover' : 'Guest'),
    };
  });

  return res.json(successResponse({ requests: enrichedRequests }));
});

// GET /api/staff/requests/:id
staffRoutes.get('/requests/:id', async (req: Request, res: Response) => {
  const staff = await validateStaffSession(req);
  if (!staff) {
    return res.status(401).json(errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401));
  }

  const { id } = req.params;
  const serviceReq = memoryStore.requests.find(r => r.id === id);
  if (!serviceReq) {
    return res.status(404).json(errorResponse('NOT_FOUND', 'Service request not found', undefined, 404));
  }

  const room = memoryStore.rooms.find(rm => rm.id === serviceReq.roomId);
  const guest = memoryStore.guests.find(g => g.id === serviceReq.guestId);

  return res.json(successResponse({
    request: {
      ...serviceReq,
      roomNumber: room?.number || '101',
      guestName: guest ? `${guest.firstName} ${guest.lastName}` : 'Guest',
    }
  }));
});

// PATCH /api/staff/requests/:id
staffRoutes.patch('/requests/:id', async (req: Request, res: Response) => {
  const staff = await validateStaffSession(req);
  if (!staff) {
    return res.status(401).json(errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401));
  }

  const { id } = req.params;
  const body = req.body || {};
  const serviceReq = memoryStore.requests.find(r => r.id === id);

  if (!serviceReq) {
    return res.status(404).json(errorResponse('NOT_FOUND', 'Service request not found', undefined, 404));
  }

  const nowIso = new Date().toISOString();

  if (body.status) {
    const oldStatus = serviceReq.status;
    serviceReq.status = body.status;
    if (body.status === 'ACCEPTED' && !serviceReq.acceptedAt) {
      serviceReq.acceptedAt = nowIso;
    }
    if (body.status === 'IN_PROGRESS' && !serviceReq.startedAt) {
      serviceReq.startedAt = nowIso;
    }
    if (body.status === 'COMPLETED' && !serviceReq.completedAt) {
      serviceReq.completedAt = nowIso;

      if (serviceReq.type === 'HOUSEKEEPING') {
        const room = memoryStore.rooms.find(r => r.id === serviceReq.roomId || r.number === serviceReq.roomId);
        if (room && room.status === 'CLEANING') {
          room.status = 'AVAILABLE';
        }
      }
    }
    if (body.status === 'CANCELLED' && !serviceReq.cancelledAt) {
      serviceReq.cancelledAt = nowIso;
      serviceReq.cancelledReason = body.cancelledReason || 'Cancelled by staff';
    }

    // Push real-time AI Concierge notification to guest chat thread
    if (oldStatus !== body.status) {
      const room = memoryStore.rooms.find(r => r.id === serviceReq.roomId || r.number === serviceReq.roomId);
      const roomNum = room?.number || '101';
      const staffName = staff.name || 'Staff Member';
      const reqDesc = serviceReq.description ? `("${serviceReq.description}")` : 'request';
      let notifyText = '';

      if (body.status === 'ACCEPTED' || body.status === 'IN_PROGRESS') {
        if (serviceReq.type === 'ROOM_SERVICE') {
          notifyText = `🍔 In-Room Dining Update: Chef & Kitchen Staff member ${staffName} accepted your order ${reqDesc} for Room ${roomNum}! Your dishes are being prepared fresh and will be delivered shortly.`;
        } else if (serviceReq.type === 'HOUSEKEEPING') {
          notifyText = `🧹 Housekeeping Update: ${staffName} from Housekeeping accepted your request ${reqDesc} for Room ${roomNum} and is en route with your fresh amenities!`;
        } else if (serviceReq.type === 'MAINTENANCE') {
          notifyText = `🛠️ Engineering Update: Technician ${staffName} accepted your maintenance ticket ${reqDesc} for Room ${roomNum} and is en route with tools to inspect and resolve the issue.`;
        } else if (serviceReq.type === 'TRANSPORT') {
          notifyText = `🚗 Transportation Update: Concierge Associate ${staffName} confirmed your transport transfer ${reqDesc} for Room ${roomNum}. Your vehicle is staged and ready!`;
        } else {
          notifyText = `🛎️ Front Desk Update: Staff member ${staffName} (${staff.department}) accepted your request ${reqDesc} for Room ${roomNum} and is attending to it right away!`;
        }
      } else if (body.status === 'COMPLETED') {
        if (serviceReq.type === 'ROOM_SERVICE') {
          notifyText = `🍷 In-Room Dining Delivered: Your food order ${reqDesc} has been served to Room ${roomNum} by ${staffName}. Bon Appétit! Please let us know if you would like your tray or table cleared later.`;
        } else if (serviceReq.type === 'HOUSEKEEPING') {
          notifyText = `✨ Housekeeping Completed: ${staffName} completed your housekeeping request ${reqDesc} for Room ${roomNum}. We hope your room is pristine and comfortable!`;
        } else if (serviceReq.type === 'MAINTENANCE') {
          notifyText = `🔧 Engineering Resolved: ${staffName} resolved your maintenance issue ${reqDesc} for Room ${roomNum}. Everything has been tested and is fully operational!`;
        } else if (serviceReq.type === 'TRANSPORT') {
          notifyText = `📍 Transportation Arrived: Driver ${staffName} has arrived at the resort main lobby for your transfer ${reqDesc}.`;
        } else {
          notifyText = `✅ Front Desk Completed: ${staffName} completed your request ${reqDesc} for Room ${roomNum}. Please let us know if we can assist with anything else!`;
        }
      }

      if (notifyText) {
        const canonicalConvId = `conv_${serviceReq.stayId}`;
        const stayConvs = memoryStore.conversations.filter(c => c.stayId === serviceReq.stayId);
        const targetConvIds = new Set<string>([canonicalConvId, ...stayConvs.map(c => c.id)]);

        targetConvIds.forEach(cId => {
          memoryStore.messages.push({
            id: `msg_notify_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            conversationId: cId,
            role: 'ASSISTANT',
            content: notifyText,
            createdAt: new Date().toISOString(),
          });
        });
      }
    }
  }

  if (body.assignedStaffId !== undefined) {
    serviceReq.assignedStaffId = body.assignedStaffId || staff.id;
  }

  persistStore();

  try {
    await prisma.serviceRequest.update({
      where: { id },
      data: {
        status: serviceReq.status,
        acceptedAt: serviceReq.acceptedAt ? new Date(serviceReq.acceptedAt) : undefined,
        startedAt: serviceReq.startedAt ? new Date(serviceReq.startedAt) : undefined,
        completedAt: serviceReq.completedAt ? new Date(serviceReq.completedAt) : undefined,
        cancelledAt: serviceReq.cancelledAt ? new Date(serviceReq.cancelledAt) : undefined,
        cancelledReason: serviceReq.cancelledReason,
        assignedStaffId: serviceReq.assignedStaffId,
      },
    });
  } catch {}

  return res.json(successResponse({
    request: serviceReq,
    message: `Request status updated to ${serviceReq.status}`,
  }));
});
