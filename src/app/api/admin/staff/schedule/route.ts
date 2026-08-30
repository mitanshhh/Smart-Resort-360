import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { queryNeon } from '@/lib/db/neon';
import { getNextDayStaffingHealth, autoAssignRosterShifts, calculateDayLaborForecast } from '@/lib/ai/staff-forecaster';

export async function GET() {
  const admin = await validateStaffSession();
  if (!admin) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Admin session required', undefined, 401),
      { status: 401 }
    );
  }

  // Generate 7 consecutive dates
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

  return NextResponse.json(
    successResponse({
      dates,
      staffMembers: memoryStore.staffMembers || [],
      shifts: (memoryStore.staffShifts || []).filter(s => s.status !== 'CANCELLED'),
      nextDayHealth,
    })
  );
}

export async function POST(request: NextRequest) {
  const admin = await validateStaffSession();
  if (!admin) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Admin session required', undefined, 401),
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const action = body.action || 'ASSIGN_CELL';

  if (!memoryStore.staffShifts) {
    memoryStore.staffShifts = [];
  }

  // Action 1: 1-Click AI Auto-Assign
  if (action === 'AUTO_ASSIGN') {
    const result = autoAssignRosterShifts(body.date);
    return NextResponse.json(successResponse(result));
  }

  // Action 2: Quick Cell Assignment (From Grid)
  if (action === 'ASSIGN_CELL') {
    const { staffId, date, shiftType } = body;
    if (!staffId || !date || !shiftType) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'staffId, date, and shiftType are required', undefined, 400),
        { status: 400 }
      );
    }

    const staffMember = (memoryStore.staffMembers || []).find(s => s.id === staffId);
    if (!staffMember) {
      return NextResponse.json(
        errorResponse('NOT_FOUND', 'Staff member not found', undefined, 404),
        { status: 404 }
      );
    }

    // Remove any existing shift for this staff on this date
    memoryStore.staffShifts = memoryStore.staffShifts.filter(
      s => !(s.staffId === staffId && s.date === date)
    );

    if (shiftType !== 'OFF') {
      const newShift = {
        id: `shf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        staffId: staffMember.id,
        staffName: staffMember.name,
        department: staffMember.department,
        date,
        shiftType: shiftType as 'MORNING' | 'AFTERNOON' | 'NIGHT',
        shiftHours: 8,
        status: 'SCHEDULED' as const,
      };
      memoryStore.staffShifts.push(newShift);

      // Async sync to Neon DB
      queryNeon(`
        INSERT INTO "StaffShiftSchedule" ("id", "staffId", "staffName", "department", "date", "shiftType", "shiftHours", "status", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
        ON CONFLICT DO NOTHING
      `, [newShift.id, newShift.staffId, newShift.staffName, newShift.department, newShift.date, newShift.shiftType, 8, 'SCHEDULED']).catch(() => {});
    }

    persistStore();

    return NextResponse.json(
      successResponse({
        message: shiftType === 'OFF' 
          ? `Marked ${staffMember.name} as Off for ${date}.` 
          : `Assigned ${staffMember.name} to ${shiftType} shift on ${date}.`,
      })
    );
  }

  return NextResponse.json(
    errorResponse('BAD_REQUEST', 'Unsupported action', undefined, 400),
    { status: 400 }
  );
}
