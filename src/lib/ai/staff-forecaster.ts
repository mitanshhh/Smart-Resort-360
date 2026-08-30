import { memoryStore, persistStore } from '@/lib/db/store';

export interface ShiftRequirement {
  shiftName: 'MORNING (07:00 - 15:00)' | 'AFTERNOON (15:00 - 23:00)' | 'NIGHT (23:00 - 07:00)';
  department: 'HOUSEKEEPING' | 'FRONT_DESK' | 'MAINTENANCE' | 'RESTAURANT';
  requiredStaff: number;
  scheduledStaff: number;
  gap: number; // positive = overstaffed, negative = understaffed
  status: 'OPTIMAL' | 'UNDERSTAFFED' | 'OVERSTAFFED';
  workloadNotes: string;
}

export interface DayLaborForecast {
  date: string;
  dayOfWeek: string;
  expectedCheckIns: number;
  expectedCheckOuts: number;
  inHouseStays: number;
  peakArrivalWindow: string; // "14:00 - 18:00"
  peakArrivalVolume: number;
  shifts: ShiftRequirement[];
  totalLaborHoursNeeded: number;
  totalLaborHoursScheduled: number;
  understaffingAlerts: string[];
  overstaffingWasteAlerts: string[];
  estimatedPayrollWasteINR: number;
}

export interface StaffScheduleIntelligence {
  forecastDate: string;
  dayForecasts: DayLaborForecast[];
  summary: {
    totalRequiredHours7Days: number;
    totalScheduledHours7Days: number;
    netLaborEfficiencyScore: number; // 0 to 100%
    activeAlertsCount: number;
  };
  onDutyStaff: {
    id: string;
    name: string;
    department: string;
    currentActiveTasks: number;
    recommendForNextTask: boolean;
  }[];
}

/**
 * Calculates labor demand and shift requirements for a specific target date based on real bookings.
 */
