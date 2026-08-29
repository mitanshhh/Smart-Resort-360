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
  BedDouble, 
  ShieldCheck, 
  ArrowRight,
  UserCheck,
  UserX
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { StaffScheduleIntelligence, DayLaborForecast } from '@/lib/ai/staff-forecaster';

export default function AdminStaffSchedulePage() {
  const [data, setData] = React.useState<StaffScheduleIntelligence | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [selectedDayIdx, setSelectedDayIdx] = React.useState<number>(0);

  const fetchScheduleData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/staff/schedule-forecast');
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchScheduleData();
  }, []);

  const selectedForecast: DayLaborForecast | undefined = data?.dayForecasts[selectedDayIdx];

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Workload Intelligence
            </span>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="h-3 w-3 text-emerald-400" /> Occupancy-Driven Labor Forecaster
            </span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight font-display mt-1">
            Intelligent Staff Scheduling & Labor Optimization
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Predicts required shift hours based on checkout turnovers and 14:00–18:00 check-in curves. Eliminates understaffing delays and payroll waste.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchScheduleData}
            disabled={loading}
            className="rounded-xl border-slate-700 text-slate-200 gap-2 text-xs hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Roster
          </Button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Labor Efficiency Score
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <div className="text-2xl font-bold text-white font-display">
                {data?.summary.netLaborEfficiencyScore || 0}%
              </div>
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                Well Balanced
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Peak Check-In Window
              </span>
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-white font-display">
                14:00 - 18:00
              </div>
              <div className="text-[11px] text-blue-400 mt-0.5 font-medium">
                65% Daily Arrivals Rush
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Active Staffing Alerts
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <div className="text-2xl font-bold text-amber-400 font-display">
                {data?.summary.activeAlertsCount || 0}
              </div>
              <span className="text-xs text-slate-400">Action Required</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Est. Avoidable Payroll
              </span>
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-purple-300 font-display">
                ₹{selectedForecast?.estimatedPayrollWasteINR.toLocaleString('en-IN') || 0}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Overstaffing Waste Protection
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Date Selector Pills */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white font-display">
            Multi-Day Labor Demand & Shift Roster
          </h2>
          <span className="text-xs text-slate-400">Select day to inspect shift allocations</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {data?.dayForecasts.map((f, idx) => {
            const isSelected = idx === selectedDayIdx;
            const hasUnderstaff = f.understaffingAlerts.length > 0;
            return (
              <button
                key={f.date}
                onClick={() => setSelectedDayIdx(idx)}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  isSelected
                    ? 'bg-slate-800/90 border-blue-500 shadow-lg shadow-blue-500/10'
                    : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/50 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400">{f.dayOfWeek.slice(0, 3)}</span>
                  {hasUnderstaff ? (
                    <span className="w-2 h-2 rounded-full bg-red-400" title="Understaffing Risk" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-emerald-400" title="Optimal" />
                  )}
                </div>
                <div className="text-sm font-semibold text-white mt-1">{f.date}</div>
                <div className="text-[11px] text-slate-400 mt-1 flex justify-between">
                  <span>Arr: {f.expectedCheckIns}</span>
                  <span>Dep: {f.expectedCheckOuts}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Shift Analysis */}
      {selectedForecast && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Shift Table */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-800/80 bg-slate-950/40 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Shift Capacity Matrix — {selectedForecast.dayOfWeek}, {selectedForecast.date}</span>
                  </CardTitle>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {selectedForecast.expectedCheckIns} check-ins, {selectedForecast.expectedCheckOuts} checkouts, {selectedForecast.inHouseStays} in-house rooms
                  </p>
                </div>
              </CardHeader>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Department & Shift</th>
                      <th className="py-3 px-4 font-semibold">Required</th>
                      <th className="py-3 px-4 font-semibold">Scheduled</th>
                      <th className="py-3 px-4 font-semibold">Variance Status</th>
                      <th className="py-3 px-4 font-semibold">Workload Driver</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {selectedForecast.shifts.map((shift, sIdx) => (
                      <tr key={sIdx} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-white">{shift.department}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{shift.shiftName}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                          {shift.requiredStaff} staff ({shift.requiredStaff * 8}h)
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-300">
                          {shift.scheduledStaff} staff ({shift.scheduledStaff * 8}h)
                        </td>
                        <td className="py-3.5 px-4">
                          {shift.status === 'UNDERSTAFFED' ? (
                            <Badge className="bg-red-500/20 text-red-300 border-red-500/30 text-[10px] gap-1">
                              <AlertTriangle className="h-3 w-3" /> Deficit (-{Math.abs(shift.gap)})
                            </Badge>
                          ) : shift.status === 'OVERSTAFFED' ? (
                            <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-[10px]">
                              Surplus (+{shift.gap})
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                              Balanced
                            </Badge>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-300 text-[11px]">
                          {shift.workloadNotes}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Smart Alerts Box */}
            <div className="space-y-2.5">
              {selectedForecast.understaffingAlerts.map((alert, aIdx) => (
                <div key={aIdx} className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{alert}</span>
                </div>
              ))}
              {selectedForecast.overstaffingWasteAlerts.map((alert, aIdx) => (
                <div key={aIdx} className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-300 text-xs flex items-start gap-2.5">
                  <Sparkles className="h-4 w-4 text-purple-400 shrink-0 mt-0.5" />
                  <span>{alert}</span>
                </div>
              ))}
            </div>
          </div>

          {/* On-Duty Dispatch Load Balancing Table */}
          <div className="space-y-4">
            <Card className="border-slate-800 bg-slate-900/90 shadow-xl">
              <CardHeader className="p-4 border-b border-slate-800 bg-slate-950/40">
                <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-emerald-400" />
                  <span>Live Staff Dispatch Balancing</span>
                </CardTitle>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  AI queues new requests to staff with lowest task load
                </p>
              </CardHeader>
              <CardContent className="p-3 divide-y divide-slate-800/60">
                {data?.onDutyStaff.map(staff => (
                  <div key={staff.id} className="py-2.5 px-2 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-white">{staff.name}</div>
                      <div className="text-[10px] text-slate-400">{staff.department}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-slate-300">
                        {staff.currentActiveTasks} tasks
                      </span>
                      {staff.recommendForNextTask ? (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 font-semibold flex items-center gap-0.5">
                          <UserCheck className="h-3 w-3" /> Ready
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 font-medium">
                          Busy
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
