'use client';

import * as React from 'react';
import Link from 'next/link';
import { 
  ClipboardList, 
  Sparkles, 
  Wrench, 
  UtensilsCrossed, 
  PhoneCall, 
  Car, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Plus,
  RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { timeAgo } from '@/lib/utils/utils';
import type { ServiceRequestItem } from '@/types';
import { useRoomParam } from '@/lib/utils/room';

export default function GuestRequestsPage() {
  const roomParam = useRoomParam();

  const [requests, setRequests] = React.useState<ServiceRequestItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');

  const fetchRequests = React.useCallback(async () => {
    setLoading(true);
    try {
      const q = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';
      const res = await fetch(`/api/guest/requests${q}`);
      const data = await res.json();
      if (data.success && data.data?.requests) {
        setRequests(data.data.requests);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [roomParam]);

  React.useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleCancel = async (id: string) => {
    try {
      const q = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';
      const res = await fetch(`/api/guest/requests/${id}${q}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CANCEL' }),
      });
      if (res.ok) {
        setRequests((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: 'CANCELLED' } : r))
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'HOUSEKEEPING': return <Sparkles className="h-4 w-4 text-emerald-500" />;
      case 'MAINTENANCE': return <Wrench className="h-4 w-4 text-amber-500" />;
      case 'ROOM_SERVICE': return <UtensilsCrossed className="h-4 w-4 text-teal-500" />;
      case 'RECEPTION': return <PhoneCall className="h-4 w-4 text-cyan-500" />;
      case 'TRANSPORT': return <Car className="h-4 w-4 text-indigo-500" />;
      default: return <Clock className="h-4 w-4 text-slate-500" />;
    }
  };

  const filteredRequests = requests.filter((r) => {
    if (filter === 'ACTIVE') return r.status === 'PENDING' || r.status === 'IN_PROGRESS' || r.status === 'ACCEPTED';
    if (filter === 'COMPLETED') return r.status === 'COMPLETED';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-display">
            My Service Requests
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track and manage your room requests in real time.
          </p>
        </div>

        <Link href="/guest/services">
          <Button variant="gradient" size="sm" className="rounded-xl gap-1 text-xs shadow-md shadow-emerald-600/20">
            <Plus className="h-3.5 w-3.5" />
            New
          </Button>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 w-fit">
        {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filter === tab
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Requests List */}
      <div className="space-y-3">
        {filteredRequests.map((req) => (
          <div
            key={req.id}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  {getIcon(req.type)}
                </div>
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {req.type.replace('_', ' ')}
                </span>
              </div>

              <Badge
                variant={
                  req.status === 'COMPLETED'
                    ? 'success'
                    : req.status === 'PENDING'
                    ? 'warning'
                    : req.status === 'CANCELLED'
                    ? 'destructive'
                    : 'info'
                }
                className="text-[10px] uppercase font-bold"
              >
                {req.status.replace('_', ' ')}
              </Badge>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
              {req.description}
            </p>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span>{timeAgo(req.createdAt)}</span>

              {req.status === 'PENDING' && (
                <button
                  onClick={() => handleCancel(req.id)}
                  className="text-rose-500 hover:text-rose-600 font-medium text-[11px] hover:underline"
                >
                  Cancel Request
                </button>
              )}
            </div>
          </div>
        ))}

        {filteredRequests.length === 0 && !loading && (
          <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
            <ClipboardList className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">No requests found</p>
            <p className="text-xs text-slate-400 mt-1 mb-4">You haven't made any requests in this category yet.</p>
            <Link href="/guest/services">
              <Button variant="gradient" size="sm" className="rounded-xl">
                Browse Services
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
