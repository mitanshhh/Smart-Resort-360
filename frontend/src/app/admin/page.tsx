'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Building2, 
  Users, 
  DoorOpen, 
  Clock, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  ShieldCheck, 
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Calendar,
  UtensilsCrossed,
  Wrench,
  DollarSign,
  BedDouble,
  Activity,
  ChevronRight,
  LayoutDashboard,
  RefreshCw,
  LogIn,
  ClipboardList,
  MessageSquareHeart
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo } from '@/lib/utils/utils';
import type { DashboardStats } from '@/types';
import { AdminRevenueView } from '@/app/admin/revenue/AdminRevenueView';
import { AdminStaffScheduleView } from '@/app/admin/staff-schedule/AdminStaffScheduleView';
import { AdminFeedbackAnalyticsView } from '@/components/admin/AdminFeedbackAnalyticsView';

export default function ExecutiveCommandCenterPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState('overview');

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab) setActiveTab(tab);
    }
  }, []);

  const [stats, setStats] = React.useState<DashboardStats | null>(null);
  const [recentRequests, setRecentRequests] = React.useState<any[]>([]);
  const [recentStays, setRecentStays] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/dashboard');
      const data = await res.json();
      if (data.success && data.data) {
        setStats(data.data.stats);
        setRecentRequests(data.data.recentRequests || []);
        setRecentStays(data.data.recentStays || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchDashboard();
  }, []);

  const setTab = (tabName: string) => {
    setActiveTab(tabName);
    router.push(`/admin?tab=${tabName}`);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Unified Main Header */}
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-6 pb-6">
        <div className="flex items-start gap-4">
          <div className="hidden sm:flex mt-1">
            <div className="w-12 h-12 rounded-xl flex flex-wrap items-center justify-center gap-1 opacity-80 text-[#D4AF37]">
              <LayoutDashboard className="h-10 w-10" strokeWidth={1.5} />
            </div>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 tracking-[0.2em] uppercase mb-1">
              Command Today. A Better Tomorrow.
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1A1D20] tracking-tight font-display">
              {activeTab === 'staff'
                ? 'Staff Scheduling'
                : activeTab === 'revenue'
                ? 'Revenue Intelligence'
                : activeTab === 'feedback'
                ? 'Guest Feedback Analytics'
                : 'Executive Command Center'}
            </h1>
            <p className="text-sm text-gray-500 mt-2 font-medium">
              {activeTab === 'staff'
                ? "Interactive weekly schedule grid with 1-click AI auto-assignment, instant shift editing, and tomorrow's coverage health monitor."
                : activeTab === 'revenue'
                ? 'Algorithmic demand scoring, RevPAR optimization, and 1-click dynamic rate deployment across room inventory.'
                : activeTab === 'feedback'
                ? 'Live Tally webhook submissions, CSAT scores, Net Promoter Score (NPS), and staff hospitality ratings.'
                : 'Real-time resort operations, revenue intelligence, and staff workload forecaster.'}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start xl:items-end gap-5">
          {/* Pill Tabs */}
          <div className="flex items-center gap-1.5 bg-[#F2EFE9] p-1.5 rounded-full border border-transparent self-start xl:self-auto overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard },
              { id: 'feedback', label: 'Feedback Analytics', icon: MessageSquareHeart },
              { id: 'revenue', label: 'Revenue Intelligence', icon: TrendingUp },
              { id: 'staff', label: 'Staff Scheduling', icon: Clock },
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-[#D4AF37] text-white shadow-sm'
                      : 'text-[#1A1D20] hover:text-black hover:bg-white/50'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={isSelected ? 2 : 1.5} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 self-end xl:self-auto">
            {activeTab === 'overview' && (
              <Button
                variant="outline"
                size="sm"
                onClick={fetchDashboard}
                disabled={loading}
                className="rounded-full border-gray-200 bg-white text-[#1A1D20] hover:bg-gray-50 gap-2 text-sm font-bold h-10 px-6 shadow-sm"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} strokeWidth={2} />
                Refresh
              </Button>
            )}

            {activeTab === 'overview' && (
              <Link href="/admin/operations?tab=bookings">
                <Button size="sm" className="rounded-full bg-[#D4AF37] hover:bg-[#B8860B] text-white border-none gap-2 text-sm font-bold h-10 px-6 shadow-sm">
                  <LogIn className="h-4 w-4" strokeWidth={2} /> Check-in Guest
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Tab 1: Overview Dashboard */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-in fade-in duration-300">

          {/* KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* KPI 1: Occupancy Rate */}
            <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl overflow-hidden">
              <CardContent className="p-5 flex flex-col justify-between h-full relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <BedDouble className="h-4 w-4" />
                    </div>
                    <span className="text-[13px] font-bold text-[#1A1D20]">Occupancy Rate</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 flex items-center gap-0.5 border border-emerald-100">
                    <TrendingUp className="h-3 w-3" strokeWidth={3} /> +0%
                  </span>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-3xl font-bold text-[#1A1D20] font-display">
                      {stats?.occupancyRate || 0}%
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 font-medium">
                      {stats?.occupiedRooms || 0} of {stats?.totalRooms || 0} rooms occupied
                    </p>
                  </div>
                  {/* Decorative Sparkline */}
                  <div className="w-16 h-10 opacity-70">
                    <svg viewBox="0 0 100 40" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                      <path d="M0,40 L0,30 Q10,30 20,25 T40,15 T60,20 T80,5 T100,10 L100,40 Z" fill="url(#gradient-emerald)" opacity="0.3" />
                      <path d="M0,30 Q10,30 20,25 T40,15 T60,20 T80,5 T100,10" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
                      <defs>
                        <linearGradient id="gradient-emerald" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.8" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* KPI 2: Active Stays */}
            <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl overflow-hidden">
              <CardContent className="p-5 flex flex-col justify-between h-full relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Users className="h-4 w-4" />
                    </div>
                    <span className="text-[13px] font-bold text-[#1A1D20]">Active In-House Guests</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-600 flex items-center gap-0.5 border border-blue-100">
                    <Activity className="h-3 w-3" strokeWidth={3} /> Live
                  </span>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-3xl font-bold text-[#1A1D20] font-display">
                      {stats?.activeStays || 0}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 font-medium">
                      Checked-in guest parties
                    </p>
                  </div>
                  {/* Decorative Sparkline */}
                  <div className="w-16 h-10 opacity-70">
                    <svg viewBox="0 0 100 40" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                      <path d="M0,40 L0,35 Q10,35 25,30 T50,20 T75,30 T100,15 L100,40 Z" fill="url(#gradient-blue)" opacity="0.3" />
                      <path d="M0,35 Q10,35 25,30 T50,20 T75,30 T100,15" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" />
                      <defs>
                        <linearGradient id="gradient-blue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" />
                          <stop offset="100%" stopColor="transparent" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* KPI 3: Pending Requests */}
            <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl overflow-hidden">
              <CardContent className="p-5 flex flex-col justify-between h-full relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-amber-50 text-[#D4AF37] flex items-center justify-center">
                      <ClipboardList className="h-4 w-4" />
                    </div>
                    <span className="text-[13px] font-bold text-[#1A1D20]">Pending Requests</span>
                  </div>
                  <div className="w-6 h-6 rounded-full bg-amber-50 text-[#D4AF37] flex items-center justify-center">
                    <ArrowRight className="h-3 w-3" />
                  </div>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-3xl font-bold text-[#1A1D20] font-display">
                      {stats?.pendingRequests || 0}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 font-medium">
                      {stats?.inProgressRequests || 0} in progress
                    </p>
                  </div>
                  {/* Decorative Sparkline */}
                  <div className="w-16 h-10 opacity-70">
                    <svg viewBox="0 0 100 40" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                      <path d="M0,40 L0,20 Q15,10 30,25 T60,15 T85,25 T100,5 L100,40 Z" fill="url(#gradient-amber)" opacity="0.3" />
                      <path d="M0,20 Q15,10 30,25 T60,15 T85,25 T100,5" fill="none" stroke="#D4AF37" strokeWidth="2" strokeLinecap="round" />
                      <defs>
                        <linearGradient id="gradient-amber" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#D4AF37" />
                          <stop offset="100%" stopColor="transparent" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* KPI 4: Active Sessions */}
            <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl overflow-hidden">
              <CardContent className="p-5 flex flex-col justify-between h-full relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <span className="text-[13px] font-bold text-[#1A1D20]">Active Sessions</span>
                  </div>
                  <div className="w-6 h-6 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                    <ArrowRight className="h-3 w-3" />
                  </div>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-3xl font-bold text-[#1A1D20] font-display">
                      {stats?.activeSessions || 0}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 font-medium">
                      Authenticated guest devices
                    </p>
                  </div>
                  {/* Decorative Sparkline */}
                  <div className="w-16 h-10 opacity-70">
                    <svg viewBox="0 0 100 40" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                      <path d="M0,40 L0,25 Q20,35 40,20 T70,30 T100,10 L100,40 Z" fill="url(#gradient-purple)" opacity="0.3" />
                      <path d="M0,25 Q20,35 40,20 T70,30 T100,10" fill="none" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" />
                      <defs>
                        <linearGradient id="gradient-purple" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#a855f7" />
                          <stop offset="100%" stopColor="transparent" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Grid: Recent Stays & Recent Requests */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Stays */}
            <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-3xl overflow-hidden">
              <CardHeader className="flex flex-row items-start justify-between pb-4 pt-6 px-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Users className="h-5 w-5 text-[#D4AF37]" strokeWidth={2} />
                    <CardTitle className="text-lg font-bold text-[#1A1D20] font-display">
                      Current &amp; Recent Stays
                    </CardTitle>
                  </div>
                  <p className="text-[11px] text-gray-500 font-medium">
                    Guests currently in-house and recent arrivals.
                  </p>
                </div>
                <Link href="/admin/operations?tab=bookings" className="text-[11px] font-bold text-[#D4AF37] hover:text-[#B8860B] flex items-center gap-1 transition-colors mt-1">
                  View All <ArrowRight className="h-3 w-3" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-3 px-6 pb-6">
                {recentStays.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl bg-[#FBFBF9] border border-transparent hover:border-[#E5E2DC] transition-colors flex items-center justify-between gap-4 cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                        <Users className="h-5 w-5 text-emerald-600" strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#1A1D20]">{s.guestName}</p>
                        <p className="text-[11px] text-gray-500 font-medium mt-0.5">Room {s.roomNumber}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-right">
                      <div className="hidden sm:block">
                        <Badge
                          className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 shadow-none border-none mb-1 inline-block ${
                            s.status === 'ACTIVE' ? 'bg-[#E6F4EA] text-[#137333]' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {s.status}
                        </Badge>
                        <p className="text-[10px] text-gray-400 font-medium">Checked in &bull; Today, 2:15 PM</p>
                      </div>
                      <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center border border-gray-100 group-hover:bg-[#F2EFE9] transition-colors">
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Recent Service Requests */}
            <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-3xl overflow-hidden">
              <CardHeader className="flex flex-row items-start justify-between pb-4 pt-6 px-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <ClipboardList className="h-5 w-5 text-[#D4AF37]" strokeWidth={2} />
                    <CardTitle className="text-lg font-bold text-[#1A1D20] font-display">
                      Recent Service Requests
                    </CardTitle>
                  </div>
                  <p className="text-[11px] text-gray-500 font-medium">
                    Latest guest requests across all departments.
                  </p>
                </div>
                <Link href="/admin/requests" className="text-[11px] font-bold text-[#D4AF37] hover:text-[#B8860B] flex items-center gap-1 transition-colors mt-1">
                  Manage <ArrowRight className="h-3 w-3" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-0 border-t border-gray-100">
                {recentRequests.map((r) => (
                  <div
                    key={r.id}
                    className="py-4 border-b border-gray-100 flex items-center justify-between gap-4 cursor-pointer hover:bg-gray-50/50 transition-colors group px-6 -mx-6"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-[#F2EFE9] flex items-center justify-center shrink-0 border border-gray-200 text-gray-600">
                        <ClipboardList className="h-4 w-4" strokeWidth={1.5} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-xs font-bold text-[#1A1D20]">Room {r.roomNumber}</span>
                          <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">[{r.type}]</span>
                        </div>
                        <p className="text-[11px] text-[#1A1D20] font-medium line-clamp-1">{r.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-[10px] text-gray-400 font-medium hidden sm:inline-block w-16 text-right">
                        2 mins ago
                      </span>
                      <Badge
                        className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 shadow-none border-none w-16 justify-center ${
                          r.status === 'COMPLETED' ? 'bg-[#E6F4EA] text-[#137333]' : r.status === 'PENDING' ? 'bg-[#FFF8DC] text-[#B8860B]' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {r.status}
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-gray-500 transition-colors" />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Tab 2: Feedback Analytics */}
      {activeTab === 'feedback' && (
        <div className="animate-in fade-in duration-300">
          <AdminFeedbackAnalyticsView />
        </div>
      )}

      {/* Tab 3: Revenue Intelligence */}
      {activeTab === 'revenue' && (
        <div className="animate-in fade-in duration-300">
          <AdminRevenueView hideHeader={true} />
        </div>
      )}

      {/* Tab 4: Staff Scheduling */}
      {activeTab === 'staff' && (
        <div className="animate-in fade-in duration-300">
          <AdminStaffScheduleView hideHeader={true} />
        </div>
      )}
    </div>
  );
}
