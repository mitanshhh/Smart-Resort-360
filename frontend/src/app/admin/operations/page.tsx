'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { 
  DoorOpen, 
  CalendarDays, 
  Users, 
  Building2 
} from 'lucide-react';

import AdminBookingsPage from '@/app/admin/bookings/page';
import AdminRoomsPage from '@/app/admin/rooms/page';
import AdminGuestsPage from '@/app/admin/guests/page';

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-display flex items-center gap-2.5">
            {activeTab === 'rooms' ? (
              <>
                <DoorOpen className="h-7 w-7 text-emerald-400" />
                Room Inventory &amp; Housekeeping
              </>
            ) : activeTab === 'guests' ? (
              <>
                <Users className="h-7 w-7 text-emerald-400" />
                Guest CRM &amp; Loyalty Profiles
              </>
            ) : (
              <>
                <CalendarDays className="h-7 w-7 text-emerald-400" />
                Bookings &amp; Stay Operations
              </>
            )}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {activeTab === 'rooms'
              ? 'Real-time room occupancy, cleaning states, and cryptographically masked QR access placards.'
              : activeTab === 'guests'
              ? 'Directory of registered guests, masked in-room QR passes, and real-time mobile OTP activation.'
              : 'Manage reservations, room allocations, guest check-in/out, and in-room QR passes.'}
          </p>
        </div>

        {/* Pill Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 self-start sm:self-auto overflow-x-auto">
          {[
            { id: 'bookings', label: 'Bookings & Active Stays', icon: CalendarDays },
            { id: 'rooms', label: 'Rooms & QR Codes', icon: DoorOpen },
            { id: 'guests', label: 'Guest CRM Directory', icon: Users },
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

      {/* Tab Contents */}
      {activeTab === 'bookings' && (
        <div className="animate-in fade-in duration-300">
          <AdminBookingsPage hideHeader={true} />
        </div>
      )}

      {activeTab === 'rooms' && (
        <div className="animate-in fade-in duration-300">
          <AdminRoomsPage hideHeader={true} />
        </div>
      )}

      {activeTab === 'guests' && (
        <div className="animate-in fade-in duration-300">
          <AdminGuestsPage hideHeader={true} />
        </div>
      )}
    </div>
  );
}
