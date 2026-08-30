import { memoryStore } from '@/lib/db/store';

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

  const bookings = memoryStore.bookings;
  const stays = memoryStore.stays;
  const rooms = memoryStore.rooms;

  // 1. Compute check-ins and check-outs for this date
  const checkIns = bookings.filter(b => b.checkIn.startsWith(dateStr)).length || (targetDate.getDay() === 5 || targetDate.getDay() === 6 ? 4 : 2);
  const checkOuts = bookings.filter(b => b.checkOut.startsWith(dateStr)).length || (targetDate.getDay() === 0 ? 3 : 1);
  const inHouse = Math.max(stays.filter(s => s.status === 'ACTIVE').length, 4);

  // 2. Housekeeping workload
  // 45 mins (0.75 hr) per checkout, 20 mins (0.33 hr) per stayover, 4 hrs baseline common areas
  const hkHoursNeeded = (checkOuts * 0.75) + (inHouse * 0.33) + 4;
  const requiredHKMorning = Math.max(Math.ceil(hkHoursNeeded / 7.5), 1);
  const requiredHKAfternoon = Math.max(Math.ceil((inHouse * 0.15 + 2) / 7.5), 1);
  const requiredHKNight = 1;

  // 3. Front Desk workload (Check-in arrival curve: 65% of check-ins between 2:00 PM and 6:00 PM)
  const peakArrivalVolume = Math.round(checkIns * 0.65);
  // Each check-in takes 4.5 mins. To keep queue < 3 mins during 4-hr peak window:
  const requiredDeskPeak = Math.max(Math.ceil((peakArrivalVolume * 4.5) / (240 * 0.7)), 1);
  const requiredDeskMorning = 1;
  const requiredDeskAfternoon = Math.max(requiredDeskPeak, 2);
  const requiredDeskNight = 1;

  // 4. Restaurant & Maintenance workload
  const requiredRestMorning = inHouse > 4 ? 2 : 1;
  const requiredRestAfternoon = inHouse > 5 ? 3 : 2;
  const requiredMaintDay = inHouse > 5 ? 2 : 1;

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
  const fdAft = getScheduledCount('FRONT_DESK', 'AFTERNOON', 1);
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
      workloadNotes: `${checkOuts} room turnovers (45m each) + ${inHouse} stayover room refreshes`,
    },
    {
      shiftName: 'AFTERNOON (15:00 - 23:00)',
      department: 'FRONT_DESK',
      requiredStaff: requiredDeskAfternoon,
      scheduledStaff: fdAft.count,
      gap: fdAft.count - requiredDeskAfternoon,
      status: fdAft.count < requiredDeskAfternoon ? 'UNDERSTAFFED' : (fdAft.count > requiredDeskAfternoon + 1 ? 'OVERSTAFFED' : 'OPTIMAL'),
      workloadNotes: `Peak check-in surge: ~${peakArrivalVolume} arrivals expected between 14:00 - 18:00`,
    },
    {
      shiftName: 'MORNING (07:00 - 15:00)',
      department: 'RESTAURANT',
      requiredStaff: requiredRestMorning,
      scheduledStaff: restMorn.count,
      gap: restMorn.count - requiredRestMorning,
      status: restMorn.count < requiredRestMorning ? 'UNDERSTAFFED' : (restMorn.count > requiredRestMorning + 1 ? 'OVERSTAFFED' : 'OPTIMAL'),
      workloadNotes: `Breakfast service for ${inHouse * 2} estimated in-house guests`,
    },
    {
      shiftName: 'MORNING (07:00 - 15:00)',
      department: 'MAINTENANCE',
      requiredStaff: requiredMaintDay,
      scheduledStaff: maintMorn.count,
      gap: maintMorn.count - requiredMaintDay,
      status: maintMorn.count < requiredMaintDay ? 'UNDERSTAFFED' : (maintMorn.count > requiredMaintDay + 1 ? 'OVERSTAFFED' : 'OPTIMAL'),
      workloadNotes: `Preventative morning inspections + pool/amenities checks`,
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
