import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { revokeAllSessionsForStay } from '@/lib/session/session';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';

export async function POST(
  request: NextRequest,
  { params }: { params: { stayId: string } }
) {
  const staff = await validateStaffSession();
  if (!staff || (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN')) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Admin role required', undefined, 403),
      { status: 403 }
    );
  }

  const { stayId } = params;
  const body = await request.json().catch(() => ({}));
  const reason = body.reason || 'ADMIN_REVOKED_ALL';

  const count = await revokeAllSessionsForStay(stayId, reason);

  memoryStore.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    actorId: staff.id,
    actorType: 'USER',
    action: 'SESSION_REVOKED',
    resource: 'Stay',
    resourceId: stayId,
    timestamp: new Date().toISOString(),
    result: 'SUCCESS',
    metadata: { reason, count },
  });

  return NextResponse.json(
    successResponse({ count, message: `${count} session(s) revoked` })
  );
}
