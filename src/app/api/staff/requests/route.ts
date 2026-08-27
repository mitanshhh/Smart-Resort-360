import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';

export async function GET(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401),
      { status: 401 }
    );
  }

  // Auto-sync: Any room marked as CLEANING must have an active Housekeeping work order
  let hasNewCleaningTasks = false;
  memoryStore.rooms.forEach(room => {
    if (room.status === 'CLEANING') {
      const hasActiveTicket = memoryStore.requests.some(
        r => (r.roomId === room.id || r.roomId === room.number) && 
             r.type === 'HOUSEKEEPING' && 
             (r.status === 'PENDING' || r.status === 'IN_PROGRESS' || r.status === 'ACCEPTED')
      );
      if (!hasActiveTicket) {
        memoryStore.requests.unshift({
          id: `req_clean_${room.id}_${Date.now()}`,
          stayId: 'turnover',
          roomId: room.id,
          guestId: 'turnover',
          type: 'HOUSEKEEPING',
          description: `Room ${room.number}: Post-checkout deep turnover clean and sanitization required`,
          priority: 'HIGH',
          status: 'PENDING',
          source: 'system_turnover',
          createdAt: new Date().toISOString(),
        });
        hasNewCleaningTasks = true;
      }
    }
  });

  if (hasNewCleaningTasks) {
    persistStore();
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get('status');
  const typeFilter = searchParams.get('type');

  let requests = [...memoryStore.requests];

  // Auto-filter by staff department if not management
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

  return NextResponse.json(
    successResponse({
      requests: enrichedRequests,
    })
  );
}
