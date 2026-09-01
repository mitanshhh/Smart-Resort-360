import { Router, Request, Response } from 'express';
import { validateStaffSession, hasPermission } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore, generateSecureQrIdentifier } from '@/lib/db/store';
import { prisma, isPrismaAvailable } from '@/lib/db/prisma';
import { revokeSession, revokeAllSessionsForStay, GUEST_COOKIE_NAME } from '@/lib/session/session';
import { getInventoryIntelligence } from '@/lib/ai/inventory-optimizer';
import { generateRevenueIntelligence, applyDynamicRates, trainRevenueModel } from '@/lib/ai/revenue-engine';
import { getStaffScheduleIntelligence, getNextDayStaffingHealth, autoAssignRosterShifts } from '@/lib/ai/staff-forecaster';
import { queryNeon } from '@/lib/db/neon';
import qrcode from 'qrcode';

export const adminRoutes = Router();

// Middleware: Require Staff session
async function requireAdmin(req: Request, res: Response, next: Function) {
  const staff = await validateStaffSession(req);
  if (!staff) {
    return res.status(401).json(errorResponse('UNAUTHORIZED', 'Staff session required', undefined, 401));
  }
  if (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN') {
    return res.status(403).json(errorResponse('FORBIDDEN', 'Admin access required', undefined, 403));
  }
  (req as any).staff = staff;
  next();
}

async function requireStaff(req: Request, res: Response, next: Function) {
  const staff = await validateStaffSession(req);
  if (!staff) {
    return res.status(401).json(errorResponse('UNAUTHORIZED', 'Staff session required', undefined, 401));
  }
  (req as any).staff = staff;
  next();
}

// GET /api/admin/dashboard
adminRoutes.get('/dashboard', requireAdmin, async (_req: Request, res: Response) => {
  const totalRooms = memoryStore.rooms.length;
  const occupiedRooms = memoryStore.rooms.filter(r => r.status === 'OCCUPIED').length;
  const availableRooms = memoryStore.rooms.filter(r => r.status === 'AVAILABLE').length;
  const cleaningRooms = memoryStore.rooms.filter(r => r.status === 'CLEANING').length;
  const occupancyRate = Math.round((occupiedRooms / totalRooms) * 100);

  const activeStays = memoryStore.stays.filter(s => s.status === 'ACTIVE').length;
  const activeSessions = memoryStore.sessions.filter(s => s.status === 'ACTIVE').length;

  const pendingRequests = memoryStore.requests.filter(r => r.status === 'PENDING').length;
  const inProgressRequests = memoryStore.requests.filter(r => r.status === 'IN_PROGRESS' || r.status === 'ACCEPTED').length;
  const completedRequestsToday = memoryStore.requests.filter(r => r.status === 'COMPLETED').length;

  res.json(successResponse({
    totalRooms,
    occupiedRooms,
    availableRooms,
    cleaningRooms,
    occupancyRate,
    activeStays,
    activeSessions,
    pendingRequests,
    inProgressRequests,
    completedRequestsToday,
  }));
});

// GET /api/admin/rooms
adminRoutes.get('/rooms', requireAdmin, async (_req: Request, res: Response) => {
  res.json(successResponse({ rooms: memoryStore.rooms }));
});

// POST /api/admin/rooms
adminRoutes.post('/rooms', requireAdmin, async (req: Request, res: Response) => {
  const { number, floor, type, capacity, amenities, basePrice, description } = req.body || {};
  if (!number || !floor || !type) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'Room number, floor, and type are required', undefined, 400));
  }

  const existing = memoryStore.rooms.find(r => r.number === String(number));
  if (existing) {
    return res.status(409).json(errorResponse('DUPLICATE', `Room number ${number} already exists`, undefined, 409));
  }

  const qrId = generateSecureQrIdentifier(String(number));
  const newRoom = {
    id: `room_${number}`,
    number: String(number),
    floor: Number(floor),
    type: type as any,
    capacity: Number(capacity) || 2,
    amenities: amenities || ['wifi', 'tv', 'ac'],
    basePrice: Number(basePrice) || 8500,
    currency: 'INR',
    qrIdentifier: qrId,
    qrCodeUrl: `/r/${qrId}`,
    status: 'AVAILABLE' as const,
    description: description || `Room ${number}`,
  };

  memoryStore.rooms.push(newRoom);
  persistStore();

  return res.status(201).json(successResponse({ room: newRoom }));
});

