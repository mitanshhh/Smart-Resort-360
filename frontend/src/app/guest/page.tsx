'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Sparkles, 
  Bot, 
  UtensilsCrossed, 
  Wrench, 
  PhoneCall, 
  Key, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  Waves,
  Coffee,
  Sun,
  ShieldAlert,
  Compass
} from 'lucide-react';
import { StayHeader } from '@/components/guest/StayHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo } from '@/lib/utils/utils';
import type { GuestStayInfo, ServiceRequestItem } from '@/types';
import InRoomDiningModal from '@/components/dining/InRoomDiningModal';
import TransportServicesModal from '@/components/transport/TransportServicesModal';
import ResortExperiencesModal from '@/components/guest/ResortExperiencesModal';
import GuestScheduleCard from '@/components/guest/GuestScheduleCard';
import { useRoomParam } from '@/lib/utils/room';

export default function GuestHomePage() {
  const router = useRouter();
  const roomParam = useRoomParam();

  const [stayInfo, setStayInfo] = React.useState<GuestStayInfo | null>(null);
  const [requests, setRequests] = React.useState<ServiceRequestItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [quickNotice, setQuickNotice] = React.useState<string | null>(null);

  const [isDiningModalOpen, setIsDiningModalOpen] = React.useState(false);
  const [isTransportModalOpen, setIsTransportModalOpen] = React.useState(false);
  const [isExperiencesModalOpen, setIsExperiencesModalOpen] = React.useState(false);

  React.useEffect(() => {
    if (roomParam) {
      sessionStorage.setItem('active_room', roomParam);
    }
  }, [roomParam]);

  const loadData = React.useCallback(async () => {
    try {
      const q = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';
      const stayRes = await fetch(`/api/guest/stay${q}`);
      if (stayRes.status === 401) {
        router.push('/guest/stay-ended');
        return;
      }
      const stayData = await stayRes.json();
      if (stayData.success && stayData.data) {
        setStayInfo(stayData.data);
      }

      const reqRes = await fetch(`/api/guest/requests${q}`);
      if (reqRes.ok) {
        const reqData = await reqRes.json();
        if (reqData.success && reqData.data?.requests) {
          setRequests(reqData.data.requests);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [roomParam, router]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQuickRequest = async (type: string, desc: string) => {
    try {
      const q = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';
      const res = await fetch(`/api/guest/requests${q}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          description: desc,
          priority: 'NORMAL',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setQuickNotice(`Submitted: "${desc}"`);
        setTimeout(() => setQuickNotice(null), 4000);
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCancelBooking = async (id: string) => {
    try {
      const res = await fetch(`/api/guest/requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CANCEL' }),
      });
      if (res.ok) {
        setRequests((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: 'CANCELLED' } : r))
        );
        setQuickNotice('Booking cancelled and removed from schedule.');
        setTimeout(() => setQuickNotice(null), 4000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-48 rounded-3xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  const activeRequests = requests.filter(r => r.status === 'PENDING' || r.status === 'IN_PROGRESS' || r.status === 'ACCEPTED');

  return (
    <div className="space-y-6">
      {quickNotice && (
        <div className="p-4 rounded-2xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-between shadow-lg shadow-emerald-600/20 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{quickNotice}</span>
          </div>
          <Link href="/guest/requests" className="underline font-bold">
            Track
          </Link>
        </div>
      )}

      {/* Hero Card */}
      <StayHeader
        roomNumber={stayInfo?.room?.number || '101'}
        roomType={stayInfo?.room?.type || 'STANDARD'}
        guestName={stayInfo?.guest?.firstName || 'Valued Guest'}
        checkOutDate={stayInfo?.stay?.checkOutAt}
        wifiSsid={stayInfo?.resort?.wifiSsid}
        wifiPassword={stayInfo?.resort?.wifiPassword}
      />

      {/* AI Concierge Banner */}
      <Link href="/guest/chat" className="block group">
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all transform group-active:scale-[0.99] relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 w-32 bg-white/10 skew-x-12 pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0">
                <Bot className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  AI Digital Concierge
                  <Sparkles className="h-4 w-4 text-amber-300" />
                </h3>
                <p className="text-xs text-white/80">
                  Instant room service, towels, advice &amp; bookings
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-white/80 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </Link>

      {/* Live Requests Tracker */}
      {activeRequests.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-500" />
              Active Service Orders ({activeRequests.length})
            </h2>
            <Link href="/guest/requests" className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
              View All
            </Link>
          </div>

          <div className="space-y-2">
            {activeRequests.map((req) => (
              <div
                key={req.id}
                className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-1">
                      {req.description}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {timeAgo(req.createdAt)}
                    </p>
                  </div>
                </div>

                <Badge
                  variant={req.status === 'PENDING' ? 'warning' : 'info'}
                  className="text-[10px] uppercase font-bold shrink-0"
                >
                  {req.status === 'PENDING' ? 'Dispatched' : 'In Progress'}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* My Scheduled Bookings & Itinerary Section */}
      <GuestScheduleCard
        requests={requests}
        onOpenDining={() => setIsDiningModalOpen(true)}
        onOpenTransport={() => setIsTransportModalOpen(true)}
        onCancelBooking={handleCancelBooking}
      />

      {/* Quick 1-Click Action Buttons */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Quick Room Requests
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => handleQuickRequest('HOUSEKEEPING', 'Need 2 Extra Luxury Bath Towels')}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 text-left transition-all group shadow-sm active:scale-95"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Extra Towels</p>
            <p className="text-[11px] text-slate-500">1-click order</p>
          </button>

          <button
            onClick={() => handleQuickRequest('HOUSEKEEPING', 'Full Room Cleaning Request')}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-teal-500 dark:hover:border-teal-500 text-left transition-all group shadow-sm active:scale-95"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-2 group-hover:bg-teal-600 group-hover:text-white transition-colors">
              <Key className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Clean Room</p>
            <p className="text-[11px] text-slate-500">Housekeeping visit</p>
          </button>

          <Link
            href="/guest/services?cat=ROOM_SERVICE"
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-cyan-500 dark:hover:border-cyan-500 text-left transition-all group shadow-sm active:scale-95 block"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-2 group-hover:bg-cyan-600 group-hover:text-white transition-colors">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Room Service</p>
            <p className="text-[11px] text-slate-500">Food &amp; beverages</p>
          </Link>

          <Link
            href="/guest/services?cat=MAINTENANCE"
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-amber-500 dark:hover:border-amber-500 text-left transition-all group shadow-sm active:scale-95 block"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Wrench className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Maintenance</p>
            <p className="text-[11px] text-slate-500">AC, TV, plumbing</p>
          </Link>
        </div>
      </div>

      {/* Resort Experiences & Services Section */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Resort Experiences
        </h2>

        <div className="grid grid-cols-1 gap-3">
          {/* Resort Experiences & Spa Amenities Booking Card */}
          <div
            onClick={() => setIsExperiencesModalOpen(true)}
            className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-purple-950 via-indigo-950 to-slate-900 border border-indigo-800/60 text-white flex items-center justify-between gap-3 cursor-pointer hover:border-indigo-500/80 hover:shadow-lg hover:shadow-indigo-500/10 transition-all group"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0 border border-indigo-500/30 group-hover:scale-105 transition-transform">
                <Compass className="h-6 w-6 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm sm:text-base font-bold text-white flex items-center gap-2 truncate">
                  Resort Experiences, Spa &amp; Activities
                  <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                </p>
                <p className="text-xs text-indigo-200/80 truncate">
                  Ayurvedic Spas, Private Cabanas, Watersports &amp; Tours (Instant Booking &bull; ₹)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="px-3 py-1 rounded-xl bg-indigo-900/80 border border-indigo-500/40 text-indigo-200 font-semibold text-xs whitespace-nowrap shrink-0">
                Book (₹)
              </span>
              <ChevronRight className="h-5 w-5 text-indigo-300 group-hover:translate-x-1 transition-transform shrink-0" />
            </div>
          </div>

          {/* Full In-Room Dining & Bar Card */}
          <div
            onClick={() => setIsDiningModalOpen(true)}
            className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border border-slate-800 text-white flex items-center justify-between gap-3 cursor-pointer hover:border-emerald-500/50 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30 group-hover:scale-105 transition-transform">
                <UtensilsCrossed className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm sm:text-base font-bold text-white flex items-center gap-2 truncate">
                  Gourmet In-Room Dining &amp; Bar Menu
                  <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                </p>
                <p className="text-xs text-slate-400 truncate">
                  Starters, Mains, Pizzas, Desserts, Cocktails &amp; Spirits (Prices in ₹ INR)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="px-3 py-1 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 font-semibold text-xs whitespace-nowrap shrink-0">
                Full Menu (₹)
              </span>
              <ChevronRight className="h-5 w-5 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
            </div>
          </div>

          {/* Travel Desk & Transport Catalog Card */}
          <div
            onClick={() => setIsTransportModalOpen(true)}
            className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-cyan-950 via-slate-900 to-slate-900 border border-slate-800 text-white flex items-center justify-between gap-3 cursor-pointer hover:border-cyan-500/50 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/30 group-hover:scale-105 transition-transform">
                <Sun className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm sm:text-base font-bold text-white flex items-center gap-2 truncate">
                  Travel Desk &amp; Transportation Catalog
                </p>
                <p className="text-xs text-slate-400 truncate">
                  Airport Transfers, Railway Shuttle, Sightseeing, Scooter &amp; Enfield Rentals (₹)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="px-3 py-1 rounded-xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 font-semibold text-xs whitespace-nowrap shrink-0">
                Travel Desk (₹)
              </span>
              <ChevronRight className="h-5 w-5 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
            </div>
          </div>

          {/* Infinity Pool */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-800 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                <Waves className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold text-white truncate">Infinity Pool &amp; Cabanas</p>
                <p className="text-[11px] text-slate-400 truncate">Open until 10:00 PM &bull; Heated</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-semibold text-xs whitespace-nowrap shrink-0">
              Open Now
            </span>
          </div>

          {/* Sunrise Cafe */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-800 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Coffee className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold text-white truncate">Sunrise Café &amp; Bakery</p>
                <p className="text-[11px] text-slate-400 truncate">Breakfast buffet 6:30 AM - 11:00 AM</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-amber-950/60 border border-amber-500/30 text-amber-300 font-semibold text-xs whitespace-nowrap shrink-0">
              Dining
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Modals */}
      <InRoomDiningModal
        isOpen={isDiningModalOpen}
        onClose={() => setIsDiningModalOpen(false)}
        onSubmitOrder={(orderText) => {
          setIsDiningModalOpen(false);
          router.push(`/guest/chat?initialMsg=${encodeURIComponent(orderText)}`);
        }}
      />

      <TransportServicesModal
        isOpen={isTransportModalOpen}
        onClose={() => setIsTransportModalOpen(false)}
        onSubmitBooking={(bookingText) => {
          setIsTransportModalOpen(false);
          router.push(`/guest/chat?initialMsg=${encodeURIComponent(bookingText)}`);
        }}
      />

      <ResortExperiencesModal
        isOpen={isExperiencesModalOpen}
        onClose={() => setIsExperiencesModalOpen(false)}
        roomCode={roomParam || undefined}
        onBookingSuccess={(details) => {
          setQuickNotice(`Booked: ${details}`);
          setTimeout(() => setQuickNotice(null), 4000);
          loadData();
        }}
      />
    </div>
  );
}
