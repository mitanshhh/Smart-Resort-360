import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';

export async function GET() {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff session required', undefined, 401),
      { status: 401 }
    );
  }

  const rules = memoryStore.staffingRules || {
    frontDesk: { morning: 1, afternoon: 2, night: 1 },
    housekeeping: { morning: 2, afternoon: 1 },
    restaurant: { morning: 2, afternoon: 2 },
    maintenance: { morning: 1 },
  };

  return NextResponse.json(successResponse({ rules }));
}

export async function POST(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff session required', undefined, 401),
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const { rules } = body;

  if (!rules || !rules.frontDesk || !rules.housekeeping || !rules.restaurant || !rules.maintenance) {
    return NextResponse.json(
      errorResponse('VALIDATION_ERROR', 'All department shift rules are required', undefined, 400),
      { status: 400 }
    );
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

  return NextResponse.json(
    successResponse({
      message: 'Staffing configuration saved successfully!',
      rules: memoryStore.staffingRules,
    })
  );
}
