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
import { cn } from '@/lib/utils/utils';
import type { ServiceRequestItem } from '@/types';
import { useRoomParam, getClientRoomParam } from '@/lib/utils/room';

export default function GuestRequestsPage() {
  const roomParam = useRoomParam();

  const [requests, setRequests] = React.useState<ServiceRequestItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');

  const fetchRequests = React.useCallback(async () => {
    setLoading(true);
    try {
      const activeRoom = roomParam || getClientRoomParam() || '101';
      const q = `?roomCode=${encodeURIComponent(activeRoom)}`;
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
    // Optimistically update request status in UI immediately
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'CANCELLED' } : r))
    );

    try {
      const activeRoom = roomParam || getClientRoomParam() || '101';
      const q = `?roomCode=${encodeURIComponent(activeRoom)}`;

      let res = await fetch(`/api/guest/requests/${id}${q}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CANCEL', status: 'CANCELLED' }),
      });

      if (!res.ok) {
        res = await fetch(`/api/guest/requests/${id}/cancel${q}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'CANCEL', status: 'CANCELLED' }),
        });
      }

      if (!res.ok) {
        await fetch(`/api/staff/requests/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'CANCELLED' }),
        });
      }
    } catch (e) {
      console.error('Error cancelling request:', e);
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
          <h1 className="text-2xl font-bold text-gray-900 font-display">
            My Service Requests
          </h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Track and manage your room requests.
          </p>
        </div>

        <Link href="/guest/services">
          <button className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-xs font-bold rounded-full shadow-[0_4px_14px_rgba(212,175,55,0.3)] hover:scale-[1.02] active:scale-95 transition-all">
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
            New
          </button>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 p-1 rounded-2xl bg-[#EBE7DF]/50 w-fit">
        {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide transition-all ${
              filter === tab
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Requests List */}
      <div className="space-y-4">
        {filteredRequests.map((req) => (
          <div
            key={req.id}
            className="bg-white rounded-3xl p-4 shadow-soft flex flex-col gap-3 transition-transform hover:scale-[1.01]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F2EFE9] flex items-center justify-center text-primary shadow-inner">
                  {getIcon(req.type)}
                </div>
                <span className="text-xs font-bold text-gray-900 uppercase tracking-widest">
                  {req.type.replace('_', ' ')}
                </span>
              </div>

              <span
                className={cn(
                  "px-2 py-1 text-[10px] font-bold rounded-md uppercase tracking-wider",
                  req.status === 'COMPLETED'
                    ? "bg-primary/20 text-primary"
                    : req.status === 'PENDING'
                    ? "bg-[#F2EFE9] text-gray-600"
                    : req.status === 'CANCELLED'
                    ? "bg-red-100 text-red-600"
                    : "bg-[#FFE8CC] text-[#D97706]"
                )}
              >
                {req.status.replace('_', ' ')}
              </span>
            </div>

            <p className="text-sm text-gray-600 font-medium leading-relaxed px-1">
              {req.description}
            </p>

            <div className="flex items-center justify-between text-[11px] text-gray-400 pt-3 border-t border-gray-100 px-1">
              <span className="font-medium">{timeAgo(req.createdAt)}</span>

              {req.status === 'PENDING' && (
                <button
                  onClick={() => handleCancel(req.id)}
                  className="text-red-500 hover:text-red-700 font-bold uppercase tracking-wider transition-colors"
                >
                  Cancel Request
                </button>
              )}
            </div>
          </div>
        ))}

        {filteredRequests.length === 0 && !loading && (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 shadow-soft p-6">
            <ClipboardList className="h-12 w-12 text-gray-300 mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-[15px] font-bold text-gray-900">No requests found</p>
            <p className="text-xs text-gray-500 mt-1 mb-6 font-medium">You haven't made any requests in this category yet.</p>
            <Link href="/guest/services">
              <button className="px-6 py-2.5 bg-[#F2EFE9] text-gray-800 text-xs font-bold rounded-full hover:bg-primary hover:text-white transition-colors">
                Browse Services
              </button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
