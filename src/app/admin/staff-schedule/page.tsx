'use client';

import * as React from 'react';
import { 
  Users, 
  Clock, 
  Calendar, 
  AlertTriangle, 
  Sparkles, 
  CheckCircle2, 
  RefreshCw, 
  TrendingUp, 
  DollarSign, 
  Briefcase, 
  UserPlus, 
  Zap, 
  X, 
  Check, 
  ChevronRight,
  ShieldCheck,
  Building2,
  CalendarDays,
  Info,
  ChevronDown
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  department: string;
  role: string;
  avatarUrl?: string;
}

interface StaffShift {
  id: string;
  staffId?: string;
  staffName: string;
  department: string;
  date: string;
  shiftType: 'MORNING' | 'AFTERNOON' | 'NIGHT';
  shiftHours: number;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
}

interface NextDayHealth {
  date: string;
  dayOfWeek: string;
  expectedCheckIns: number;
  expectedCheckOuts: number;
  checkInGuestList?: string[];
  checkOutGuestList?: string[];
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

interface ScheduleDateItem {
  date: string;
  dayOfWeek: string;
  label: string;
}

interface StaffSchedulePageProps {
  hideHeader?: boolean;
}

export default function AdminStaffSchedulePage({ hideHeader = false }: StaffSchedulePageProps) {
  const [dates, setDates] = React.useState<ScheduleDateItem[]>([]);
  const [staffMembers, setStaffMembers] = React.useState<StaffMember[]>([]);
  const [shifts, setShifts] = React.useState<StaffShift[]>([]);
  const [nextDayHealth, setNextDayHealth] = React.useState<NextDayHealth | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [deptFilter, setDeptFilter] = React.useState<string>('ALL');
  const [autoAssigning, setAutoAssigning] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Configurable Staffing Rules State
  const [configurableRules, setConfigurableRules] = React.useState({
    frontDesk: { morning: 1, afternoon: 2, night: 1 },
    housekeeping: { morning: 2, afternoon: 1 },
    restaurant: { morning: 2, afternoon: 2 },
    maintenance: { morning: 1 },
  });
  const [savingRules, setSavingRules] = React.useState(false);

  // Add Staff Modal State
  const [isAddStaffOpen, setIsAddStaffOpen] = React.useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = React.useState(false);
  const [autoAssignMenuOpen, setAutoAssignMenuOpen] = React.useState(false);
  const [newStaffName, setNewStaffName] = React.useState('');
  const [newStaffDept, setNewStaffDept] = React.useState('FRONT_DESK');
  const [newStaffRole, setNewStaffRole] = React.useState('');
  const [newStaffEmail, setNewStaffEmail] = React.useState('');
  const [newStaffPhone, setNewStaffPhone] = React.useState('');
  const [savingStaff, setSavingStaff] = React.useState(false);

  // Cell Edit Modal State
  const [editingCell, setEditingCell] = React.useState<{
    staff: StaffMember;
    dateItem: ScheduleDateItem;
    currentShift?: StaffShift;
  } | null>(null);
  const [savingCell, setSavingCell] = React.useState(false);

  const fetchScheduleData = async () => {
    setLoading(true);
    try {
      const [res, rulesRes] = await Promise.all([
        fetch('/api/admin/staff/schedule'),
        fetch('/api/admin/staff/rules')
      ]);
      const json = await res.json();
      const rulesJson = await rulesRes.json();

      if (json.success && json.data) {
        setDates(json.data.dates || []);
        setStaffMembers(json.data.staffMembers || []);
        setShifts(json.data.shifts || []);
        setNextDayHealth(json.data.nextDayHealth || null);
      }
      if (rulesJson.success && rulesJson.data?.rules) {
        setConfigurableRules(rulesJson.data.rules);
      }
    } catch (e) {
      console.error('Fetch schedule error', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRules(true);
    try {
      const res = await fetch('/api/admin/staff/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rules: configurableRules }),
      });
      const json = await res.json();
      if (json.success) {
        setNotice('Staffing requirements saved & schedule recalculated!');
        setIsRulesModalOpen(false);
        setTimeout(() => setNotice(null), 4000);
        await fetchScheduleData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingRules(false);
    }
  };

  React.useEffect(() => {
    fetchScheduleData();
  }, []);

  const handleAutoAssign = async (targetDate?: string) => {
    setAutoAssigning(true);
    try {
      const res = await fetch('/api/admin/staff/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'AUTO_ASSIGN',
          date: targetDate,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setNotice(json.data?.message || '⚡ Shifts auto-assigned successfully.');
        setTimeout(() => setNotice(null), 4000);
        await fetchScheduleData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAutoAssigning(false);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim()) return;
    setSavingStaff(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newStaffName.trim(),
          department: newStaffDept,
          role: newStaffRole.trim(),
          email: newStaffEmail.trim(),
          phone: newStaffPhone.trim(),
        }),
      });
      const json = await res.json();
      if (json.success) {
        setNotice(`Added ${newStaffName} to resort staff roster.`);
        setTimeout(() => setNotice(null), 4000);
        setIsAddStaffOpen(false);
        setNewStaffName('');
        setNewStaffRole('');
        setNewStaffEmail('');
        setNewStaffPhone('');
        await fetchScheduleData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingStaff(false);
    }
  };

  const handleUpdateCellShift = async (shiftType: 'MORNING' | 'AFTERNOON' | 'NIGHT' | 'OFF') => {
    if (!editingCell) return;
    setSavingCell(true);
    try {
      const res = await fetch('/api/admin/staff/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ASSIGN_CELL',
          staffId: editingCell.staff.id,
          date: editingCell.dateItem.date,
          shiftType,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setNotice(json.data?.message || 'Shift updated.');
        setTimeout(() => setNotice(null), 3000);
        setEditingCell(null);
        await fetchScheduleData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingCell(false);
    }
  };

  const filteredStaff = staffMembers.filter(s => {
    if (deptFilter === 'ALL') return true;
    return s.department === deptFilter;
  });

  const getShiftForStaffDate = (staffId: string, dateStr: string): StaffShift | undefined => {
    return shifts.find(s => s.staffId === staffId && s.date === dateStr);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(p => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getDeptBadgeColor = (dept: string) => {
    switch (dept) {
      case 'HOUSEKEEPING': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'FRONT_DESK': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'RESTAURANT': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'MAINTENANCE': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'SPA': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* Top Header Bar or Embedded Action Bar */}
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                AI Staff Scheduling Assistant
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Calendar className="h-3 w-3 text-cyan-400" /> Weekly Roster Matrix
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-display mt-1">
              Staff Scheduling &amp; Roster Management
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Interactive weekly schedule grid with 1-click AI auto-assignment, instant shift editing, and tomorrow's coverage health monitor.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Target-Date Auto-Assign Menu */}
            <div className="relative">
              <Button
                variant="gradient"
                size="sm"
                onClick={() => setAutoAssignMenuOpen(!autoAssignMenuOpen)}
                disabled={autoAssigning}
                className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20"
              >
                <Zap className={`h-3.5 w-3.5 ${autoAssigning ? 'animate-spin' : ''}`} />
                <span>{autoAssigning ? 'Auto-Assigning...' : '⚡ Auto-Assign Shifts'}</span>
                <ChevronDown className="h-3 w-3 ml-0.5 opacity-80" />
              </Button>

              {autoAssignMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-2xl p-1.5 shadow-2xl z-30 space-y-1">
                  <button
                    onClick={() => {
                      setAutoAssignMenuOpen(false);
                      handleAutoAssign();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs text-white hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span>Auto-Assign Entire Week</span>
                    <span className="text-[10px] text-emerald-400 font-bold">7 Days</span>
                  </button>
                  {nextDayHealth && (
                    <button
                      onClick={() => {
                        setAutoAssignMenuOpen(false);
                        handleAutoAssign(nextDayHealth.date);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs text-white hover:bg-slate-800 flex items-center justify-between"
                    >
                      <span>Tomorrow Only</span>
                      <span className="text-[10px] text-cyan-400 font-bold">{nextDayHealth.dayOfWeek.slice(0, 3)}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsRulesModalOpen(true)}
              className="rounded-xl border-slate-700 text-slate-200 gap-1.5 text-xs hover:bg-slate-800"
            >
              <Info className="h-3.5 w-3.5 text-cyan-400" />
              <span>Staffing Rules</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddStaffOpen(true)}
              className="rounded-xl border-slate-700 text-slate-200 gap-1.5 text-xs hover:bg-slate-800"
            >
              <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
              <span>➕ Add New Staff</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchScheduleData}
              disabled={loading}
              className="rounded-xl border-slate-700 text-slate-200 p-2 text-xs hover:bg-slate-800"
              title="Refresh Roster"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      ) : (
        /* Clean Embedded Action Row when used in Hub - NO duplicate <h1>! */
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-300 font-bold flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-emerald-400" /> Weekly Roster Matrix
            </span>
            <span className="text-[11px] text-slate-500">• {staffMembers.length} Active Staff</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Button
                variant="gradient"
                size="sm"
                onClick={() => setAutoAssignMenuOpen(!autoAssignMenuOpen)}
                disabled={autoAssigning}
                className="rounded-xl text-xs gap-1.5 h-8 font-bold shadow-md shadow-emerald-500/20"
              >
                <Zap className={`h-3.5 w-3.5 ${autoAssigning ? 'animate-spin' : ''}`} />
                <span>{autoAssigning ? 'Assigning...' : '⚡ Auto-Assign'}</span>
                <ChevronDown className="h-3 w-3 ml-0.5 opacity-80" />
              </Button>

              {autoAssignMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-2xl p-1.5 shadow-2xl z-30 space-y-1">
                  <button
                    onClick={() => {
                      setAutoAssignMenuOpen(false);
                      handleAutoAssign();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs text-white hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span>Auto-Assign Entire Week</span>
                    <span className="text-[10px] text-emerald-400 font-bold">7 Days</span>
                  </button>
                  {nextDayHealth && (
                    <button
                      onClick={() => {
                        setAutoAssignMenuOpen(false);
                        handleAutoAssign(nextDayHealth.date);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs text-white hover:bg-slate-800 flex items-center justify-between"
                    >
                      <span>Tomorrow Only</span>
                      <span className="text-[10px] text-cyan-400 font-bold">{nextDayHealth.dayOfWeek.slice(0, 3)}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsRulesModalOpen(true)}
              className="rounded-xl border-slate-700 text-slate-200 gap-1.5 text-xs h-8 hover:bg-slate-800"
            >
              <Info className="h-3.5 w-3.5 text-cyan-400" />
              <span>Configure Rules</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddStaffOpen(true)}
              className="rounded-xl border-slate-700 text-slate-200 gap-1.5 text-xs h-8 hover:bg-slate-800"
            >
              <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
              <span>➕ Add Staff</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchScheduleData}
              disabled={loading}
              className="rounded-xl border-slate-700 text-slate-200 p-2 text-xs h-8 hover:bg-slate-800"
              title="Refresh Roster"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      )}

      {/* Floating Notice Toast */}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-between shadow-lg shadow-emerald-600/20 animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Two-Column Layout (Matching Image 5) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Column: Weekly Roster Matrix Grid (8 cols on XL) */}
        <div className="xl:col-span-8 space-y-4">
          
          {/* Department Filter Pills */}
          <div className="flex items-center justify-between gap-3 overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
              {['ALL', 'FRONT_DESK', 'HOUSEKEEPING', 'RESTAURANT', 'MAINTENANCE', 'SPA'].map((dept) => (
                <button
                  key={dept}
                  onClick={() => setDeptFilter(dept)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    deptFilter === dept
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {dept.replace('_', ' ')}
                </button>
              ))}
            </div>

            <span className="text-xs text-slate-400 font-medium whitespace-nowrap shrink-0">
              {filteredStaff.length} Staff Members
            </span>
          </div>

          {/* Roster Table Card */}
          <Card className="border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                {/* Header Row: Staff Column + 7 Dates */}
                <thead>
                  <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] text-slate-400 font-semibold">
                    <th className="py-3.5 px-4 min-w-[170px] sticky left-0 z-10 bg-slate-950/90 backdrop-blur-md">
                      Staff Member
                    </th>
                    {dates.map((d) => (
                      <th key={d.date} className="py-3.5 px-3 min-w-[115px] text-center font-medium border-l border-slate-800/60">
                        <div className="font-bold text-white text-xs">{d.dayOfWeek}</div>
                        <div className="text-[10px] text-slate-400">{d.label.split(', ')[1]}</div>
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* Staff Matrix Rows */}
                <tbody className="divide-y divide-slate-800/60">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500 text-xs">
                        No staff members found in this department. Click "➕ Add New Staff" to register one.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((staff) => (
                      <tr key={staff.id} className="hover:bg-slate-850/40 transition-colors group">
                        
                        {/* Staff Profile Cell */}
                        <td className="py-3 px-4 sticky left-0 z-10 bg-slate-900/95 backdrop-blur-md border-r border-slate-800/40">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-bold text-[11px] shrink-0 shadow-sm shadow-emerald-500/20">
                              {getInitials(staff.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-white text-xs truncate">{staff.name}</p>
                              <span className={`inline-block px-1.5 py-0.2 text-[9px] font-semibold uppercase rounded border ${getDeptBadgeColor(staff.department)}`}>
                                {staff.department.replace('_', ' ')}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 7 Shift Cells for This Staff */}
                        {dates.map((d) => {
                          const shift = getShiftForStaffDate(staff.id, d.date);
                          const isMorning = shift?.shiftType === 'MORNING';
                          const isAfternoon = shift?.shiftType === 'AFTERNOON';
                          const isNight = shift?.shiftType === 'NIGHT';

                          return (
                            <td key={d.date} className="p-2 border-l border-slate-800/40 text-center">
                              <button
                                onClick={() => setEditingCell({ staff, dateItem: d, currentShift: shift })}
                                className={`w-full py-2 px-1.5 rounded-xl text-[10px] font-bold transition-all transform hover:scale-[1.03] active:scale-[0.98] ${
                                  isMorning
                                    ? 'bg-blue-500/20 border border-blue-500/40 text-blue-300 hover:bg-blue-500/30'
                                    : isAfternoon
                                    ? 'bg-purple-500/20 border border-purple-500/40 text-purple-300 hover:bg-purple-500/30'
                                    : isNight
                                    ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                                    : 'bg-slate-800/30 border border-transparent text-slate-500 hover:bg-slate-800/60 hover:text-slate-300 hover:border-slate-700'
                                }`}
                                title="Click to edit shift"
                              >
                                {isMorning ? (
                                  <div>
                                    <div>Morning</div>
                                    <div className="text-[9px] opacity-75 font-normal">7am - 3pm</div>
                                  </div>
                                ) : isAfternoon ? (
                                  <div>
                                    <div>Afternoon</div>
                                    <div className="text-[9px] opacity-75 font-normal">3pm - 11pm</div>
                                  </div>
                                ) : isNight ? (
                                  <div>
                                    <div>Night</div>
                                    <div className="text-[9px] opacity-75 font-normal">11pm - 7am</div>
                                  </div>
                                ) : (
                                  <span className="text-slate-500">— Off</span>
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Shift Color Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1 px-1">
            <span className="font-semibold text-slate-300">Shift Legend:</span>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
              <span>Morning (07:00 - 15:00)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
              <span>Afternoon (15:00 - 23:00)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span>Night (23:00 - 07:00)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
              <span>Day Off</span>
            </div>
            <span className="text-[10px] text-slate-500 ml-auto">
              💡 Click any cell to reassign shift or mark day off
            </span>
          </div>
        </div>

        {/* Right Column: AI Insights & Tomorrow's Coverage Health (4 cols on XL) */}
        <div className="xl:col-span-4 space-y-4">
          
          {/* Card 1: Operations Briefing — Tomorrow */}
          <Card className={`border shadow-xl backdrop-blur-sm overflow-hidden ${
            nextDayHealth?.isUnderstaffed 
              ? 'border-amber-500/40 bg-amber-500/5' 
              : 'border-emerald-500/30 bg-emerald-500/5'
          }`}>
            <CardHeader className="p-4 border-b border-slate-800/60 pb-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-emerald-400" />
                  Front Office Briefing
                </span>
                {nextDayHealth?.isUnderstaffed ? (
                  <Badge variant="warning" className="text-[10px] uppercase font-bold gap-1">
                    <AlertTriangle className="h-3 w-3" /> Shift Deficit
                  </Badge>
                ) : (
                  <Badge variant="success" className="text-[10px] uppercase font-bold gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Balanced
                  </Badge>
                )}
              </div>
              <CardTitle className="text-sm font-bold text-white mt-1">
                Tomorrow's Operations ({nextDayHealth?.dayOfWeek}, {nextDayHealth?.date})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-2">
                <div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-semibold text-white">Expected Check-Ins ({nextDayHealth?.expectedCheckIns || 0})</span>
                    <span className="font-mono text-cyan-400 font-bold">{nextDayHealth?.peakArrivalWindow || '14:00 - 18:00'}</span>
                  </div>
                  {nextDayHealth?.checkInGuestList && nextDayHealth.checkInGuestList.length > 0 ? (
                    <div className="mt-1 text-[11px] text-slate-300 space-y-0.5">
                      {nextDayHealth.checkInGuestList.map((g, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          <span>{g}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 mt-0.5">No new arrivals scheduled</p>
                  )}
                </div>

                <div className="border-t border-slate-800/80 pt-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-semibold text-white">Turnover Departures ({nextDayHealth?.expectedCheckOuts || 0})</span>
                    <span className="text-[10px] text-slate-400 font-mono">By 11:00 AM</span>
                  </div>
                  {nextDayHealth?.checkOutGuestList && nextDayHealth.checkOutGuestList.length > 0 ? (
                    <div className="mt-1 text-[11px] text-slate-300 space-y-0.5">
                      {nextDayHealth.checkOutGuestList.map((g, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                          <span>{g}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 mt-0.5">No checkouts scheduled</p>
                  )}
                </div>
              </div>

              {nextDayHealth?.isUnderstaffed ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-amber-300 leading-snug">
                    {nextDayHealth.summaryAlert}
                  </p>
                  <Button
                    size="sm"
                    onClick={() => handleAutoAssign(nextDayHealth.date)}
                    disabled={autoAssigning}
                    className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl gap-2 h-9 shadow-md shadow-amber-600/20"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>Auto-Assign Tomorrow's Shift</span>
                  </Button>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 text-xs text-emerald-400 bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Front Desk, Housekeeping, Restaurant, and Maintenance shifts are fully staffed for tomorrow's guest turnover schedule.
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card 2: Labor Cost & Efficiency Predictor */}
          <Card className="border-slate-800 bg-slate-900/90 shadow-xl">
            <CardHeader className="p-4 border-b border-slate-800 pb-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                Labor Cost Predictor
              </span>
              <CardTitle className="text-sm font-bold text-white mt-0.5">
                Efficiency &amp; Overtime Health
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-white font-display">
                    {nextDayHealth?.laborEfficiencyScore || 92}%
                  </div>
                  <p className="text-[11px] text-slate-400">Projected Labor Efficiency</p>
                </div>
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                  Target Met
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 block">Overtime Risk</span>
                  <span className="font-bold text-emerald-400">Low (&lt; 2%)</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 block">Active Roster</span>
                  <span className="font-bold text-white">{staffMembers.length} Staff</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal 1: ➕ Add New Staff Member */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2 font-display">
                <UserPlus className="h-5 w-5 text-emerald-400" />
                <span>Register New Resort Staff</span>
              </h3>
              <button onClick={() => setIsAddStaffOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddStaff} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold uppercase">Full Name *</label>
                <Input
                  required
                  placeholder="e.g. Liam Patel"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold uppercase">Department *</label>
                <select
                  value={newStaffDept}
                  onChange={(e) => setNewStaffDept(e.target.value)}
                  className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  <option value="FRONT_DESK">FRONT DESK</option>
                  <option value="HOUSEKEEPING">HOUSEKEEPING</option>
                  <option value="RESTAURANT">RESTAURANT</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="SPA">SPA</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-semibold uppercase">Role / Job Title</label>
                <Input
                  placeholder="e.g. Concierge Associate"
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value)}
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold uppercase">Email</label>
                  <Input
                    type="email"
                    placeholder="staff@resort.com"
                    value={newStaffEmail}
                    onChange={(e) => setNewStaffEmail(e.target.value)}
                    className="mt-1 bg-slate-800 border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold uppercase">Phone</label>
                  <Input
                    placeholder="+91-98765-..."
                    value={newStaffPhone}
                    onChange={(e) => setNewStaffPhone(e.target.value)}
                    className="mt-1 bg-slate-800 border-slate-700 text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddStaffOpen(false)}
                  className="rounded-xl border-slate-700 text-slate-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="gradient"
                  disabled={savingStaff}
                  className="rounded-xl font-bold gap-1.5"
                >
                  {savingStaff ? 'Adding...' : 'Add to Roster'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Interactive Cell Shift Assignment Popover */}
      {editingCell && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Assign Shift</h3>
                <p className="text-[11px] text-slate-400">
                  {editingCell.staff.name} • {editingCell.dateItem.label}
                </p>
              </div>
              <button onClick={() => setEditingCell(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <button
                onClick={() => handleUpdateCellShift('MORNING')}
                disabled={savingCell}
                className="w-full p-3 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-300 hover:bg-blue-500/20 text-left flex items-center justify-between transition-all"
              >
                <div>
                  <div className="font-bold">🟦 Morning Shift</div>
                  <div className="text-[10px] text-slate-400">07:00 - 15:00 (8 Hours)</div>
                </div>
                {editingCell.currentShift?.shiftType === 'MORNING' && (
                  <Check className="h-4 w-4 text-blue-400" />
                )}
              </button>

              <button
                onClick={() => handleUpdateCellShift('AFTERNOON')}
                disabled={savingCell}
                className="w-full p-3 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-purple-300 hover:bg-purple-500/20 text-left flex items-center justify-between transition-all"
              >
                <div>
                  <div className="font-bold">🟪 Afternoon Shift</div>
                  <div className="text-[10px] text-slate-400">15:00 - 23:00 (8 Hours)</div>
                </div>
                {editingCell.currentShift?.shiftType === 'AFTERNOON' && (
                  <Check className="h-4 w-4 text-purple-400" />
                )}
              </button>

              <button
                onClick={() => handleUpdateCellShift('NIGHT')}
                disabled={savingCell}
                className="w-full p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 text-left flex items-center justify-between transition-all"
              >
                <div>
                  <div className="font-bold">🟨 Night Shift</div>
                  <div className="text-[10px] text-slate-400">23:00 - 07:00 (8 Hours)</div>
                </div>
                {editingCell.currentShift?.shiftType === 'NIGHT' && (
                  <Check className="h-4 w-4 text-amber-400" />
                )}
              </button>

              <button
                onClick={() => handleUpdateCellShift('OFF')}
                disabled={savingCell}
                className="w-full p-3 rounded-2xl bg-slate-800/40 border border-slate-700/60 text-slate-400 hover:bg-slate-800 hover:text-white text-left flex items-center justify-between transition-all"
              >
                <div>
                  <div className="font-bold">⬜ Day Off</div>
                  <div className="text-[10px] text-slate-500">Unscheduled / Rest Day</div>
                </div>
                {!editingCell.currentShift && (
                  <Check className="h-4 w-4 text-slate-400" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Configurable Staffing Rules Modal */}
      {isRulesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2 font-display">
                  <Info className="h-5 w-5 text-cyan-400" />
                  <span>Configure Department Staffing Targets</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Set target staff headcounts per shift. AI Auto-Assign will schedule shifts to meet these requirements.
                </p>
              </div>
              <button onClick={() => setIsRulesModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRules} className="space-y-3.5 text-xs text-slate-300">
              {/* Front Desk */}
              <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                <div className="font-bold text-white flex items-center justify-between">
                  <span>🛎️ Front Desk</span>
                  <span className="text-[10px] text-cyan-400 font-mono">Headcount Requirements</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Morning (07-15)</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={configurableRules.frontDesk.morning}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        frontDesk: { ...configurableRules.frontDesk, morning: Number(e.target.value) }
                      })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-center text-white font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Afternoon (15-23)</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={configurableRules.frontDesk.afternoon}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        frontDesk: { ...configurableRules.frontDesk, afternoon: Number(e.target.value) }
                      })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-center text-white font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Night (23-07)</label>
                    <input
                      type="number"
                      min="1"
                      max="3"
                      value={configurableRules.frontDesk.night}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        frontDesk: { ...configurableRules.frontDesk, night: Number(e.target.value) }
                      })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-center text-white font-bold"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Housekeeping */}
              <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                <div className="font-bold text-white flex items-center justify-between">
                  <span>🧹 Housekeeping</span>
                  <span className="text-[10px] text-emerald-400 font-mono">Turnover &amp; Stayovers</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Morning Turnarounds (07-15)</label>
                    <input
                      type="number"
                      min="1"
                      max="6"
                      value={configurableRules.housekeeping.morning}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        housekeeping: { ...configurableRules.housekeeping, morning: Number(e.target.value) }
                      })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-center text-white font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Afternoon Turndown (15-23)</label>
                    <input
                      type="number"
                      min="1"
                      max="4"
                      value={configurableRules.housekeeping.afternoon}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        housekeeping: { ...configurableRules.housekeeping, afternoon: Number(e.target.value) }
                      })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-center text-white font-bold"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Restaurant & Maintenance */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="font-bold text-white">🍳 Restaurant</div>
                  <div className="grid grid-cols-2 gap-1.5 text-center">
                    <div>
                      <label className="text-[9px] text-slate-400 block mb-1">Morning</label>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        value={configurableRules.restaurant.morning}
                        onChange={(e) => setConfigurableRules({
                          ...configurableRules,
                          restaurant: { ...configurableRules.restaurant, morning: Number(e.target.value) }
                        })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-1.5 text-center text-white font-bold"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-slate-400 block mb-1">Evening</label>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        value={configurableRules.restaurant.afternoon}
                        onChange={(e) => setConfigurableRules({
                          ...configurableRules,
                          restaurant: { ...configurableRules.restaurant, afternoon: Number(e.target.value) }
                        })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-1.5 text-center text-white font-bold"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="font-bold text-white">🔧 Maintenance</div>
                  <div className="text-center">
                    <label className="text-[9px] text-slate-400 block mb-1">Morning Inspection (07-15)</label>
                    <input
                      type="number"
                      min="1"
                      max="4"
                      value={configurableRules.maintenance.morning}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        maintenance: { ...configurableRules.maintenance, morning: Number(e.target.value) }
                      })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-1.5 text-center text-white font-bold"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsRulesModalOpen(false)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="gradient"
                  size="sm"
                  disabled={savingRules}
                  className="rounded-xl text-xs font-bold px-4"
                >
                  {savingRules ? 'Saving...' : 'Save & Apply Rules'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
