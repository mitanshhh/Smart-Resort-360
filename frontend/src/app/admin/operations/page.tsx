'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { 
  DoorOpen, 
  CalendarDays, 
  Users, 
  Building2,
  Sparkles,
  Clock,
  Utensils
} from 'lucide-react';

import { AdminBookingsView } from '@/app/admin/bookings/AdminBookingsView';
import { AdminRoomsView } from '@/app/admin/rooms/AdminRoomsView';
import { AdminGuestsView } from '@/app/admin/guests/AdminGuestsView';
import { AdminFeaturesView } from '@/components/admin/AdminFeaturesView';
import { AdminFeatureBookingsView } from '@/components/admin/AdminFeatureBookingsView';
import { AdminMenuApprovalsView } from '@/components/admin/AdminMenuApprovalsView';

export default function GuestAndRoomOperationsHub() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState('bookings');

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab) setActiveTab(tab);
    }
  }, []);

  const setTab = (tabName: string) => {
    setActiveTab(tabName);
    router.push(`/admin/operations?tab=${tabName}`);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Unified Top Navigation Bar */}
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-6 border-b border-[#E5E1D8] pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14213D] tracking-tight font-display flex items-center gap-3">
            {activeTab === 'menu-approvals' ? (
              <div className="w-12 h-12 rounded-2xl bg-[#FDF7E8] flex items-center justify-center shrink-0 border border-[#F2EFE9]">
                <Utensils className="h-6 w-6 text-[#C89B3C]" strokeWidth={2} />
              </div>
            ) : activeTab === 'features' ? (
              <div className="w-12 h-12 rounded-2xl bg-[#FDF7E8] flex items-center justify-center shrink-0 border border-[#F2EFE9]">
                <Sparkles className="h-6 w-6 text-[#C89B3C]" strokeWidth={2} />
              </div>
            ) : activeTab === 'feature-bookings' ? (
              <div className="w-12 h-12 rounded-2xl bg-[#FDF7E8] flex items-center justify-center shrink-0 border border-[#F2EFE9]">
                <Clock className="h-6 w-6 text-[#C89B3C]" strokeWidth={2} />
              </div>
            ) : activeTab === 'rooms' ? (
              <div className="w-12 h-12 rounded-2xl bg-[#FDF7E8] flex items-center justify-center shrink-0 border border-[#F2EFE9]">
                <DoorOpen className="h-6 w-6 text-[#C89B3C]" strokeWidth={2} />
              </div>
            ) : activeTab === 'guests' ? (
              <div className="w-12 h-12 rounded-2xl bg-[#FDF7E8] flex items-center justify-center shrink-0 border border-[#F2EFE9]">
                <Users className="h-6 w-6 text-[#C89B3C]" strokeWidth={2} />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-[#FDF7E8] flex items-center justify-center shrink-0 border border-[#F2EFE9]">
                <CalendarDays className="h-6 w-6 text-[#C89B3C]" strokeWidth={2} />
              </div>
            )}
            <span>
              {activeTab === 'menu-approvals'
                ? 'Chef Menu Proposals & Approvals'
                : activeTab === 'features'
                ? 'Resort Features & Experiences'
                : activeTab === 'feature-bookings'
                ? 'Activity Bookings & Time Slots'
                : activeTab === 'rooms' 
                ? 'Room Inventory & Housekeeping' 
                : activeTab === 'guests' 
                ? 'Guest CRM & Loyalty Profiles' 
                : 'Bookings & Stay Operations'}
            </span>
          </h1>
          <p className="text-[13px] text-[#647084] mt-2 max-w-2xl">
            {activeTab === 'menu-approvals'
              ? 'Review, approve, or reject culinary recipe additions, portions, weights, and allergen disclosures proposed by the Executive Chef.'
              : activeTab === 'features'
              ? 'Add, configure, price, and toggle resort amenities, watersports, spa treatments, and experiential offerings.'
              : activeTab === 'feature-bookings'
              ? 'Real-time schedule of reserved guest experiences, daily time slots, party sizes, and room folios.'
              : activeTab === 'rooms'
              ? 'Real-time room occupancy, cleaning states, and cryptographically masked QR access placards.'
              : activeTab === 'guests'
              ? 'Directory of registered guests, masked in-room QR passes, and real-time mobile OTP activation.'
              : 'Manage reservations, room allocations, guest check-in/out, and in-room QR passes.'}
          </p>
        </div>

        {/* Pill Tabs */}
        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-full border border-[#E5E1D8] shadow-sm self-start xl:self-auto overflow-x-auto shrink-0">
          {[
            { id: 'bookings', label: 'Stay Bookings', icon: CalendarDays },
            { id: 'menu-approvals', label: 'Chef Proposals', icon: Utensils },
            { id: 'features', label: 'Resort Features', icon: Sparkles },
            { id: 'feature-bookings', label: 'Activity Time Slots', icon: Clock },
            { id: 'rooms', label: 'Rooms & QR', icon: DoorOpen },
            { id: 'guests', label: 'Guest CRM', icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-[#B8860B] text-white shadow-sm'
                    : 'text-[#647084] hover:text-[#14213D] hover:bg-gray-50'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={isSelected ? 2.5 : 2} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === 'bookings' && (
        <div className="animate-in fade-in duration-300">
          <AdminBookingsView hideHeader={true} />
        </div>
      )}

      {activeTab === 'menu-approvals' && (
        <div className="animate-in fade-in duration-300">
          <AdminMenuApprovalsView />
        </div>
      )}

      {activeTab === 'features' && (
        <div className="animate-in fade-in duration-300">
          <AdminFeaturesView />
        </div>
      )}

      {activeTab === 'feature-bookings' && (
        <div className="animate-in fade-in duration-300">
          <AdminFeatureBookingsView />
        </div>
      )}

      {activeTab === 'rooms' && (
        <div className="animate-in fade-in duration-300">
          <AdminRoomsView hideHeader={true} />
        </div>
      )}

      {activeTab === 'guests' && (
        <div className="animate-in fade-in duration-300">
          <AdminGuestsView hideHeader={true} />
        </div>
      )}
    </div>
  );
}