// GET /api/admin/rooms/:id
adminRoutes.get('/rooms/:id', requireAdmin, async (req: Request, res: Response) => {
  const room = memoryStore.rooms.find(r => r.id === req.params.id || r.number === req.params.id);
  if (!room) return res.status(404).json(errorResponse('NOT_FOUND', 'Room not found', undefined, 404));
  res.json(successResponse({ room }));
});

// PATCH /api/admin/rooms/:id
adminRoutes.patch('/rooms/:id', requireAdmin, async (req: Request, res: Response) => {
  const room = memoryStore.rooms.find(r => r.id === req.params.id || r.number === req.params.id);
  if (!room) return res.status(404).json(errorResponse('NOT_FOUND', 'Room not found', undefined, 404));

  Object.assign(room, req.body);
  persistStore();
  res.json(successResponse({ room }));
});

// DELETE /api/admin/rooms/:id
adminRoutes.delete('/rooms/:id', requireAdmin, async (req: Request, res: Response) => {
  const idx = memoryStore.rooms.findIndex(r => r.id === req.params.id || r.number === req.params.id);
  if (idx === -1) return res.status(404).json(errorResponse('NOT_FOUND', 'Room not found', undefined, 404));

  memoryStore.rooms.splice(idx, 1);
  persistStore();
  res.json(successResponse({ message: 'Room deleted successfully' }));
});

// GET /api/admin/rooms/:id/qr
adminRoutes.get('/rooms/:id/qr', requireAdmin, async (req: Request, res: Response) => {
  const room = memoryStore.rooms.find(r => r.id === req.params.id || r.number === req.params.id);
  if (!room) return res.status(404).json(errorResponse('NOT_FOUND', 'Room not found', undefined, 404));

  const host = req.get('host') || 'localhost:3000';
  const protocol = req.protocol || 'http';
  const qrUrl = `${protocol}://${host}/r/${room.qrIdentifier}`;

  try {
    const dataUrl = await qrcode.toDataURL(qrUrl, { width: 400, margin: 2 });
    res.json(successResponse({ qrIdentifier: room.qrIdentifier, qrUrl, qrDataUrl: dataUrl }));
  } catch (err: any) {
    res.status(500).json(errorResponse('QR_GEN_ERROR', 'Failed to generate QR code', err.message, 500));
  }
});

// POST /api/admin/rooms/:id/regenerate-qr
adminRoutes.post('/rooms/:id/regenerate-qr', requireAdmin, async (req: Request, res: Response) => {
  const room = memoryStore.rooms.find(r => r.id === req.params.id || r.number === req.params.id);
  if (!room) return res.status(404).json(errorResponse('NOT_FOUND', 'Room not found', undefined, 404));

  room.qrIdentifier = generateSecureQrIdentifier(room.number);
  room.qrCodeUrl = `/r/${room.qrIdentifier}`;
  persistStore();

  res.json(successResponse({ room, message: 'QR code regenerated successfully' }));
});

// GET /api/admin/bookings
adminRoutes.get('/bookings', requireAdmin, async (_req: Request, res: Response) => {
  const enriched = memoryStore.bookings.map(b => {
    const guest = memoryStore.guests.find(g => g.id === b.guestId);
    const room = memoryStore.rooms.find(r => r.id === b.roomId);
    return {
      ...b,
      guestName: guest ? `${guest.firstName} ${guest.lastName}` : 'Guest',
      guestPhone: guest?.phone || '',
      roomNumber: room?.number || 'N/A',
      roomType: room?.type || 'STANDARD',
    };
  });
  res.json(successResponse({ bookings: enriched }));
});