export function calculateDayLaborForecast(targetDate: Date): DayLaborForecast {
  const dateStr = targetDate.toISOString().split('T')[0];
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayOfWeek = days[targetDate.getDay()];

  const bookings = memoryStore.bookings || [];
  const stays = memoryStore.stays || [];
  const rooms = memoryStore.rooms || [];
  const guests = memoryStore.guests || [];

  // 1. Compute real check-ins and check-outs for this date
  const dayBookingsCheckIn = bookings.filter(b => b.checkIn.startsWith(dateStr) && b.status !== 'CANCELLED');
  const dayBookingsCheckOut = bookings.filter(b => b.checkOut.startsWith(dateStr) && b.status !== 'CANCELLED');
  const checkIns = dayBookingsCheckIn.length;
  const checkOuts = dayBookingsCheckOut.length;
  const inHouse = Math.max(stays.filter(s => s.status === 'ACTIVE').length, 3);
  const peakArrivalVolume = checkIns;

  // 2. Load configurable staffing rules from memoryStore
  const rules = memoryStore.staffingRules || {
    frontDesk: { morning: 1, afternoon: 2, night: 1 },
    housekeeping: { morning: 2, afternoon: 1 },
    restaurant: { morning: 2, afternoon: 2 },
    maintenance: { morning: 1 },
  };

  // Turnovers require 45m deep clean; stayovers require 20m refresh
  const requiredHKMorning = checkOuts >= 2 ? Math.max(rules.housekeeping.morning + 1, 2) : rules.housekeeping.morning;
  const requiredHKAfternoon = rules.housekeeping.afternoon;
  const requiredHKNight = 1;

  // 3. Front Desk workload
  const requiredDeskMorning = rules.frontDesk.morning;
  const requiredDeskAfternoon = checkIns >= 2 ? rules.frontDesk.afternoon : Math.max(rules.frontDesk.morning, 1);
  const requiredDeskNight = rules.frontDesk.night;

  // 4. Restaurant & Maintenance workload
  const requiredRestMorning = rules.restaurant.morning;
  const requiredRestAfternoon = rules.restaurant.afternoon;
  const requiredMaintDay = rules.maintenance.morning;

  // 5. Compare with current staff roster from resort store
  const getScheduledCount = (dept: string, shiftType: 'MORNING' | 'AFTERNOON' | 'NIGHT', defaultCount: number) => {
    const storeShifts = (memoryStore.staffShifts || []).filter(
      s => s.date === dateStr && s.department === dept && s.shiftType === shiftType && s.status !== 'CANCELLED'
    );
    if (storeShifts.length > 0) {
      return { count: storeShifts.length, names: storeShifts.map(s => s.staffName) };
    }
    return { count: defaultCount, names: [] };
  };

  const hkMorn = getScheduledCount('HOUSEKEEPING', 'MORNING', 2);
  const fdAft = getScheduledCount('FRONT_DESK', 'AFTERNOON', 2);
  const restMorn = getScheduledCount('RESTAURANT', 'MORNING', 2);
  const maintMorn = getScheduledCount('MAINTENANCE', 'MORNING', 1);

  const shifts: ShiftRequirement[] = [
    {
      shiftName: 'MORNING (07:00 - 15:00)',
      department: 'HOUSEKEEPING',
      requiredStaff: requiredHKMorning,
      scheduledStaff: hkMorn.count,
      gap: hkMorn.count - requiredHKMorning,
      status: hkMorn.count < requiredHKMorning ? 'UNDERSTAFFED' : (hkMorn.count > requiredHKMorning + 1 ? 'OVERSTAFFED' : 'OPTIMAL'),
      workloadNotes: checkOuts > 0 ? `${checkOuts} room turnover(s) + ${inHouse} stayover refreshes` : `${inHouse} stayover room refreshes`,
    },
    {
      shiftName: 'AFTERNOON (15:00 - 23:00)',
      department: 'FRONT_DESK',
      requiredStaff: requiredDeskAfternoon,
      scheduledStaff: fdAft.count,
      gap: fdAft.count - requiredDeskAfternoon,
      status: fdAft.count < requiredDeskAfternoon ? 'UNDERSTAFFED' : (fdAft.count > requiredDeskAfternoon + 1 ? 'OVERSTAFFED' : 'OPTIMAL'),
      workloadNotes: checkIns > 0 ? `${checkIns} arrival(s) expected during afternoon window` : 'General guest concierge and in-house inquiries',
    },
    {
      shiftName: 'MORNING (07:00 - 15:00)',
      department: 'RESTAURANT',
      requiredStaff: requiredRestMorning,
      scheduledStaff: restMorn.count,
      gap: restMorn.count - requiredRestMorning,
      status: restMorn.count < requiredRestMorning ? 'UNDERSTAFFED' : (restMorn.count > requiredRestMorning + 1 ? 'OVERSTAFFED' : 'OPTIMAL'),
      workloadNotes: `Breakfast service for ${inHouse * 2} in-house guests`,
    },
    {
      shiftName: 'MORNING (07:00 - 15:00)',
      department: 'MAINTENANCE',
      requiredStaff: requiredMaintDay,
      scheduledStaff: maintMorn.count,
      gap: maintMorn.count - requiredMaintDay,
      status: maintMorn.count < requiredMaintDay ? 'UNDERSTAFFED' : (maintMorn.count > requiredMaintDay + 1 ? 'OVERSTAFFED' : 'OPTIMAL'),
      workloadNotes: `Morning resort facilities inspections & pool system diagnostics`,
    }
  ];

  const totalHoursNeeded = shifts.reduce((sum, s) => sum + s.requiredStaff * 8, 0);
  const totalHoursScheduled = shifts.reduce((sum, s) => sum + s.scheduledStaff * 8, 0);

  const understaffingAlerts: string[] = [];
  const overstaffingWasteAlerts: string[] = [];
  let estimatedPayrollWasteINR = 0;

  shifts.forEach(s => {
    if (s.status === 'UNDERSTAFFED') {
      understaffingAlerts.push(
        `Understaffing Risk: ${s.department} during ${s.shiftName.split(' ')[0]} requires ${s.requiredStaff} staff but only ${s.scheduledStaff} scheduled. Risk: ${s.workloadNotes}.`
      );
    } else if (s.status === 'OVERSTAFFED') {
      const surplusHours = s.gap * 8;
      const wasteInr = surplusHours * 200; // ~₹200/hr hospitality staff wage
      estimatedPayrollWasteINR += wasteInr;
      overstaffingWasteAlerts.push(
        `Payroll Waste Warning: ${s.department} during ${s.shiftName.split(' ')[0]} has ${s.gap} surplus staff. Estimated avoidable payroll: ₹${wasteInr.toLocaleString('en-IN')}.`
      );
    }
  });

  return {
    date: dateStr,
    dayOfWeek,
    expectedCheckIns: checkIns,
    expectedCheckOuts: checkOuts,
    inHouseStays: inHouse,
    peakArrivalWindow: '14:00 - 18:00',
    peakArrivalVolume,
    shifts,
    totalLaborHoursNeeded: totalHoursNeeded,
    totalLaborHoursScheduled: totalHoursScheduled,
    understaffingAlerts,
    overstaffingWasteAlerts,
    estimatedPayrollWasteINR,
  };
}

