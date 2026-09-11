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


export function AdminStaffScheduleView({ hideHeader = false }: { hideHeader?: boolean }) {
  // hideHeader is injected directly as a prop when used as a component inside another page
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
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
              PEOPLE TODAY. EXCEPTIONAL STAYS TOMORROW.
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1D20] tracking-tight font-display mt-1 flex items-center gap-3">
              <Users className="h-7 w-7 text-[#D4AF37]" strokeWidth={2.5} />
              Staff Scheduling & Roster Management
            </h1>
            <p className="text-[13px] text-gray-500 font-medium mt-2 max-w-2xl">
              Interactive weekly schedule grid with 1-click AI auto-assignment, instant shift editing, and tomorrow's coverage health monitor.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Target-Date Auto-Assign Menu */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAutoAssignMenuOpen(!autoAssignMenuOpen)}
                disabled={autoAssigning}
                className="rounded-full h-10 px-5 text-sm font-bold gap-2 border-[#D4AF37] text-[#D4AF37] bg-white hover:bg-[#FDF8E7] shadow-sm"
              >
                <Zap className={`h-4 w-4 ${autoAssigning ? 'animate-spin' : ''}`} strokeWidth={2} />
                <span>{autoAssigning ? 'Auto-Assigning...' : 'Auto-Assign Shifts'}</span>
                <ChevronDown className="h-4 w-4 ml-0.5 opacity-80" />
              </Button>

              {autoAssignMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-100 rounded-2xl p-1.5 shadow-xl z-30 space-y-1">
                  <button
                    onClick={() => {
                      setAutoAssignMenuOpen(false);
                      handleAutoAssign();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-sm text-[#1A1D20] font-medium hover:bg-[#FDF8E7] flex items-center justify-between"
                  >
                    <span>Auto-Assign Entire Week</span>
                    <span className="text-[11px] text-[#B8860B] font-bold">7 Days</span>
                  </button>
                  {nextDayHealth && (
                    <button
                      onClick={() => {
                        setAutoAssignMenuOpen(false);
                        handleAutoAssign(nextDayHealth.date);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-sm text-[#1A1D20] font-medium hover:bg-[#FDF8E7] flex items-center justify-between"
                    >
                      <span>Tomorrow Only</span>
                      <span className="text-[11px] text-gray-500 font-bold">{nextDayHealth.dayOfWeek.slice(0, 3)}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsRulesModalOpen(true)}
              className="rounded-full h-10 px-5 text-sm font-bold gap-2 border-gray-200 text-[#1A1D20] bg-white hover:bg-gray-50 shadow-sm"
            >
              <Info className="h-4 w-4" strokeWidth={2} />
              <span>Staffing Rules</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddStaffOpen(true)}
              className="rounded-full h-10 px-5 text-sm font-bold gap-2 border-gray-200 text-[#1A1D20] bg-white hover:bg-gray-50 shadow-sm"
            >
              <UserPlus className="h-4 w-4 text-[#B8860B]" strokeWidth={2} />
              <span>Add New Staff</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchScheduleData}
              disabled={loading}
              className="rounded-full h-10 w-10 p-0 border-gray-200 text-[#1A1D20] bg-white hover:bg-gray-50 shadow-sm flex items-center justify-center"
              title="Refresh Roster"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} strokeWidth={2} />
            </Button>
          </div>
        </div>
      ) : (
        /* Clean Embedded Action Row when used in Hub - NO duplicate <h1>! */
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FDFBF7] p-3 rounded-2xl border border-[#E5E2DC]">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#1A1D20] font-bold flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" /> Weekly Roster Matrix
            </span>
            <span className="text-[11px] text-gray-500">• {staffMembers.length} Active Staff</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Button
                size="sm"
                onClick={() => setAutoAssignMenuOpen(!autoAssignMenuOpen)}
                disabled={autoAssigning}
                className="rounded-xl text-xs gap-1.5 h-8 font-bold bg-[#D4AF37] hover:bg-[#B8860B] text-white shadow-sm"
              >
                <Zap className={`h-3.5 w-3.5 ${autoAssigning ? 'animate-spin' : ''}`} />
                <span>{autoAssigning ? 'Assigning...' : 'Auto-Assign'}</span>
                <ChevronDown className="h-3 w-3 ml-0.5 opacity-80" />
              </Button>

              {autoAssignMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E5E2DC] rounded-2xl p-1.5 shadow-xl z-30 space-y-1">
                  <button
                    onClick={() => {
                      setAutoAssignMenuOpen(false);
                      handleAutoAssign();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#1A1D20] hover:bg-[#FDFBF7] flex items-center justify-between font-medium"
                  >
                    <span>Auto-Assign Entire Week</span>
                    <span className="text-[10px] text-[#D4AF37] font-bold">7 Days</span>
                  </button>
                  {nextDayHealth && (
                    <button
                      onClick={() => {
                        setAutoAssignMenuOpen(false);
                        handleAutoAssign(nextDayHealth.date);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#1A1D20] hover:bg-[#FDFBF7] flex items-center justify-between font-medium"
                    >
                      <span>Tomorrow Only</span>
                      <span className="text-[10px] text-[#D4AF37] font-bold">{nextDayHealth.dayOfWeek.slice(0, 3)}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsRulesModalOpen(true)}
              className="rounded-xl border-[#E5E2DC] bg-white text-[#1A1D20] hover:bg-[#FDFBF7] gap-1.5 text-xs h-8 font-bold"
            >
              <Info className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Configure Rules</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddStaffOpen(true)}
              className="rounded-xl border-[#E5E2DC] bg-white text-[#1A1D20] hover:bg-[#FDFBF7] gap-1.5 text-xs h-8 font-bold"
            >
              <UserPlus className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>+ Add Staff</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchScheduleData}
              disabled={loading}
              className="rounded-xl border-[#E5E2DC] bg-white text-[#1A1D20] hover:bg-[#FDFBF7] p-2 text-xs h-8 font-bold"
              title="Refresh Roster"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      )}

      {/* Floating Notice Toast */}
      {notice && (
        <div className="p-4 rounded-2xl bg-[#FDF8E7] border border-[#D4AF37] text-[#1A1D20] text-sm font-bold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#B8860B]" />
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice(null)}>
            <X className="h-5 w-5 text-gray-500 hover:text-gray-800" />
          </button>
        </div>
      )}

      {/* AI Staff Scheduling Assistant Banner */}
      {!hideHeader && (
        <Card className="border border-[#E5E2DC] bg-[#FDFBF7] shadow-sm rounded-3xl relative overflow-hidden">
          <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start md:items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#FDF8E7] text-[#D4AF37] flex items-center justify-center shrink-0">
                <Sparkles className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#D4AF37]">
                    AI STAFF SCHEDULING ASSISTANT
                  </h3>
                  <Badge variant="outline" className="text-[10px] font-bold border-[#A5D8A9] bg-[#E6F4EA] text-[#137333] px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> AI Optimization Active
                  </Badge>
                </div>
                <p className="text-[14px] text-gray-500 font-medium">
                  Optimizes staffing based on occupancy, forecasts, and historical patterns.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => handleAutoAssign()}
              disabled={autoAssigning || loading}
              className="shrink-0 text-sm font-bold bg-[#B8860B] hover:bg-[#996515] text-white rounded-full shadow-sm gap-2 h-10 px-6"
            >
              Generate Optimized Schedule <ChevronRight className="h-4 w-4" strokeWidth={2} />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Main Two-Column Layout (Matching Image 5) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        
        {/* Left Column: Weekly Roster Matrix Grid (8 cols on XL) */}
        <div className="xl:col-span-8 space-y-4">
              {/* Department Filter Pills */}
          <div className="flex items-center justify-between gap-3 overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-full border border-gray-100 shadow-sm">
              {['ALL', 'FRONT_DESK', 'HOUSEKEEPING', 'RESTAURANT', 'MAINTENANCE', 'SPA'].map((dept) => (
                <button
                  key={dept}
                  onClick={() => setDeptFilter(dept)}
                  className={`px-4 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                    deptFilter === dept
                      ? 'bg-[#B8860B] text-white shadow-sm'
                      : 'text-gray-500 hover:text-[#1A1D20] hover:bg-gray-50'
                  }`}
                >
                  {dept.replace('_', ' ')}
                </button>
              ))}
            </div>

            <span className="text-[12px] text-[#1A1D20] font-bold whitespace-nowrap shrink-0 pr-2">
              {filteredStaff.length} Staff Members
            </span>
          </div>

          {/* Roster Table Card */}
          <Card className="border-gray-200 bg-white shadow-sm overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                {/* Header Row: Staff Column + 7 Dates */}
                <thead>
                  <tr className="bg-[#FDFBF7] border-b border-gray-100 text-[12px] text-[#1A1D20] font-bold">
                    <th className="py-4 px-6 min-w-[200px] sticky left-0 z-10 bg-[#FDFBF7] backdrop-blur-md">
                      Staff Member
                    </th>
                    {dates.map((d) => (
                      <th key={d.date} className="py-4 px-3 min-w-[125px] text-center font-bold border-l border-gray-100">
                        <div className="text-[13px] text-[#1A1D20]">{d.dayOfWeek}</div>
                        {/* Optionally show date below if needed: <div className="text-[10px] text-gray-400">{d.label.split(', ')[1]}</div> */}
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* Staff Matrix Rows */}
                <tbody className="divide-y divide-gray-100">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-gray-500 text-sm font-medium">
                        No staff members found in this department. Click "Add New Staff" to register one.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((staff) => (
                      <tr key={staff.id} className="hover:bg-[#FDFBF7] transition-colors group">
                        
                        {/* Staff Profile Cell */}
                        <td className="py-3 px-6 sticky left-0 z-10 bg-white group-hover:bg-[#FDFBF7] border-r border-gray-100 transition-colors">
                          <div className="flex items-center gap-3.5">
                            <div className="w-9 h-9 rounded-full bg-[#E6F4EA] flex items-center justify-center text-[#137333] font-bold text-[12px] shrink-0">
                              {getInitials(staff.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-[#1A1D20] text-[13px] truncate">{staff.name}</p>
                              <span className="block mt-0.5 text-[10px] font-bold uppercase text-gray-400 tracking-wider">
                                {staff.role || staff.department.replace('_', ' ')}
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
                            <td key={d.date} className="p-2 border-l border-gray-100 text-center">
                              <button
                                onClick={() => setEditingCell({ staff, dateItem: d, currentShift: shift })}
                                className={`w-full py-2.5 px-2 rounded-xl text-[11px] font-bold transition-all transform hover:scale-[1.02] active:scale-[0.98] ${
                                  isMorning
                                    ? 'bg-[#EAF3FA] border border-[#D1E4F5] text-[#1A5B9B] hover:bg-[#DDEEF9]'
                                    : isAfternoon
                                    ? 'bg-[#F3EAF8] border border-[#EAD1F5] text-[#692095] hover:bg-[#ECDDF5]'
                                    : isNight
                                    ? 'bg-[#FDF8E7] border border-[#F2EFE9] text-[#996515] hover:bg-[#F9F0D4]'
                                    : 'bg-[#F3F4F6] border border-transparent text-gray-400 hover:bg-[#E5E7EB] hover:text-gray-500'
                                }`}
                                title="Click to edit shift"
                              >
                                {isMorning ? (
                                  <div className="space-y-0.5">
                                    <div>Morning</div>
                                    <div className="text-[10px] font-medium opacity-80">7am - 3pm</div>
                                  </div>
                                ) : isAfternoon ? (
                                  <div className="space-y-0.5">
                                    <div>Afternoon</div>
                                    <div className="text-[10px] font-medium opacity-80">3pm - 11pm</div>
                                  </div>
                                ) : isNight ? (
                                  <div className="space-y-0.5">
                                    <div>Night</div>
                                    <div className="text-[10px] font-medium opacity-80">11pm - 7am</div>
                                  </div>
                                ) : (
                                  <span className="text-gray-400">— Off</span>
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
          <div className="flex flex-wrap items-center gap-5 text-[11px] text-gray-500 pt-2 px-2 font-medium">
            <span className="font-bold text-[#1A1D20]">Shift Legend:</span>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1A5B9B]" />
              <span>Morning (07:00 - 15:00)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#692095]" />
              <span>Afternoon (15:00 - 23:00)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#996515]" />
              <span>Night (23:00 - 07:00)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-gray-400" />
              <span>Day Off</span>
            </div>
            <span className="text-[11px] text-[#D4AF37] ml-auto font-bold flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" /> Click any cell to reassign shift or mark day off
            </span>
          </div>
        </div>


        {/* Right Column: AI Insights & Tomorrow's Coverage Health (4 cols on XL) */}
        <div className="xl:col-span-4 space-y-4">
          
          {/* Card 1: Operations Briefing — Tomorrow */}
          <Card className={`border shadow-sm overflow-hidden rounded-3xl ${
            nextDayHealth?.isUnderstaffed 
              ? 'border-[#FAD2CF] bg-white' 
              : 'border-gray-200 bg-white'
          }`}>
            <CardHeader className="p-5 border-b border-gray-100 pb-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-[#D4AF37]" strokeWidth={2.5} />
                  Front Office Briefing
                </span>
                {nextDayHealth?.isUnderstaffed ? (
                  <Badge variant="outline" className="text-[10px] uppercase font-bold gap-1 border-[#FAD2CF] bg-[#FCE8E6] text-[#C5221F] px-2.5 py-0.5 rounded-full">
                    <AlertTriangle className="h-3 w-3" /> Shift Deficit
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] uppercase font-bold gap-1 border-[#A5D8A9] bg-[#E6F4EA] text-[#137333] px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="h-3 w-3" /> Balanced
                  </Badge>
                )}
              </div>
              <CardTitle className="text-[15px] font-bold text-[#1A1D20] mt-2">
                Tomorrow's Operations ({nextDayHealth?.dayOfWeek}, {nextDayHealth?.date})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="p-4 rounded-2xl bg-[#FDFBF7] border border-gray-100 text-[13px] space-y-3 shadow-sm">
                <div>
                  <div className="flex items-center justify-between text-gray-500 mb-1">
                    <span className="font-bold text-[#1A1D20]">Expected Check-Ins ({nextDayHealth?.expectedCheckIns || 0})</span>
                    <span className="font-medium text-[#D4AF37]">{nextDayHealth?.peakArrivalWindow || '14:00 - 18:00'}</span>
                  </div>
                  {nextDayHealth?.checkInGuestList && nextDayHealth.checkInGuestList.length > 0 ? (
                    <div className="text-[11px] font-bold text-gray-500 space-y-1 mt-1.5">
                      {nextDayHealth.checkInGuestList.map((g, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#137333]" />
                          <span>{g}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] font-medium text-gray-400 mt-1">No new arrivals scheduled</p>
                  )}
                </div>

                <div className="border-t border-gray-200 pt-3">
                  <div className="flex items-center justify-between text-gray-500 mb-1">
                    <span className="font-bold text-[#1A1D20]">Turnover Departures ({nextDayHealth?.expectedCheckOuts || 0})</span>
                    <span className="text-[11px] text-gray-400 font-medium">By 11:00 AM</span>
                  </div>
                  {nextDayHealth?.checkOutGuestList && nextDayHealth.checkOutGuestList.length > 0 ? (
                    <div className="text-[11px] font-bold text-gray-500 space-y-1 mt-1.5">
                      {nextDayHealth.checkOutGuestList.map((g, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#1A5B9B]" />
                          <span>{g}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] font-medium text-gray-400 mt-1">No checkouts scheduled</p>
                  )}
                </div>
              </div>

              {nextDayHealth?.isUnderstaffed ? (
                <div className="space-y-3">
                  <p className="text-[12px] font-semibold text-[#C5221F] leading-snug">
                    {nextDayHealth.summaryAlert}
                  </p>
                  <Button
                    size="sm"
                    onClick={() => handleAutoAssign(nextDayHealth.date)}
                    disabled={autoAssigning}
                    className="w-full bg-[#C5221F] hover:bg-[#A50E0E] text-white font-bold text-[13px] rounded-full gap-2 h-10 shadow-sm transition-all"
                  >
                    <Zap className="h-4 w-4" strokeWidth={2} />
                    <span>Auto-Assign Tomorrow's Shift</span>
                  </Button>
                </div>
              ) : (
                <div className="flex items-start gap-3 text-[12px] font-bold text-[#137333] bg-[#E6F4EA] p-4 rounded-2xl border border-[#A5D8A9] shadow-sm">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#137333]" strokeWidth={2.5} />
                  <span className="leading-relaxed">
                    Front Desk, Housekeeping, Restaurant, and Maintenance shifts are fully staffed for tomorrow's guest turnover schedule.
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card 2: Labor Cost & Efficiency Predictor */}
          <Card className="border-gray-200 bg-white shadow-sm rounded-3xl">
            <CardHeader className="p-5 border-b border-gray-100 pb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#D4AF37]" strokeWidth={2.5} />
                Labor Cost Predictor
              </span>
              <CardTitle className="text-[15px] font-bold text-[#1A1D20] mt-2">
                Efficiency &amp; Overtime Health
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-4xl font-bold text-[#1A1D20] font-display">
                    {nextDayHealth?.laborEfficiencyScore || 92}%
                  </div>
                  <p className="text-[12px] font-semibold text-gray-400 mt-1">Projected Labor Efficiency</p>
                </div>
                <Badge variant="outline" className="bg-[#E6F4EA] text-[#137333] border-[#A5D8A9] text-[11px] font-bold px-3 py-1 rounded-full">
                  Target Met
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 text-[12px]">
                <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-gray-100 shadow-sm">
                  <span className="text-[11px] font-bold uppercase text-gray-400 block mb-1">Overtime Risk</span>
                  <span className="font-bold text-[#137333] text-[13px]">{(nextDayHealth as any)?.overtimeRisk || 'Low (< 2%)'}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-gray-100 shadow-sm">
                  <span className="text-[11px] font-bold uppercase text-gray-400 block mb-1">Active Roster</span>
                  <span className="font-bold text-[#1A1D20] text-[13px]">{staffMembers.length} Staff</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal 1: Add New Staff Member */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-[16px] font-bold text-[#1A1D20] flex items-center gap-2 font-display">
                <UserPlus className="h-5 w-5 text-[#D4AF37]" strokeWidth={2.5} />
                <span>Register New Resort Staff</span>
              </h3>
              <button onClick={() => setIsAddStaffOpen(false)} className="text-gray-400 hover:text-[#1A1D20]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddStaff} className="space-y-4 text-[13px]">
              <div>
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Full Name *</label>
                <Input
                  required
                  placeholder="e.g. Liam Patel"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="bg-[#FDFBF7] border-gray-200 text-[#1A1D20] rounded-xl h-10"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Department *</label>
                <select
                  value={newStaffDept}
                  onChange={(e) => setNewStaffDept(e.target.value)}
                  className="w-full bg-[#FDFBF7] border border-gray-200 rounded-xl h-10 px-3 text-[#1A1D20] outline-none focus:ring-2 focus:ring-[#D4AF37]"
                >
                  <option value="FRONT_DESK">FRONT DESK</option>
                  <option value="HOUSEKEEPING">HOUSEKEEPING</option>
                  <option value="RESTAURANT">RESTAURANT</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="SPA">SPA</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Role / Job Title</label>
                <Input
                  placeholder="e.g. Concierge Associate"
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value)}
                  className="bg-[#FDFBF7] border-gray-200 text-[#1A1D20] rounded-xl h-10"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Email</label>
                  <Input
                    type="email"
                    placeholder="staff@resort.com"
                    value={newStaffEmail}
                    onChange={(e) => setNewStaffEmail(e.target.value)}
                    className="bg-[#FDFBF7] border-gray-200 text-[#1A1D20] rounded-xl h-10"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Phone</label>
                  <Input
                    placeholder="+91-98765-..."
                    value={newStaffPhone}
                    onChange={(e) => setNewStaffPhone(e.target.value)}
                    className="bg-[#FDFBF7] border-gray-200 text-[#1A1D20] rounded-xl h-10"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddStaffOpen(false)}
                  className="rounded-full px-6 border-gray-200 text-gray-600 font-bold hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingStaff}
                  className="rounded-full px-6 font-bold bg-[#B8860B] hover:bg-[#996515] text-white shadow-sm gap-1.5"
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
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-[15px] font-bold text-[#1A1D20]">Assign Shift</h3>
                <p className="text-[12px] font-medium text-gray-500 mt-0.5">
                  {editingCell.staff.name} • {editingCell.dateItem.label}
                </p>
              </div>
              <button onClick={() => setEditingCell(null)} className="text-gray-400 hover:text-[#1A1D20]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2 text-[13px]">
              <button
                onClick={() => handleUpdateCellShift('MORNING')}
                disabled={savingCell}
                className="w-full p-3.5 rounded-2xl bg-[#EAF3FA] border border-[#D1E4F5] text-[#1A5B9B] hover:bg-[#DDEEF9] text-left flex items-center justify-between transition-all"
              >
                <div>
                  <div className="font-bold text-[14px] flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1A5B9B]" />
                    Morning Shift
                  </div>
                  <div className="text-[11px] font-medium opacity-80 mt-0.5">07:00 - 15:00 (8 Hours)</div>
                </div>
                {editingCell.currentShift?.shiftType === 'MORNING' && (
                  <Check className="h-5 w-5 text-[#1A5B9B]" strokeWidth={2.5} />
                )}
              </button>

              <button
                onClick={() => handleUpdateCellShift('AFTERNOON')}
                disabled={savingCell}
                className="w-full p-3.5 rounded-2xl bg-[#F3EAF8] border border-[#EAD1F5] text-[#692095] hover:bg-[#ECDDF5] text-left flex items-center justify-between transition-all"
              >
                <div>
                  <div className="font-bold text-[14px] flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#692095]" />
                    Afternoon Shift
                  </div>
                  <div className="text-[11px] font-medium opacity-80 mt-0.5">15:00 - 23:00 (8 Hours)</div>
                </div>
                {editingCell.currentShift?.shiftType === 'AFTERNOON' && (
                  <Check className="h-5 w-5 text-[#692095]" strokeWidth={2.5} />
                )}
              </button>

              <button
                onClick={() => handleUpdateCellShift('NIGHT')}
                disabled={savingCell}
                className="w-full p-3.5 rounded-2xl bg-[#FDF8E7] border border-[#F2EFE9] text-[#996515] hover:bg-[#F9F0D4] text-left flex items-center justify-between transition-all"
              >
                <div>
                  <div className="font-bold text-[14px] flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#996515]" />
                    Night Shift
                  </div>
                  <div className="text-[11px] font-medium opacity-80 mt-0.5">23:00 - 07:00 (8 Hours)</div>
                </div>
                {editingCell.currentShift?.shiftType === 'NIGHT' && (
                  <Check className="h-5 w-5 text-[#996515]" strokeWidth={2.5} />
                )}
              </button>

              <button
                onClick={() => handleUpdateCellShift('OFF')}
                disabled={savingCell}
                className="w-full p-3.5 rounded-2xl bg-[#F3F4F6] border border-transparent text-gray-500 hover:bg-[#E5E7EB] hover:text-[#1A1D20] text-left flex items-center justify-between transition-all"
              >
                <div>
                  <div className="font-bold text-[14px] flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-gray-400" />
                    Day Off
                  </div>
                  <div className="text-[11px] font-medium text-gray-400 mt-0.5">Unscheduled / Rest Day</div>
                </div>
                {!editingCell.currentShift && (
                  <Check className="h-5 w-5 text-gray-500" strokeWidth={2.5} />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Configurable Staffing Rules Modal */}
      {isRulesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[#1A1D20] flex items-center gap-2 font-display">
                  <Info className="h-5 w-5 text-[#D4AF37]" strokeWidth={2.5} />
                  <span>Configure Department Staffing Targets</span>
                </h3>
                <p className="text-[12px] font-medium text-gray-500 mt-1">
                  Set target staff headcounts per shift. AI Auto-Assign will schedule shifts to meet these requirements.
                </p>
              </div>
              <button onClick={() => setIsRulesModalOpen(false)} className="text-gray-400 hover:text-[#1A1D20]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRules} className="space-y-4 t              {/* Front Desk */}
              <div className="p-4 rounded-2xl bg-[#FDFBF7] border border-gray-100 space-y-2 shadow-sm">
                <div className="font-bold text-[#1A1D20] flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#D4AF37]" />
                    Front Desk
                  </span>
                  <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Headcount Requirements</span>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Morning (07-15)</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={configurableRules.frontDesk.morning}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        frontDesk: { ...configurableRules.frontDesk, morning: Number(e.target.value) }
                      })}
                      className="w-full bg-white border border-gray-200 rounded-xl h-10 px-2 text-center text-[#1A1D20] font-bold outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Afternoon (15-23)</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={configurableRules.frontDesk.afternoon}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        frontDesk: { ...configurableRules.frontDesk, afternoon: Number(e.target.value) }
                      })}
                      className="w-full bg-white border border-gray-200 rounded-xl h-10 px-2 text-center text-[#1A1D20] font-bold outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Night (23-07)</label>
                    <input
                      type="number"
                      min="1"
                      max="3"
                      value={configurableRules.frontDesk.night}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        frontDesk: { ...configurableRules.frontDesk, night: Number(e.target.value) }
                      })}
                      className="w-full bg-white border border-gray-200 rounded-xl h-10 px-2 text-center text-[#1A1D20] font-bold outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Housekeeping */}
              <div className="p-4 rounded-2xl bg-[#FDFBF7] border border-gray-100 space-y-2 shadow-sm">
                <div className="font-bold text-[#1A1D20] flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-500" />
                    Housekeeping
                  </span>
                  <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Turnover &amp; Stayovers</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Morning Turnarounds (07-15)</label>
                    <input
                      type="number"
                      min="1"
                      max="6"
                      value={configurableRules.housekeeping.morning}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        housekeeping: { ...configurableRules.housekeeping, morning: Number(e.target.value) }
                      })}
                      className="w-full bg-white border border-gray-200 rounded-xl h-10 px-2 text-center text-[#1A1D20] font-bold outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Afternoon Turndown (15-23)</label>
                    <input
                      type="number"
                      min="1"
                      max="4"
                      value={configurableRules.housekeeping.afternoon}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        housekeeping: { ...configurableRules.housekeeping, afternoon: Number(e.target.value) }
                      })}
                      className="w-full bg-white border border-gray-200 rounded-xl h-10 px-2 text-center text-[#1A1D20] font-bold outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Restaurant & Maintenance */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#FDFBF7] border border-gray-100 space-y-2 shadow-sm">
                  <div className="font-bold text-[#1A1D20] flex items-center gap-2">
                    <Zap className="h-4 w-4 text-purple-500" />
                    Restaurant
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Morning</label>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        value={configurableRules.restaurant.morning}
                        onChange={(e) => setConfigurableRules({
                          ...configurableRules,
                          restaurant: { ...configurableRules.restaurant, morning: Number(e.target.value) }
                        })}
                        className="w-full bg-white border border-gray-200 rounded-xl h-9 px-2 text-center text-[#1A1D20] font-bold outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Evening</label>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        value={configurableRules.restaurant.afternoon}
                        onChange={(e) => setConfigurableRules({
                          ...configurableRules,
                          restaurant: { ...configurableRules.restaurant, afternoon: Number(e.target.value) }
                        })}
                        className="w-full bg-white border border-gray-200 rounded-xl h-9 px-2 text-center text-[#1A1D20] font-bold outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#FDFBF7] border border-gray-100 space-y-2 shadow-sm">
                  <div className="font-bold text-[#1A1D20] flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-amber-500" />
                    Maintenance
                  </div>
                  <div className="text-center">
                    <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Morning Inspection (07-15)</label>
                    <input
                      type="number"
                      min="1"
                      max="4"
                      value={configurableRules.maintenance.morning}
                      onChange={(e) => setConfigurableRules({
                        ...configurableRules,
                        maintenance: { ...configurableRules.maintenance, morning: Number(e.target.value) }
                      })}
                      className="w-full bg-white border border-gray-200 rounded-xl h-9 px-2 text-center text-[#1A1D20] font-bold outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                      required
                    />
                  </div>
                </div>
              </div>div>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsRulesModalOpen(false)}
                  className="rounded-full px-6 border-gray-200 text-gray-600 font-bold hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingRules}
                  className="rounded-full px-6 font-bold bg-[#B8860B] hover:bg-[#996515] text-white shadow-sm"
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