// GET /api/admin/guests
adminRoutes.get('/guests', requireAdmin, async (_req: Request, res: Response) => {
  res.json(successResponse({ guests: memoryStore.guests }));
});

// POST /api/admin/guests
adminRoutes.post('/guests', requireAdmin, async (req: Request, res: Response) => {
  const { firstName, lastName, email, phone, nationality } = req.body || {};
  if (!firstName || !lastName || !phone) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'First name, last name, and phone are required', undefined, 400));
  }

  const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
  const normalizedPhone = cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`;

  const newGuest = {
    id: `gst_${Date.now()}`,
    firstName,
    lastName,
    email: email || `guest_${Date.now()}@resort.demo`,
    phone: normalizedPhone,
    nationality: nationality || 'Global',
  };

  memoryStore.guests.push(newGuest);
  persistStore();
  res.status(201).json(successResponse({ guest: newGuest }));
});

// GET /api/admin/guests/:id
adminRoutes.get('/guests/:id', requireAdmin, async (req: Request, res: Response) => {
  const guest = memoryStore.guests.find(g => g.id === req.params.id);
  if (!guest) return res.status(404).json(errorResponse('NOT_FOUND', 'Guest not found', undefined, 404));
  res.json(successResponse({ guest }));
});

// POST /api/admin/check-in
adminRoutes.post('/check-in', requireAdmin, async (req: Request, res: Response) => {
  const { bookingId } = req.body || {};
  const booking = memoryStore.bookings.find(b => b.id === bookingId);
  if (!booking) return res.status(404).json(errorResponse('NOT_FOUND', 'Booking not found', undefined, 404));

  booking.status = 'CHECKED_IN';
  const now = new Date();

  let stay = memoryStore.stays.find(s => s.bookingId === bookingId);
  if (!stay) {
    stay = {
      id: `sty_${Date.now()}`,
      bookingId: booking.id,
      roomId: booking.roomId,
      guestId: booking.guestId,
      checkInAt: now.toISOString(),
      checkOutAt: booking.checkOut,
      status: 'ACTIVE' as const,
      adults: 2,
      children: 0,
    };
    memoryStore.stays.push(stay);
  } else {
    stay.status = 'ACTIVE';
    stay.checkInAt = now.toISOString();
  }

  const room = memoryStore.rooms.find(r => r.id === booking.roomId);
  if (room) room.status = 'OCCUPIED';

  persistStore();
  res.json(successResponse({ booking, stay, message: 'Check-in successful' }));
});

// POST /api/admin/check-out
adminRoutes.post('/check-out', requireAdmin, async (req: Request, res: Response) => {
  const { stayId } = req.body || {};
  const stay = memoryStore.stays.find(s => s.id === stayId);
  if (!stay) return res.status(404).json(errorResponse('NOT_FOUND', 'Stay not found', undefined, 404));

  stay.status = 'CHECKED_OUT';
  stay.checkOutAt = new Date().toISOString();

  const booking = memoryStore.bookings.find(b => b.id === stay.bookingId);
  if (booking) booking.status = 'CHECKED_OUT';

  const room = memoryStore.rooms.find(r => r.id === stay.roomId);
  if (room) room.status = 'CLEANING';

  // Revoke all active guest sessions
  await revokeAllSessionsForStay(stayId, 'CHECKOUT');
  persistStore();

  res.json(successResponse({ stay, message: 'Check-out completed, room queued for cleaning' }));
});

// GET /api/admin/sessions
adminRoutes.get('/sessions', requireAdmin, async (req: Request, res: Response) => {
  const { stayId, status } = req.query;

  let sessions = [...memoryStore.sessions];
  if (stayId) sessions = sessions.filter(s => s.stayId === stayId);
  if (status && status !== 'ALL') sessions = sessions.filter(s => s.status === status);

  const enriched = sessions.map(s => {
    const stay = memoryStore.stays.find(st => st.id === s.stayId);
    const room = stay ? memoryStore.rooms.find(r => r.id === stay.roomId) : null;
    const guest = stay ? memoryStore.guests.find(g => g.id === stay.guestId) : null;
    return {
      ...s,
      roomNumber: room?.number || 'N/A',
      guestName: guest ? `${guest.firstName} ${guest.lastName}` : 'Guest',
    };
  });

  res.json(successResponse({ sessions: enriched }));
});

// POST /api/admin/sessions/:id/revoke
adminRoutes.post('/sessions/:id/revoke', requireAdmin, async (req: Request, res: Response) => {
  const reason = req.body.reason || 'ADMIN';
  await revokeSession(req.params.id, reason);
  persistStore();
  res.json(successResponse({ message: 'Session revoked successfully' }));
});

// POST /api/admin/sessions/stay/:stayId/revoke-all
adminRoutes.post('/sessions/stay/:stayId/revoke-all', requireAdmin, async (req: Request, res: Response) => {
  const count = await revokeAllSessionsForStay(req.params.stayId, 'ADMIN_BULK_REVOKE');
  persistStore();
  res.json(successResponse({ count, message: `Revoked ${count} active sessions` }));
});

// GET /api/admin/settings
adminRoutes.get('/settings', requireAdmin, async (_req: Request, res: Response) => {
  res.json(successResponse({ settings: memoryStore.settings }));
});

// PATCH /api/admin/settings
adminRoutes.patch('/settings', requireAdmin, async (req: Request, res: Response) => {
  const staff = (req as any).staff;
  if (staff.role !== 'SUPER_ADMIN') {
    return res.status(403).json(errorResponse('FORBIDDEN', 'Super Admin role required', undefined, 403));
  }

  for (const [key, val] of Object.entries(req.body || {})) {
    if (typeof val === 'string') {
      memoryStore.settings[key] = val;
      try {
        await prisma.resortSettings.upsert({
          where: { key },
          update: { value: val },
          create: { key, value: val },
        });
      } catch {}
    }
  }

  persistStore();
  res.json(successResponse({ settings: memoryStore.settings, message: 'Settings updated successfully' }));
});

// GET /api/admin/audit-logs
adminRoutes.get('/audit-logs', requireAdmin, async (req: Request, res: Response) => {
  const action = req.query.action as string;
  let logs = [...memoryStore.auditLogs];
  if (action && action !== 'ALL') logs = logs.filter(l => l.action === action);
  res.json(successResponse({ logs }));
});

// POST /api/admin/reset-db
adminRoutes.all('/reset-db', requireAdmin, async (_req: Request, res: Response) => {
  memoryStore.requests = [];
  memoryStore.conversations = [];
  memoryStore.messages = [];
  memoryStore.sessions = [];
  memoryStore.auditLogs = [];
  persistStore();
  res.cookie(GUEST_COOKIE_NAME, '', { maxAge: 0, path: '/' });
  res.json(successResponse({ message: 'Database, active chat history, and service requests wiped clean!' }));
});

// GET /api/admin/inventory
adminRoutes.get('/inventory', requireStaff, async (_req: Request, res: Response) => {
  try {
    const data = getInventoryIntelligence();
    res.json(successResponse(data));
  } catch (error: any) {
    res.status(500).json(errorResponse('INVENTORY_ERROR', 'Failed to calculate inventory intelligence metrics', error?.message, 500));
  }
});

// POST /api/admin/inventory/orders
adminRoutes.post('/inventory/orders', requireAdmin, async (req: Request, res: Response) => {
  const { action, itemId, quantity, vendorName, orderId } = req.body || {};

  if (!memoryStore.purchaseOrders) memoryStore.purchaseOrders = [];

  if (action === 'APPROVE' && orderId) {
    const order = memoryStore.purchaseOrders.find(o => o.id === orderId);
    if (!order) return res.status(404).json(errorResponse('NOT_FOUND', 'Order not found', undefined, 404));

    order.status = 'APPROVED';
    order.approvedAt = new Date().toISOString();

    if (order.items && order.items.length > 0) {
      for (const subItem of order.items) {
        const item = (memoryStore.inventoryItems || []).find(i => i.id === subItem.itemId);
        if (item) {
          item.currentStock = Math.round((item.currentStock + subItem.quantity) * 100) / 100;
          item.updatedAt = new Date().toISOString();
        }
      }
    } else if (order.itemId) {
      const item = (memoryStore.inventoryItems || []).find(i => i.id === order.itemId);
      if (item) {
        item.currentStock = Math.round((item.currentStock + order.quantity) * 100) / 100;
        item.updatedAt = new Date().toISOString();
      }
    }

    persistStore();
    return res.json(successResponse({ message: `Approved PO ${order.id}. Added stock across items.`, order }));
  }

  res.status(400).json(errorResponse('BAD_REQUEST', 'Unsupported action', undefined, 400));
});

// GET /api/admin/revenue
adminRoutes.get('/revenue', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const metrics = generateRevenueIntelligence();
    res.json(successResponse(metrics));
  } catch (error: any) {
    res.status(500).json(errorResponse('REVENUE_ERROR', 'Failed to generate revenue intelligence data', error?.message, 500));
  }
});

// POST /api/admin/revenue/apply
adminRoutes.post('/revenue/apply', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const result = applyDynamicRates();
    res.json(successResponse(result));
  } catch (error: any) {
    res.status(500).json(errorResponse('REVENUE_APPLY_ERROR', 'Failed to apply recommended pricing', error?.message, 500));
  }
});

// POST /api/admin/revenue/retrain
adminRoutes.post('/revenue/retrain', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const result = trainRevenueModel('MANUAL');
    res.json(successResponse(result));
  } catch (error: any) {
    res.status(500).json(errorResponse('REVENUE_RETRAIN_ERROR', 'Failed to retrain pricing model', error?.message, 500));
  }
});

// GET /api/admin/staff
adminRoutes.get('/staff', requireStaff, async (_req: Request, res: Response) => {
  res.json(successResponse({ staffMembers: memoryStore.staffMembers || [] }));
});

// POST /api/admin/staff
adminRoutes.post('/staff', requireAdmin, async (req: Request, res: Response) => {
  const { name, department, email, phone, role } = req.body || {};
  if (!name || !department) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'Name and Department are required', undefined, 400));
  }

  const newStaffId = `usr_${department.toLowerCase().slice(0, 2)}_${Date.now()}`;
  const newStaff = {
    id: newStaffId,
    name: name.trim(),
    email: email ? email.trim() : `${name.toLowerCase().replace(/\s+/g, '.')}@paradiseresort.com`,
    phone: phone ? phone.trim() : '+91-98765-0000',
    department: department.toUpperCase() as any,
    role: role ? role.trim() : `${department.charAt(0).toUpperCase() + department.slice(1).toLowerCase()} Specialist`,
    createdAt: new Date().toISOString(),
  };

  if (!memoryStore.staffMembers) memoryStore.staffMembers = [];
  memoryStore.staffMembers.push(newStaff);
  persistStore();

  res.json(successResponse({ message: `Staff member ${newStaff.name} registered.`, staff: newStaff }));
});

// GET /api/admin/staff/schedule
adminRoutes.get('/staff/schedule', requireAdmin, async (_req: Request, res: Response) => {
  const dates: Array<{ date: string; dayOfWeek: string; label: string }> = [];
  const now = new Date();
  const daysShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const dayOfWeek = daysShort[d.getDay()];
    const label = `${dayOfWeek}, ${monthsShort[d.getMonth()]} ${d.getDate()}`;
    dates.push({ date: dateStr, dayOfWeek, label });
  }

  const nextDayHealth = getNextDayStaffingHealth();
  res.json(successResponse({
    dates,
    staffMembers: memoryStore.staffMembers || [],
    shifts: (memoryStore.staffShifts || []).filter(s => s.status !== 'CANCELLED'),
    nextDayHealth,
  }));
});

// POST /api/admin/staff/schedule
adminRoutes.post('/staff/schedule', requireAdmin, async (req: Request, res: Response) => {
  const { action, date, staffId, shiftType } = req.body || {};
  if (!memoryStore.staffShifts) memoryStore.staffShifts = [];

  if (action === 'AUTO_ASSIGN') {
    const result = autoAssignRosterShifts(date);
    return res.json(successResponse(result));
  }

  if (action === 'ASSIGN_CELL') {
    if (!staffId || !date || !shiftType) {
      return res.status(400).json(errorResponse('VALIDATION_ERROR', 'staffId, date, and shiftType are required', undefined, 400));
    }
    const staffMember = (memoryStore.staffMembers || []).find(s => s.id === staffId);
    if (!staffMember) return res.status(404).json(errorResponse('NOT_FOUND', 'Staff member not found', undefined, 404));

    memoryStore.staffShifts = memoryStore.staffShifts.filter(s => !(s.staffId === staffId && s.date === date));

    if (shiftType !== 'OFF') {
      memoryStore.staffShifts.push({
        id: `shf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        staffId: staffMember.id,
        staffName: staffMember.name,
        department: staffMember.department,
        date,
        shiftType: shiftType as any,
        shiftHours: 8,
        status: 'SCHEDULED' as const,
      });
    }

    persistStore();
    return res.json(successResponse({
      message: shiftType === 'OFF' ? `Marked ${staffMember.name} as Off for ${date}.` : `Assigned ${staffMember.name} to ${shiftType} shift on ${date}.`,
    }));
  }

  res.status(400).json(errorResponse('BAD_REQUEST', 'Unsupported action', undefined, 400));
});

