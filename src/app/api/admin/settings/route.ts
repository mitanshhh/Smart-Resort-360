import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';
import { prisma } from '@/lib/db/prisma';

export async function GET() {
  const staff = await validateStaffSession();
  if (!staff || (staff.role !== 'ADMIN' && staff.role !== 'SUPER_ADMIN')) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Admin role required', undefined, 403),
      { status: 403 }
    );
  }

  return NextResponse.json(successResponse({ settings: memoryStore.settings }));
}

export async function PATCH(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff || staff.role !== 'SUPER_ADMIN') {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Super Admin role required', undefined, 403),
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  for (const [key, val] of Object.entries(body)) {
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

  return NextResponse.json(
    successResponse({
      settings: memoryStore.settings,
      message: 'Settings updated successfully',
    })
  );
}
