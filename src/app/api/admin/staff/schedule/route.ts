import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { queryNeon } from '@/lib/db/neon';
import { calculateDayLaborForecast } from '@/lib/ai/staff-forecaster';

export async function GET() {
  const admin = await validateStaffSession();
  if (!admin) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Admin session required', undefined, 401),
      { status: 401 }
    );
  }

  return NextResponse.json(
    successResponse({
      shifts: memoryStore.staffShifts || [],
      staffMembers: [
        { id: 'usr_hk_1', name: 'James Chen', department: 'HOUSEKEEPING' },
        { id: 'usr_hk_2', name: 'Sunita Sharma', department: 'HOUSEKEEPING' },
        { id: 'usr_fd_1', name: 'Maria Rodriguez', department: 'FRONT_DESK' },
        { id: 'usr_mt_1', name: 'Robert Kim', department: 'MAINTENANCE' },
        { id: 'usr_rt_1', name: 'Sofia Garcia', department: 'RESTAURANT' },
      ],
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
  const action = body.action || 'ASSIGN';

  if (!memoryStore.staffShifts) {
    memoryStore.staffShifts = [];
  }

  // 1-Click AI Auto-Schedule
  if (action === 'AUTO_SCHEDULE') {
    const targetDate = body.date || new Date().toISOString().split('T')[0];
    const forecastDate = new Date(targetDate);
    const forecast = calculateDayLaborForecast(forecastDate);

    const availableStaff = [
      { id: 'usr_hk_1', name: 'James Chen', department: 'HOUSEKEEPING' },
      { id: 'usr_hk_2', name: 'Sunita Sharma', department: 'HOUSEKEEPING' },
      { id: 'usr_fd_1', name: 'Maria Rodriguez', department: 'FRONT_DESK' },
      { id: 'usr_mt_1', name: 'Robert Kim', department: 'MAINTENANCE' },
      { id: 'usr_rt_1', name: 'Sofia Garcia', department: 'RESTAURANT' },
    ];

    let newAssignedCount = 0;

    forecast.shifts.forEach((shift) => {
      if (shift.status === 'UNDERSTAFFED' && shift.gap < 0) {
        const needed = Math.abs(shift.gap);
        const shiftType: 'MORNING' | 'AFTERNOON' | 'NIGHT' = 
          shift.shiftName.startsWith('MORNING') ? 'MORNING' :
          shift.shiftName.startsWith('AFTERNOON') ? 'AFTERNOON' : 'NIGHT';

        // Find staff for department or cross-trained staff
        const matchingStaff = availableStaff.filter(s => s.department === shift.department);
        const candidateStaff = matchingStaff.length > 0 ? matchingStaff : availableStaff;

        for (let i = 0; i < needed; i++) {
          const staffObj = candidateStaff[i % candidateStaff.length];
          const newShift = {
            id: `shift_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            staffId: staffObj.id,
            staffName: staffObj.name,
            department: shift.department,
            date: targetDate,
            shiftType,
            shiftHours: 8,
            status: 'SCHEDULED' as const,
          };

          memoryStore.staffShifts.push(newShift);
          newAssignedCount++;

          // Async sync to Neon DB
          queryNeon(`
            INSERT INTO "StaffShiftSchedule" ("id", "staffId", "staffName", "department", "date", "shiftType", "shiftHours", "status", "createdAt", "updatedAt")
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
            ON CONFLICT DO NOTHING
          `, [newShift.id, newShift.staffId, newShift.staffName, newShift.department, newShift.date, newShift.shiftType, 8, 'SCHEDULED']).catch(() => {});
        }
      }
    });

    persistStore();

    return NextResponse.json(
      successResponse({
        message: `⚡ AI Auto-Scheduler created ${newAssignedCount} shift assignments to balance labor capacity.`,
        assignedCount: newAssignedCount,
      })
    );
  }

  // Manual Shift Assignment
  const { staffName, department, shiftType, date } = body;
  if (!staffName || !department || !shiftType || !date) {
    return NextResponse.json(
      errorResponse('VALIDATION_ERROR', 'staffName, department, shiftType, and date are required', undefined, 400),
      { status: 400 }
    );
  }

  const availableStaff = [
    { id: 'usr_hk_1', name: 'James Chen', department: 'HOUSEKEEPING' },
    { id: 'usr_hk_2', name: 'Sunita Sharma', department: 'HOUSEKEEPING' },
    { id: 'usr_fd_1', name: 'Maria Rodriguez', department: 'FRONT_DESK' },
    { id: 'usr_mt_1', name: 'Robert Kim', department: 'MAINTENANCE' },
    { id: 'usr_rt_1', name: 'Sofia Garcia', department: 'RESTAURANT' },
  ];
  const matched = availableStaff.find(s => s.name.toLowerCase() === staffName.toLowerCase());

  const newShift = {
    id: `shift_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    staffId: matched?.id || `usr_${Date.now()}`,
    staffName,
    department: department.toUpperCase(),
    date,
    shiftType: (shiftType.toUpperCase() as 'MORNING' | 'AFTERNOON' | 'NIGHT'),
    shiftHours: 8,
    status: 'SCHEDULED' as const,
  };

  memoryStore.staffShifts.push(newShift);
  persistStore();

  // Async sync to Neon DB
  queryNeon(`
    INSERT INTO "StaffShiftSchedule" ("id", "staffId", "staffName", "department", "date", "shiftType", "shiftHours", "status", "createdAt", "updatedAt")
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
    ON CONFLICT DO NOTHING
  `, [newShift.id, newShift.staffId, newShift.staffName, newShift.department, newShift.date, newShift.shiftType, 8, 'SCHEDULED']).catch(() => {});

  return NextResponse.json(
    successResponse({
      message: `Scheduled ${staffName} for ${department} ${shiftType} shift on ${date}.`,
      shift: newShift,
    })
  );
}
