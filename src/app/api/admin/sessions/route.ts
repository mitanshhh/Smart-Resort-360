import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';

export async function GET(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff || (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN')) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Admin role required', undefined, 403),
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const stayId = searchParams.get('stayId');
  const status = searchParams.get('status');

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

  return NextResponse.json(successResponse({ sessions: enriched }));
}
