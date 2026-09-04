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
  Award
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo } from '@/lib/utils/utils';
import type { DashboardStats } from '@/types';
import AdminRevenuePage from '@/app/admin/revenue/page';
import AdminStaffSchedulePage from '@/app/admin/staff-schedule/page';
import SurveyAnalytics from '@/components/admin/SurveyAnalytics';
import ResortFeaturesManager from '@/components/admin/ResortFeaturesManager';
import SurveyQuestionsManager from '@/components/admin/SurveyQuestionsManager';

export default function ExecutiveCommandCenterPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState('overview');
  const [feedbackSubTab, setFeedbackSubTab] = React.useState<'analytics' | 'questions'>('analytics');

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

  const setTab = (tabId: string) => {
    setActiveTab(tabId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tabId);
      window.history.pushState({}, '', url.toString());
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Unified Top Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-display flex items-center gap-2.5">
            {activeTab === 'features' ? (
              <>
                <Sparkles className="h-7 w-7 text-amber-400" />
                Resort Features &amp; Paid Experiences
              </>
            ) : activeTab === 'staff' ? (
              <>
                <Clock className="h-7 w-7 text-emerald-400" />
                Staff Scheduling &amp; Roster Management
              </>
            ) : activeTab === 'revenue' ? (
              <>
                <TrendingUp className="h-7 w-7 text-emerald-400" />
                Revenue Intelligence &amp; Dynamic Pricing
              </>
            ) : activeTab === 'feedback' ? (
              <>
                <Award className="h-7 w-7 text-amber-400" />
                Guest Feedback &amp; Survey Configuration
              </>
            ) : (
              <>
                <LayoutDashboard className="h-7 w-7 text-emerald-400" />
                Executive Command Center
              </>
            )}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {activeTab === 'features'
              ? 'Configure luxury experiences, cabanas, spa therapies, capacities, and pricing with instant guest UI synchronization.'
              : activeTab === 'staff'
              ? "Interactive weekly schedule grid with 1-click AI auto-assignment, instant shift editing, and tomorrow's coverage health monitor."
              : activeTab === 'revenue'
              ? 'Algorithmic demand scoring, RevPAR optimization, and 1-click dynamic rate deployment across room inventory.'
              : activeTab === 'feedback'
              ? 'AI-driven natural language sentiment evaluation, departure survey questions management, and dynamic service linkages.'
              : 'Real-time resort operations, revenue intelligence, and staff workload forecaster.'}
          </p>
        </div>

        {/* Pill Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 self-start sm:self-auto overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard },
            { id: 'features', label: 'Resort Features & Pricing', icon: Sparkles },
            { id: 'revenue', label: 'Revenue Intelligence', icon: TrendingUp },
            { id: 'staff', label: 'Staff Scheduling', icon: Clock },
            { id: 'feedback', label: 'Guest Feedback & Questions', icon: Award },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Overview Dashboard */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* Top Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Live Resort Operations
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchDashboard}
                disabled={loading}
                className="rounded-xl border-slate-700 text-slate-200 gap-2 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>

              <Link href="/admin/operations?tab=bookings">
                <Button variant="gradient" size="sm" className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20">
                  <LogIn className="h-4 w-4" /> Check-In Guest
                </Button>
              </Link>
            </div>
          </div>

          {/* KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Occupancy Rate
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-bold text-white font-display">
                    {stats?.occupancyRate || 0}%
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {stats?.occupiedRooms || 0} of {stats?.totalRooms || 0} rooms occupied
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Active Stays
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                    <Users className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-bold text-white font-display">
                    {stats?.activeStays || 0}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Checked-in guest parties
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Pending Requests
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
                    <Clock className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-bold text-white font-display">
                    {stats?.pendingRequests || 0}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {stats?.inProgressRequests || 0} in progress
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Active Sessions
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-bold text-white font-display">
                    {stats?.activeSessions || 0}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Authenticated guest devices
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Grid: Recent Stays & Recent Requests */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Stays */}
            <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-bold text-white">
                  Current &amp; Recent Stays
                </CardTitle>
                <Link href="/admin/operations?tab=bookings" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
                  View All <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {recentStays.map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-white">{s.guestName}</p>
                      <p className="text-[11px] text-slate-400">Room {s.roomNumber}</p>
                    </div>
                    <Badge
                      variant={s.status === 'ACTIVE' ? 'success' : 'secondary'}
                      className="text-[10px] uppercase font-bold"
                    >
                      {s.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Recent Service Requests */}
            <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-bold text-white">
                  Recent Service Requests
                </CardTitle>
                <Link href="/admin/requests" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
                  Manage <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {recentRequests.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">Room {r.roomNumber}</span>
                        <span className="text-[10px] text-slate-400 font-mono">[{r.type}]</span>
                      </div>
                      <p className="text-[11px] text-slate-300 line-clamp-1">{r.description}</p>
                    </div>
                    <Badge
                      variant={r.status === 'COMPLETED' ? 'success' : r.status === 'PENDING' ? 'warning' : 'info'}
                      className="text-[10px] uppercase font-bold shrink-0"
                    >
                      {r.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Tab 2: Resort Features & Paid Experiences */}
      {activeTab === 'features' && (
        <div className="animate-in fade-in duration-300">
          <ResortFeaturesManager />
        </div>
      )}

      {/* Tab 3: Revenue Intelligence */}
      {activeTab === 'revenue' && (
        <div className="animate-in fade-in duration-300">
          <AdminRevenuePage hideHeader={true} />
        </div>
      )}

      {/* Tab 4: Staff Scheduling */}
      {activeTab === 'staff' && (
        <div className="animate-in fade-in duration-300">
          <AdminStaffSchedulePage hideHeader={true} />
        </div>
      )}

      {/* Tab 5: Guest Feedback & Survey Questions */}
      {activeTab === 'feedback' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Sub-tab pills */}
          <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800 w-fit">
            <button
              onClick={() => setFeedbackSubTab('analytics')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                feedbackSubTab === 'analytics'
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sentiment Analytics &amp; Reviews
            </button>
            <button
              onClick={() => setFeedbackSubTab('questions')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                feedbackSubTab === 'questions'
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Manage Survey Questions &amp; Logic
            </button>
          </div>

          {feedbackSubTab === 'analytics' ? <SurveyAnalytics /> : <SurveyQuestionsManager />}
        </div>
      )}
    </div>
  );
}