/**
 * Returns full multi-day staff schedule intelligence and real-time on-duty staff load.
 */
export function getStaffScheduleIntelligence(): StaffScheduleIntelligence {
  const now = new Date();
  const dayForecasts: DayLaborForecast[] = [];

  for (let i = 0; i < 5; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    dayForecasts.push(calculateDayLaborForecast(d));
  }

  const totalNeeded = dayForecasts.reduce((sum, d) => sum + d.totalLaborHoursNeeded, 0);
  const totalScheduled = dayForecasts.reduce((sum, d) => sum + d.totalLaborHoursScheduled, 0);
  const efficiencyScore = Math.round(Math.min((totalNeeded / Math.max(totalScheduled, 1)) * 100, 98));

  // On-duty staff active task queue load
  const activeRequests = memoryStore.requests.filter(r => r.status === 'PENDING' || r.status === 'IN_PROGRESS');
  
  const onDutyStaff = [
    { id: 'usr_hk_1', name: 'James Chen', department: 'HOUSEKEEPING', currentActiveTasks: 0, recommendForNextTask: true },
    { id: 'usr_hk_2', name: 'Sunita Sharma', department: 'HOUSEKEEPING', currentActiveTasks: 3, recommendForNextTask: false },
    { id: 'usr_fd_1', name: 'Maria Rodriguez', department: 'FRONT_DESK', currentActiveTasks: 1, recommendForNextTask: true },
    { id: 'usr_mt_1', name: 'Robert Kim', department: 'MAINTENANCE', currentActiveTasks: 2, recommendForNextTask: false },
    { id: 'usr_rt_1', name: 'Sofia Garcia', department: 'RESTAURANT', currentActiveTasks: 1, recommendForNextTask: true },
  ];

  // Recalculate based on real assigned requests
  onDutyStaff.forEach(s => {
    const count = activeRequests.filter(r => r.assignedStaffId === s.id).length;
    s.currentActiveTasks = count;
    s.recommendForNextTask = count <= 1;
  });

  return {
    forecastDate: now.toISOString().split('T')[0],
    dayForecasts,
    summary: {
      totalRequiredHours7Days: totalNeeded,
      totalScheduledHours7Days: totalScheduled,
      netLaborEfficiencyScore: efficiencyScore,
      activeAlertsCount: dayForecasts.reduce((sum, d) => sum + d.understaffingAlerts.length + d.overstaffingWasteAlerts.length, 0),
    },
    onDutyStaff,
  };
}

export interface NextDayStaffingHealth {
  date: string;
  dayOfWeek: string;
  expectedCheckIns: number;
  expectedCheckOuts: number;
  checkInGuestList: string[];
  checkOutGuestList: string[];
  peakArrivalWindow: string;
  isUnderstaffed: boolean;
  status: 'OPTIMAL' | 'UNDERSTAFFED_RISK';
  summaryAlert: string;
  unassignedShiftsCount: number;
  unassignedDetails: Array<{
    department: string;
    shiftName: string;
    deficit: number;
    reason: string;
  }>;
  laborEfficiencyScore: number;
  projectedLaborHours: number;
}

/**
 * Evaluates TOMORROW's expected check-ins, room turnovers, and peak arrival volume (14:00 - 18:00)
 * specifically to report whether the resort will be understaffed or optimal for the next day.
 */
