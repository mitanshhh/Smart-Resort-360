'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Sparkles, 
  MessageCircle, 
  MessageSquare,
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
  Compass,
  Car
} from 'lucide-react';
import { StayHeader } from '@/components/guest/StayHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo, cn } from '@/lib/utils/utils';
import type { GuestStayInfo, ServiceRequestItem, ResortFeatureItem } from '@/types';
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
  const [features, setFeatures] = React.useState<ResortFeatureItem[]>([]);
  const [selectedExperience, setSelectedExperience] = React.useState<ResortFeatureItem | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = React.useState<string | undefined>(undefined);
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

      const featRes = await fetch('/api/guest/features');
      if (featRes.ok) {
        const featData = await featRes.json();
        if (featData.success && featData.data?.features) {
          setFeatures(featData.data.features);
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
        <div className="h-48 rounded-3xl bg-[#F2EFE9]" />
        <div className="h-28 rounded-2xl bg-[#F2EFE9]" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 rounded-2xl bg-[#F2EFE9]" />
          <div className="h-24 rounded-2xl bg-[#F2EFE9]" />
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
        guestName={stayInfo?.guest ? `${stayInfo.guest.firstName} ${stayInfo.guest.lastName}`.trim() : 'Valued Guest'}
        checkOutDate={stayInfo?.stay?.checkOutAt || undefined}
        wifiSsid={stayInfo?.resort?.wifiSsid}
        wifiPassword={stayInfo?.resort?.wifiPassword}
      />


      {/* Active Service Orders */}
      {activeRequests.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-800 flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Active Orders ({activeRequests.length})
            </h3>
            <Link href="/guest/requests" className="text-xs text-primary font-bold tracking-widest uppercase hover:underline flex items-center gap-1">
              View All ({activeRequests.length})
              <ChevronRight className="w-3 h-3" strokeWidth={2} />
            </Link>
          </div>

          <div className="bg-white rounded-2xl p-2 shadow-soft flex flex-col gap-1.5">
            {activeRequests.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-gray-50/50 hover:bg-gray-50 transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-100 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
                  <Sparkles className="h-4 w-4 text-primary/70" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-gray-900 truncate">
                    {req.description}
                  </h4>
                  <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">
                    {timeAgo(req.createdAt)}
                  </p>
                </div>
                
                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  <span
                    className={cn(
                      "px-2 py-0.5 text-[9px] font-bold rounded-md",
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

            {activeRequests.length > 4 && (
              <Link
                href="/guest/requests"
                className="p-2 text-center text-xs font-bold text-primary hover:underline bg-gray-50/80 rounded-xl transition-colors mt-0.5"
              >
                + View {activeRequests.length - 4} more active order{activeRequests.length - 4 > 1 ? 's' : ''}
              </Link>
            )}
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

      {/* SEPARATE SECTION 1: IN-ROOM DINING & CULINARY SERVICES */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#14213D] flex items-center gap-1.5">
              <UtensilsCrossed className="h-4 w-4 text-[#C89B3C]" />
              In-Room Dining &amp; Culinary
            </h3>
            <p className="text-[11px] text-gray-500 font-medium mt-0.5">
              Fresh suite room delivery &amp; specialty dining
            </p>
          </div>
          <Link 
            href="/guest/services?cat=ROOM_SERVICE" 
            className="text-[11px] font-bold text-[#C89B3C] hover:underline flex items-center gap-0.5 shrink-0"
          >
            All Dining
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="bg-white rounded-3xl p-3 shadow-soft flex flex-col gap-2.5">
          {/* Main In-Room Dining & Kitchen Ordering Card */}
          <div
            onClick={() => setIsDiningModalOpen(true)}
            className="flex items-center gap-4 p-3 rounded-2xl bg-[#FDFBF7] border border-[#E5E1D8] hover:border-[#C89B3C]/50 hover:bg-[#FAF8F3] transition-colors cursor-pointer group active:scale-[0.99]"
          >
            <img 
              alt="Gourmet In-Room Dining" 
              className="w-16 h-14 rounded-xl object-cover shrink-0 shadow-sm" 
              src="https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=300&auto=format&fit=crop" 
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-[#14213D] group-hover:text-[#C89B3C] transition-colors truncate">
                  Gourmet In-Room Dining
                </h4>
                <Badge className="bg-[#C89B3C]/10 text-[#C89B3C] text-[9px] font-bold py-0 h-4 border-none shrink-0">
                  Room Delivery
                </Badge>
              </div>
              <p className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">
                Curated breakfast, chef mains, cocktails &amp; desserts delivered to your room
              </p>
            </div>
            <span className="text-[11px] font-bold text-white bg-[#C89B3C] hover:bg-[#B8860B] px-3 py-1.5 rounded-xl shrink-0 shadow-sm">
              Order Food
            </span>
          </div>

          {/* Admin Added Dining Features (e.g. Candlelight Beachside Dinner, Wine Tastings) */}
          {features
            .filter((f) => f.category === 'DINING')
            .map((feat) => (
              <div
                key={feat.id}
                onClick={() => {
                  setSelectedExperience(feat);
                  setSelectedCategoryFilter('DINING');
                  setIsExperiencesModalOpen(true);
                }}
                className="flex items-center gap-4 p-3 rounded-2xl bg-white border border-[#E5E1D8]/80 hover:border-[#C89B3C]/50 hover:bg-[#FAF9F5] transition-colors cursor-pointer group active:scale-[0.99]"
              >
                <img 
                  alt={feat.name} 
                  className="w-16 h-14 rounded-xl object-cover shrink-0 shadow-sm" 
                  src={
                    feat.images?.[0] ||
                    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=300&auto=format&fit=crop'
                  } 
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-[#14213D] group-hover:text-[#C89B3C] transition-colors truncate">
                      {feat.name}
                    </h4>
                    <Badge variant="outline" className="text-[9px] font-bold text-[#C89B3C] border-[#C89B3C]/30 py-0 h-4 shrink-0">
                      Dining Reservation
                    </Badge>
                  </div>
                  <p className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">
                    {feat.description}
                  </p>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-400 font-medium">
                    <span>{feat.duration || 'Special Event'}</span>
                    <span>&bull;</span>
                    <span className="font-bold text-[#C89B3C]">
                      {feat.price > 0 ? `₹${feat.price.toLocaleString()}` : 'Complimentary'}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#C89B3C] border border-[#C89B3C] bg-white group-hover:bg-[#C89B3C] group-hover:text-white px-3 py-1.5 rounded-xl shrink-0 transition-colors">
                  Book Table
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Travel Desk & Transport */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-2">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#14213D] flex items-center gap-1.5">
            <Car className="h-4 w-4 text-primary" />
            Travel Desk &amp; Transport
          </h3>
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            24/7 Concierge
          </span>
        </div>

        <div
          onClick={() => setIsTransportModalOpen(true)}
          className="flex items-center gap-4 p-3.5 rounded-2xl bg-white border border-[#E5E1D8]/70 hover:border-primary/40 hover:bg-gray-50/80 transition-all cursor-pointer group active:scale-[0.99] shadow-soft"
        >
          <img 
            alt="Travel Desk" 
            className="w-16 h-14 rounded-xl object-cover shrink-0 shadow-sm group-hover:scale-105 transition-transform" 
            src="https://images.unsplash.com/photo-1599946347371-68eb71b16afc?q=80&w=300&auto=format&fit=crop" 
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-[#14213D] group-hover:text-primary transition-colors">
                Travel Desk &amp; Airport Transfers
              </h4>
              <Badge variant="outline" className="text-[9px] font-bold text-primary border-primary/30 py-0 h-4 shrink-0 uppercase">
                Transport
              </Badge>
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5 font-medium">
              Chauffeured luxury cars, airport shuttles &amp; island excursions
            </p>
          </div>
          <ChevronRight className="w-4 h-4 mr-1 text-gray-400 group-hover:text-primary transition-colors shrink-0" strokeWidth={2} />
        </div>
      </div>

      {/* Interactive Modals */}
      <InRoomDiningModal
        isOpen={isDiningModalOpen}
        onClose={() => setIsDiningModalOpen(false)}
        roomCode={roomParam || undefined}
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
        onClose={() => {
          setIsExperiencesModalOpen(false);
          setSelectedExperience(null);
          setSelectedCategoryFilter(undefined);
        }}
        roomCode={roomParam || undefined}
        initialFeature={selectedExperience}
        categoryFilter={selectedCategoryFilter}
        onBookingSuccess={() => {
          setIsExperiencesModalOpen(false);
          setSelectedExperience(null);
          setSelectedCategoryFilter(undefined);
          setQuickNotice('Reservation confirmed! Added to your schedule & room folio.');
          setTimeout(() => setQuickNotice(null), 4000);
          loadData();
        }}
      />

      {/* Floating Copilot Button */}
      <div className="fixed bottom-[90px] sm:bottom-24 right-4 sm:right-6 z-40 flex flex-col items-end gap-2.5 pointer-events-none">
        {/* Circular Action Button */}
        <Link 
          href={roomParam ? `/guest/chat?room=${encodeURIComponent(roomParam)}` : '/guest/chat'}
          className="relative w-14 h-14 sm:w-16 sm:h-16 bg-[#C89B3C] rounded-full flex items-center justify-center shadow-2xl shadow-[#C89B3C]/30 text-white hover:bg-[#B8860B] hover:-translate-y-1 transition-all active:scale-95 pointer-events-auto border-2 border-[#FDFBF7]"
        >
          <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7" />
        </Link>
      </div>
    </div>
  );
}
