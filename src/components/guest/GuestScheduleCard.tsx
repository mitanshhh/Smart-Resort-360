'use client';

import React from 'react';
import { 
  Calendar, 
  Clock, 
  Car, 
  UtensilsCrossed, 
  Sparkles, 
  MapPin, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight,
  Compass,
  XCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ServiceRequestItem } from '@/types';

interface GuestScheduleCardProps {
  requests: ServiceRequestItem[];
  onOpenDining: () => void;
  onOpenTransport: () => void;
  onCancelBooking?: (id: string) => Promise<void>;
}

export default function GuestScheduleCard({ 
  requests, 
  onOpenDining, 
  onOpenTransport,
  onCancelBooking 
}: GuestScheduleCardProps) {
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);

  // Filter for schedule-related requests (TRANSPORT, ROOM_SERVICE/Dining, SPA/RECEPTION bookings)
  // CRITICAL: Exclude cancelled bookings so they are removed from the schedule immediately
  const scheduledBookings = requests.filter((r) => {
    if (r.status === 'CANCELLED') return false;

    const isTransport = r.type === 'TRANSPORT' || /transport|shuttle|transfer|suv|sedan|scooter|enfield|buggy/i.test(r.description);
    const isDining = /dining|dinner|reservation|table|restaurant|food/i.test(r.description);
    const isSpa = /spa|massage|facial|yoga|wellness/i.test(r.description);
    return isTransport || isDining || isSpa;
  });

  const handleCancel = async (id: string) => {
    if (!onCancelBooking) return;
    setCancellingId(id);
    try {
      await onCancelBooking(id);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-3 font-sans">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-cyan-500" />
          My Scheduled Bookings &amp; Itinerary
        </h2>
        <span className="text-xs text-slate-400 font-medium">
          {scheduledBookings.length} Scheduled
        </span>
      </div>

      {scheduledBookings.length === 0 ? (
        <div className="p-4 sm:p-5 rounded-3xl bg-slate-900 border border-slate-800 text-white flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/30">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs sm:text-sm font-bold text-white">No Upcoming Bookings Scheduled</p>
            <p className="text-[11px] sm:text-xs text-slate-400">
              Your confirmed dining, transport, and spa reservations will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {scheduledBookings.map((booking) => {
            const isTransport = booking.type === 'TRANSPORT' || /transport|transfer|suv|sedan|scooter/i.test(booking.description);
            const isDining = /dining|dinner|reservation|table/i.test(booking.description);

            const icon = isTransport ? (
              <Car className="h-5 w-5 text-cyan-400" />
            ) : isDining ? (
              <UtensilsCrossed className="h-5 w-5 text-emerald-400" />
            ) : (
              <Sparkles className="h-5 w-5 text-amber-400" />
            );

            const categoryLabel = isTransport
              ? 'Transportation Transfer'
              : isDining
              ? 'Dining & Table Reservation'
              : 'Spa & Resort Service';

            const statusBadge =
              booking.status === 'COMPLETED' ? (
                <Badge variant="success" className="text-[10px] uppercase font-bold">
                  Confirmed / Served
                </Badge>
              ) : booking.status === 'ACCEPTED' || booking.status === 'IN_PROGRESS' ? (
                <Badge variant="info" className="text-[10px] uppercase font-bold">
                  Confirmed &amp; On Way
                </Badge>
              ) : (
                <Badge variant="warning" className="text-[10px] uppercase font-bold">
                  Pending Dispatch
                </Badge>
              );

            return (
              <div
                key={booking.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {categoryLabel}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {booking.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <div className="flex items-center gap-2">
                    {statusBadge}
                    {onCancelBooking && booking.status === 'PENDING' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancel(booking.id);
                        }}
                        disabled={cancellingId === booking.id}
                        className="text-[10px] text-rose-500 hover:text-rose-400 font-semibold px-2 py-0.5 rounded-lg border border-rose-500/30 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                        title="Cancel this booking"
                      >
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Room 101
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