export function getNextDayStaffingHealth(): NextDayStaffingHealth {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  const forecast = calculateDayLaborForecast(tomorrow);

  const tomorrowCheckIns = (memoryStore.bookings || []).filter(b => b.checkIn.startsWith(tomorrowStr) && b.status !== 'CANCELLED');
  const tomorrowCheckOuts = (memoryStore.bookings || []).filter(b => b.checkOut.startsWith(tomorrowStr) && b.status !== 'CANCELLED');

  const checkInGuestList = tomorrowCheckIns.map(b => {
    const guest = (memoryStore.guests || []).find(g => g.id === b.guestId);
    const room = (memoryStore.rooms || []).find(r => r.id === b.roomId);
    return `${guest ? `${guest.firstName} ${guest.lastName}` : 'Guest'} (Room ${room?.number || '101'})`;
  });

  const checkOutGuestList = tomorrowCheckOuts.map(b => {
    const guest = (memoryStore.guests || []).find(g => g.id === b.guestId);
    const room = (memoryStore.rooms || []).find(r => r.id === b.roomId);
    return `${guest ? `${guest.firstName} ${guest.lastName}` : 'Guest'} (Room ${room?.number || '101'})`;
  });

  const understaffedShifts = forecast.shifts.filter(s => s.status === 'UNDERSTAFFED');
  const isUnderstaffed = understaffedShifts.length > 0;

  const unassignedDetails = understaffedShifts.map(s => ({
    department: s.department,
    shiftName: s.shiftName,
    deficit: Math.abs(s.gap),
    reason: s.workloadNotes,
  }));

  const summaryAlert = isUnderstaffed
    ? `Operations Note (${forecast.dayOfWeek.slice(0, 3)}, ${forecast.date}): ${understaffedShifts[0].department} requires ${Math.abs(understaffedShifts[0].gap)} additional staff on duty for ${understaffedShifts[0].workloadNotes}.`
    : `Operations Note (${forecast.dayOfWeek.slice(0, 3)}, ${forecast.date}): Front Desk, Housekeeping, Restaurant, and Maintenance rosters are well balanced.`;

  return {
    date: forecast.date,
    dayOfWeek: forecast.dayOfWeek,
    expectedCheckIns: forecast.expectedCheckIns,
    expectedCheckOuts: forecast.expectedCheckOuts,
    checkInGuestList,
    checkOutGuestList,
    peakArrivalWindow: forecast.peakArrivalWindow,
    isUnderstaffed,
    status: isUnderstaffed ? 'UNDERSTAFFED_RISK' : 'OPTIMAL',
    summaryAlert,
    unassignedShiftsCount: unassignedDetails.reduce((sum, d) => sum + d.deficit, 0),
    unassignedDetails,
    laborEfficiencyScore: Math.min(Math.round((forecast.totalLaborHoursNeeded / Math.max(forecast.totalLaborHoursScheduled, 1)) * 100), 96),
    projectedLaborHours: forecast.totalLaborHoursScheduled,
  };
}

/**
 * AI Auto-Assign Algorithm:
 * Evaluates department workload requirements across 7 days, finds unassigned/understaffed positions,
 * and automatically assigns the best-suited available staff members to balance capacity.
 */
export function autoAssignRosterShifts(targetDateStr?: string): { success: boolean; assignedCount: number; message: string } {
  const datesToSchedule: string[] = [];
  if (targetDateStr) {
    datesToSchedule.push(targetDateStr);
  } else {
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      datesToSchedule.push(d.toISOString().split('T')[0]);
    }
  }

  let assignedCount = 0;
  const staffList = memoryStore.staffMembers || [];
  if (staffList.length === 0) return { success: false, assignedCount: 0, message: 'No staff registered in resort directory' };

  if (!memoryStore.staffShifts) {
    memoryStore.staffShifts = [];
  }

  datesToSchedule.forEach(dateStr => {
    const dObj = new Date(dateStr);
    const forecast = calculateDayLaborForecast(dObj);

    forecast.shifts.forEach(shift => {
      if (shift.status === 'UNDERSTAFFED' && shift.gap < 0) {
        const needed = Math.abs(shift.gap);
        const shiftType: 'MORNING' | 'AFTERNOON' | 'NIGHT' =
          shift.shiftName.startsWith('MORNING') ? 'MORNING' :
          shift.shiftName.startsWith('AFTERNOON') ? 'AFTERNOON' : 'NIGHT';

        // Find available staff for this department who aren't already scheduled on this day
        const existingShiftsForDay = memoryStore.staffShifts.filter(s => s.date === dateStr && s.status !== 'CANCELLED');
        const busyStaffIds = new Set(existingShiftsForDay.map(s => s.staffId));

        // Priority 1: same department & free
        let candidates = staffList.filter(s => s.department === shift.department && !busyStaffIds.has(s.id));
        // Priority 2: cross-department free staff
        if (candidates.length === 0) {
          candidates = staffList.filter(s => !busyStaffIds.has(s.id));
        }
        // Priority 3: any staff member
        if (candidates.length === 0) {
          candidates = staffList;
        }

        for (let i = 0; i < needed; i++) {
          const candidate = candidates[i % candidates.length];
          const newShift = {
            id: `shf_auto_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            staffId: candidate.id,
            staffName: candidate.name,
            department: shift.department,
            date: dateStr,
            shiftType,
            shiftHours: 8,
            status: 'SCHEDULED' as const,
          };
          memoryStore.staffShifts.push(newShift);
          busyStaffIds.add(candidate.id);
          assignedCount++;
        }
      }
    });
  });

  persistStore();
  return {
    success: true,
    assignedCount,
    message: `⚡ AI Auto-Scheduler paired and assigned ${assignedCount} shifts to optimal staff members.`,
  };
}
