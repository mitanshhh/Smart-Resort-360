'use client';

import * as React from 'react';
import Link from 'next/link';
import { 
  Building2, 
  Users, 
  DoorOpen, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  TrendingUp, 
  ArrowUpRight,
  Sparkles,
  RefreshCw,
  LogOut,
  LogIn
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo } from '@/lib/utils/utils';
import type { DashboardStats } from '@/types';

export default function AdminDashboardPage() {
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

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight font-display">
            Executive Overview
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time resort operations, occupancy metrics, and security audit telemetry.
          </p>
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

          <Link href="/admin/bookings">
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
            <Link href="/admin/bookings" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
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
  );
}