// GET /api/admin/staff/schedule-forecast
adminRoutes.get('/staff/schedule-forecast', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const data = getStaffScheduleIntelligence();
    res.json(successResponse(data));
  } catch (error: any) {
    res.status(500).json(errorResponse('STAFF_FORECAST_ERROR', 'Failed to generate forecast', error?.message, 500));
  }
});

// GET /api/admin/staff/rules
adminRoutes.get('/staff/rules', requireAdmin, async (_req: Request, res: Response) => {
  const rules = memoryStore.staffingRules || {
    frontDesk: { morning: 1, afternoon: 2, night: 1 },
    housekeeping: { morning: 2, afternoon: 1 },
    restaurant: { morning: 2, afternoon: 2 },
    maintenance: { morning: 1 },
  };
  res.json(successResponse({ rules }));
});

// POST /api/admin/staff/rules
adminRoutes.post('/staff/rules', requireAdmin, async (req: Request, res: Response) => {
  const { rules } = req.body || {};
  if (!rules || !rules.frontDesk || !rules.housekeeping || !rules.restaurant || !rules.maintenance) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'All department shift rules are required', undefined, 400));
  }

  memoryStore.staffingRules = {
    frontDesk: {
      morning: Math.max(Number(rules.frontDesk.morning) || 1, 1),
      afternoon: Math.max(Number(rules.frontDesk.afternoon) || 1, 1),
      night: Math.max(Number(rules.frontDesk.night) || 1, 1),
    },
    housekeeping: {
      morning: Math.max(Number(rules.housekeeping.morning) || 1, 1),
      afternoon: Math.max(Number(rules.housekeeping.afternoon) || 1, 1),
    },
    restaurant: {
      morning: Math.max(Number(rules.restaurant.morning) || 1, 1),
      afternoon: Math.max(Number(rules.restaurant.afternoon) || 1, 1),
    },
    maintenance: {
      morning: Math.max(Number(rules.maintenance.morning) || 1, 1),
    },
  };

  persistStore();
  res.json(successResponse({ message: 'Staffing configuration saved successfully!', rules: memoryStore.staffingRules }));
});
