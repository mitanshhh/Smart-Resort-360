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
  const action = searchParams.get('action');

  let logs = [...memoryStore.auditLogs];
  if (action && action !== 'ALL') {
    logs = logs.filter(l => l.action === action);
  }

  return NextResponse.json(successResponse({ logs }));
}
