'use client';

import React from 'react';
import Link from 'next/link';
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
      <div className="flex items-center justify-between px-2">
        <h3 className="text-xs font-bold tracking-widest uppercase text-gray-800 flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-primary" />
          Scheduled Bookings &amp; Itinerary ({scheduledBookings.length})
        </h3>
        <Link 
          href="/guest/requests" 
          className="text-xs text-primary font-bold tracking-widest uppercase hover:underline flex items-center gap-1"
        >
          View All
          <ChevronRight className="w-3 h-3" strokeWidth={2} />
        </Link>
      </div>

      {scheduledBookings.length === 0 ? (
        <div className="p-5 rounded-3xl bg-surface border border-border/40 text-foreground flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-2xl bg-surface-container flex items-center justify-center shrink-0 border border-border/30 text-secondary">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-foreground">No Upcoming Bookings</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Your confirmed dining, transport, and spa reservations will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {scheduledBookings.slice(0, 4).map((booking) => {
            const isTransport = booking.type === 'TRANSPORT' || /transport|transfer|suv|sedan|scooter/i.test(booking.description);
            const isDining = /dining|dinner|reservation|table/i.test(booking.description);

            const icon = isTransport ? (
              <Car className="h-5 w-5 text-primary" strokeWidth={1.5} />
            ) : isDining ? (
              <UtensilsCrossed className="h-5 w-5 text-primary" strokeWidth={1.5} />
            ) : (
              <Sparkles className="h-5 w-5 text-primary" strokeWidth={1.5} />
            );

            const categoryLabel = isTransport
              ? 'Transportation Transfer'
              : isDining
              ? 'Dining & Table Reservation'
              : 'Spa & Resort Service';

            const statusBadge =
              booking.status === 'COMPLETED' ? (
                <span className="px-1.5 py-0.5 bg-primary/20 text-primary text-[8px] font-bold uppercase rounded">Confirmed</span>
              ) : booking.status === 'ACCEPTED' || booking.status === 'IN_PROGRESS' ? (
                <span className="px-1.5 py-0.5 bg-[#D1FAE5] text-[#059669] text-[8px] font-bold uppercase rounded">On Way</span>
              ) : (
                <span className="px-1.5 py-0.5 bg-[#F2EFE9] text-gray-600 text-[8px] font-bold uppercase rounded">Pending</span>
              );

            return (
              <div
                key={booking.id}
                className="bg-white rounded-2xl p-3 shadow-soft flex gap-3.5 transition-transform hover:scale-[1.005]"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  {icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wide">
                      Room 101 • {booking.type}
                    </p>
                    {statusBadge}
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-gray-900 leading-tight truncate">
                    {categoryLabel}
                  </h4>
                  <p className="text-xs text-gray-600 mt-0.5 line-clamp-1 leading-snug">
                    {booking.description}
                  </p>
                  
                  <div className="flex justify-between items-center mt-1.5">
                    {onCancelBooking && booking.status === 'PENDING' ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancel(booking.id);
                        }}
                        disabled={cancellingId === booking.id}
                        className="text-[9px] text-red-500 hover:text-red-700 font-bold uppercase tracking-wider"
                      >
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    ) : <div/>}
                    <span className="text-[9px] text-gray-400 uppercase font-medium">
                      ID: {booking.id.slice(0, 8)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {scheduledBookings.length > 4 && (
            <Link
              href="/guest/requests"
              className="text-center py-2 bg-white rounded-2xl text-[11px] font-bold text-primary hover:underline shadow-sm border border-gray-100 flex items-center justify-center gap-1.5 transition-colors mt-1"
            >
              <span>View all {scheduledBookings.length} scheduled reservations</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
