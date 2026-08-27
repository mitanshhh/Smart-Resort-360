import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';

export async function DELETE(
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
  const index = memoryStore.guests.findIndex(g => g.id === id);
  if (index === -1) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Guest profile not found', undefined, 404),
      { status: 404 }
    );
  }

  // Remove guest
  memoryStore.guests.splice(index, 1);

  // Revoke active stays and sessions
  const stays = memoryStore.stays.filter(s => s.guestId === id);
  stays.forEach(s => {
    s.status = 'CLOSED';
    memoryStore.sessions.forEach(sess => {
      if (sess.stayId === s.id) {
        sess.status = 'REVOKED';
        sess.revokedReason = 'GUEST_DELETED';
      }
    });
  });

  return NextResponse.json(successResponse({ message: 'Guest deleted successfully' }));
}
