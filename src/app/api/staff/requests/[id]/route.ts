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
    const oldStatus = req.status;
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

    // Push real-time AI Concierge notification to guest chat thread
    if (oldStatus !== body.status) {
      const room = memoryStore.rooms.find(r => r.id === req.roomId || r.number === req.roomId);
      const roomNum = room?.number || '101';
      const staffName = staff.name || 'Staff Member';
      const reqDesc = req.description ? `("${req.description}")` : 'request';
      let notifyText = '';

      if (body.status === 'ACCEPTED' || body.status === 'IN_PROGRESS') {
        if (req.type === 'ROOM_SERVICE') {
          notifyText = `🍔 In-Room Dining Update: Chef & Kitchen Staff member ${staffName} accepted your order ${reqDesc} for Room ${roomNum}! Your dishes are being prepared fresh and will be delivered shortly.`;
        } else if (req.type === 'HOUSEKEEPING') {
          notifyText = `🧹 Housekeeping Update: ${staffName} from Housekeeping accepted your request ${reqDesc} for Room ${roomNum} and is en route with your fresh amenities!`;
        } else if (req.type === 'MAINTENANCE') {
          notifyText = `🛠️ Engineering Update: Technician ${staffName} accepted your maintenance ticket ${reqDesc} for Room ${roomNum} and is en route with tools to inspect and resolve the issue.`;
        } else if (req.type === 'TRANSPORT') {
          notifyText = `🚗 Transportation Update: Concierge Associate ${staffName} confirmed your transport transfer ${reqDesc} for Room ${roomNum}. Your vehicle is staged and ready!`;
        } else {
          notifyText = `🛎️ Front Desk Update: Staff member ${staffName} (${staff.department}) accepted your request ${reqDesc} for Room ${roomNum} and is attending to it right away!`;
        }
      } else if (body.status === 'COMPLETED') {
        if (req.type === 'ROOM_SERVICE') {
          notifyText = `🍷 In-Room Dining Delivered: Your food order ${reqDesc} has been served to Room ${roomNum} by ${staffName}. Bon Appétit! Please let us know if you would like your tray or table cleared later.`;
        } else if (req.type === 'HOUSEKEEPING') {
          notifyText = `✨ Housekeeping Completed: ${staffName} completed your housekeeping request ${reqDesc} for Room ${roomNum}. We hope your room is pristine and comfortable!`;
        } else if (req.type === 'MAINTENANCE') {
          notifyText = `🔧 Engineering Resolved: ${staffName} resolved your maintenance issue ${reqDesc} for Room ${roomNum}. Everything has been tested and is fully operational!`;
        } else if (req.type === 'TRANSPORT') {
          notifyText = `📍 Transportation Arrived: Driver ${staffName} has arrived at the resort main lobby for your transfer ${reqDesc}.`;
        } else {
          notifyText = `✅ Front Desk Completed: ${staffName} completed your request ${reqDesc} for Room ${roomNum}. Please let us know if we can assist with anything else!`;
        }
      }

      if (notifyText) {
        const canonicalConvId = `conv_${req.stayId}`;
        const stayConvs = memoryStore.conversations.filter(c => c.stayId === req.stayId);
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
