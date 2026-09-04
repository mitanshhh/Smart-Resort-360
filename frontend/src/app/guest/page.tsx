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
  ShieldAlert
} from 'lucide-react';
import { StayHeader } from '@/components/guest/StayHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo, cn } from '@/lib/utils/utils';
import type { GuestStayInfo, ServiceRequestItem } from '@/types';
import InRoomDiningModal from '@/components/dining/InRoomDiningModal';
import TransportServicesModal from '@/components/transport/TransportServicesModal';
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
        <div className="p-4 rounded-[24px] bg-primary text-primary-foreground text-xs font-semibold flex items-center justify-between shadow-lg shadow-primary/20 animate-fade-in duration-300">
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
        checkOutDate={stayInfo?.stay?.checkOutAt || undefined}
        wifiSsid={stayInfo?.resort?.wifiSsid}
        wifiPassword={stayInfo?.resort?.wifiPassword}
      />

      {/* AI Concierge Banner */}
      <Link href="/guest/chat" className="block group">
        <div className="bg-gradient-to-r from-[#111111] to-[#2a241c] rounded-2xl p-4 flex items-center justify-between shadow-dark border border-primary/20 relative z-10 transition-transform hover:scale-[1.01] mt-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/30">
              <Bot className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h4 className="font-display text-lg text-primary font-medium">AI Digital Concierge</h4>
              <p className="text-xs text-white/70">Your personal assistant 24/7</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 opacity-70 text-primary group-hover:translate-x-1 transition-all" />
        </div>
      </Link>

      {/* Live Requests Tracker */}
      {activeRequests.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-800 flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Active Service Orders ({activeRequests.length})
            </h3>
            <Link href="/guest/requests" className="text-xs text-primary font-bold tracking-widest uppercase hover:underline flex items-center gap-1">
              View All
              <ChevronRight className="w-3 h-3" strokeWidth={2} />
            </Link>
          </div>

          <div className="bg-white rounded-3xl p-2 shadow-soft flex flex-col gap-1">
            {activeRequests.map((req) => (
              <div
                key={req.id}
                className="flex items-center gap-4 p-3 rounded-2xl bg-gray-50/50 hover:bg-gray-50 transition-colors group"
              >
                <div className="w-14 h-14 rounded-xl bg-gray-100 border border-gray-100 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
                  <Sparkles className="h-6 w-6 text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-gray-900 truncate">
                    {req.description}
                  </h4>
                  <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider mt-0.5">
                    {timeAgo(req.createdAt)}
                  </p>
                </div>
                
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className={cn(
                      "px-2 py-1 text-[10px] font-bold rounded-md",
                      req.status === 'PENDING'
                        ? "bg-[#F2EFE9] text-gray-600"
                        : "bg-[#FFE8CC] text-[#D97706]"
                    )}
                  >
                    {req.status === 'PENDING' ? 'Pending' : 'In Progress'}
                  </span>
                </div>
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
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-800 px-2">
          Quick Room Requests
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => handleQuickRequest('HOUSEKEEPING', 'Need 2 Extra Luxury Bath Towels')}
            className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-soft border border-transparent hover:border-primary/30 text-left transition-colors active:scale-[0.97]"
          >
            <div className="flex items-center gap-3">
              <Sparkles className="h-6 w-6 text-primary" strokeWidth={1.5} />
              <div>
                <h4 className="text-sm font-bold text-gray-900">Extra Towels</h4>
                <p className="text-[10px] text-gray-500">Amenities</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-400" strokeWidth={2} />
          </button>

          <button
            onClick={() => handleQuickRequest('HOUSEKEEPING', 'Full Room Cleaning Request')}
            className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-soft border border-transparent hover:border-primary/30 text-left transition-colors active:scale-[0.97]"
          >
            <div className="flex items-center gap-3">
              <Key className="h-6 w-6 text-primary" strokeWidth={1.5} />
              <div>
                <h4 className="text-sm font-bold text-gray-900">Clean Room</h4>
                <p className="text-[10px] text-gray-500">Housekeeping</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-400" strokeWidth={2} />
          </button>

          <Link
            href="/guest/services?cat=ROOM_SERVICE"
            className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-soft border border-transparent hover:border-primary/30 text-left transition-colors active:scale-[0.97]"
          >
            <div className="flex items-center gap-3">
              <UtensilsCrossed className="h-6 w-6 text-primary" strokeWidth={1.5} />
              <div>
                <h4 className="text-sm font-bold text-gray-900">Room Service</h4>
                <p className="text-[10px] text-gray-500">Food &amp; Beverages</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-400" strokeWidth={2} />
          </Link>

          <Link
            href="/guest/services?cat=MAINTENANCE"
            className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-soft border border-transparent hover:border-primary/30 text-left transition-colors active:scale-[0.97]"
          >
            <div className="flex items-center gap-3">
              <Wrench className="h-6 w-6 text-primary" strokeWidth={1.5} />
              <div>
                <h4 className="text-sm font-bold text-gray-900">Maintenance</h4>
                <p className="text-[10px] text-gray-500">Fix or repair</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-400" strokeWidth={2} />
          </Link>
        </div>
      </div>

      {/* Resort Experiences & Services Section */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-800 px-2">
          Experiences & Dining
        </h3>

        <div className="bg-white rounded-3xl p-2 shadow-soft flex flex-col gap-1">
          {/* Full In-Room Dining & Bar Card */}
          <div
            onClick={() => setIsDiningModalOpen(true)}
            className="flex items-center gap-4 p-2 rounded-2xl hover:bg-gray-50 transition-colors cursor-pointer group active:scale-[0.99]"
          >
            <img alt="In-Room Dining" className="w-16 h-12 rounded-xl object-cover" src="https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=300&auto=format&fit=crop" />
            <div className="flex-1">
              <h4 className="text-sm font-bold text-gray-900">Gourmet In-Room Dining</h4>
              <p className="text-[10px] text-gray-500 mt-0.5">Curated dining, delivered to you</p>
            </div>
            <ChevronRight className="w-4 h-4 mr-2 text-gray-400 group-hover:text-primary transition-colors" strokeWidth={2} />
          </div>

          {/* Travel Desk & Transport Catalog Card */}
          <div
            onClick={() => setIsTransportModalOpen(true)}
            className="flex items-center gap-4 p-2 rounded-2xl hover:bg-gray-50 transition-colors cursor-pointer group active:scale-[0.99]"
          >
            <img alt="Travel Desk" className="w-16 h-12 rounded-xl object-cover" src="https://images.unsplash.com/photo-1599946347371-68eb71b16afc?q=80&w=300&auto=format&fit=crop" />
            <div className="flex-1">
              <h4 className="text-sm font-bold text-gray-900">Travel Desk & Transport</h4>
              <p className="text-[10px] text-gray-500 mt-0.5">Airport transfers, city tours & more</p>
            </div>
            <ChevronRight className="w-4 h-4 mr-2 text-gray-400 group-hover:text-primary transition-colors" strokeWidth={2} />
          </div>

          {/* Infinity Pool */}
          <div className="flex items-center gap-4 p-2 rounded-2xl hover:bg-gray-50 transition-colors cursor-pointer group active:scale-[0.99]">
            <img alt="Infinity Pool" className="w-16 h-12 rounded-xl object-cover" src="https://images.unsplash.com/photo-1571896349842-33c89424de2d?q=80&w=300&auto=format&fit=crop" />
            <div className="flex-1">
              <h4 className="text-sm font-bold text-gray-900">Infinity Pool & Cabana</h4>
              <p className="text-[10px] text-gray-500 mt-0.5">Open daily • 6:00 AM – 7:00 PM</p>
            </div>
            <span className="text-[10px] font-bold text-green-600 uppercase mr-2">Open Now</span>
          </div>

          {/* Sunrise Cafe */}
          <div className="flex items-center gap-4 p-2 rounded-2xl hover:bg-gray-50 transition-colors cursor-pointer group active:scale-[0.99]">
            <img alt="Sunrise Cafe" className="w-16 h-12 rounded-xl object-cover" src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=300&auto=format&fit=crop" />
            <div className="flex-1">
              <h4 className="text-sm font-bold text-gray-900">Sunrise Café & Bakery</h4>
              <p className="text-[10px] text-gray-500 mt-0.5">Breakfast open • 7:00 AM – 10:30 AM</p>
            </div>
            <span className="text-[10px] font-bold text-primary uppercase mr-2">View Menu</span>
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
    </div>
  );
}
