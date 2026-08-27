import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { revokeSession } from '@/lib/session/session';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const staff = await validateStaffSession();
  if (!staff || (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN')) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Admin role required', undefined, 403),
      { status: 403 }
    );
  }

  const { id } = params;
  const body = await request.json().catch(() => ({}));
  const reason = body.reason || 'ADMIN_REVOKED';

  await revokeSession(id, reason);

  memoryStore.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    actorId: staff.id,
    actorType: 'USER',
    action: 'SESSION_REVOKED',
    resource: 'GuestSession',
    resourceId: id,
    timestamp: new Date().toISOString(),
    result: 'SUCCESS',
    metadata: { reason },
  });

  return NextResponse.json(
    successResponse({ message: 'Session revoked successfully' })
  );
}
