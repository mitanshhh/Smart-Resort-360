import { NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';

export async function GET() {
  const staff = await validateStaffSession();
  if (!staff || (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN' && staff.role !== 'FRONT_DESK')) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Admin role required', undefined, 403),
      { status: 403 }
    );
  }

  const totalRooms = memoryStore.rooms.length;
  const occupiedRooms = memoryStore.rooms.filter(r => r.status === 'OCCUPIED').length;
  const availableRooms = memoryStore.rooms.filter(r => r.status === 'AVAILABLE').length;
  const cleaningRooms = memoryStore.rooms.filter(r => r.status === 'CLEANING').length;
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const activeStays = memoryStore.stays.filter(s => s.status === 'ACTIVE').length;
  const activeSessions = memoryStore.sessions.filter(s => s.status === 'ACTIVE').length;
  const pendingRequests = memoryStore.requests.filter(r => r.status === 'PENDING').length;
  const inProgressRequests = memoryStore.requests.filter(r => r.status === 'IN_PROGRESS' || r.status === 'ACCEPTED').length;

  const today = new Date().toISOString().split('T')[0];
  const todayCheckIns = memoryStore.stays.filter(s => s.checkInAt?.startsWith(today)).length;
  const todayCheckOuts = memoryStore.stays.filter(s => s.checkOutAt?.startsWith(today)).length;

  const recentRequests = memoryStore.requests.slice(0, 5).map(r => {
    const room = memoryStore.rooms.find(rm => rm.id === r.roomId);
    return {
      ...r,
      roomNumber: room?.number || '101',
    };
  });

  const recentStays = memoryStore.stays.slice(0, 5).map(s => {
    const guest = memoryStore.guests.find(g => g.id === s.guestId);
    const room = memoryStore.rooms.find(r => r.id === s.roomId);
    return {
      id: s.id,
      guestName: guest ? `${guest.firstName} ${guest.lastName}` : 'Guest',
      roomNumber: room?.number || '101',
      checkIn: s.checkInAt,
      checkOut: s.checkOutAt,
      status: s.status,
    };
  });

  return NextResponse.json(
    successResponse({
      stats: {
        occupancyRate,
        totalRooms,
        occupiedRooms,
        availableRooms,
        cleaningRooms,
        activeStays,
        activeSessions,
        pendingRequests,
        inProgressRequests,
        todayCheckIns,
        todayCheckOuts,
      },
      recentRequests,
      recentStays,
    })
  );
}
