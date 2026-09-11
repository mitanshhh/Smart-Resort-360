'use client';

import React, { useState, useEffect } from 'react';
import { KanbanBoard } from '@/components/staff/KanbanBoard';
import { ChefMenuManager } from '@/components/staff/ChefMenuManager';
import { AdminBookingsView } from '@/app/admin/bookings/AdminBookingsView';
import { Utensils, LayoutDashboard, CalendarDays, Sparkles } from 'lucide-react';

export default function StaffPage() {
  const [activeTab, setActiveTab] = useState<'dispatch' | 'menu' | 'bookings'>('dispatch');
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    fetch('/api/auth/session?type=staff')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.user) {
          const u = data.data.user;
          setCurrentUser(u);
          const role = (u.role || '').toUpperCase();
          const email = (u.email || '').toLowerCase();
          if (role === 'FRONT_DESK' || role === 'RECEPTION' || email.includes('frontdesk')) {
            setActiveTab('bookings');
          }
        }
      })
      .catch(() => {});
  }, []);

  const role = (currentUser?.role || '').toUpperCase();
  const email = (currentUser?.email || '').toLowerCase();
  const dept = (currentUser?.department || '').toLowerCase();

  const isChefOrRestaurant = role === 'RESTAURANT' || 
    email.includes('chef') || 
    email.includes('restaurant') ||
    dept.includes('culinary') ||
    role === 'ADMIN' || role === 'SUPER_ADMIN';

  const isFrontDeskOrAdmin = role === 'FRONT_DESK' ||
    role === 'RECEPTION' ||
    email.includes('frontdesk') ||
    role === 'ADMIN' || role === 'SUPER_ADMIN';

  let userDept = 'ROOM_SERVICE';
  if (role === 'FRONT_DESK' || role === 'RECEPTION' || email.includes('frontdesk')) {
    userDept = 'RECEPTION';
  } else if (role === 'HOUSEKEEPING' || email.includes('housekeeping')) {
    userDept = 'HOUSEKEEPING';
  } else if (role === 'MAINTENANCE' || email.includes('maintenance')) {
    userDept = 'MAINTENANCE';
  } else if (dept.includes('travel') || email.includes('transport')) {
    userDept = 'TRANSPORT';
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E1D8] pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14213D] font-display tracking-tight flex items-center gap-3">
            <span>
              {activeTab === 'dispatch' 
                ? 'Dispatch & Work Orders' 
                : activeTab === 'menu' 
                ? 'Chef Culinary Studio & Proposals' 
                : 'Stay Bookings & Guest Check-Ins'}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#737E93] mt-1 font-medium">
            {activeTab === 'dispatch'
              ? 'Review, accept, and complete incoming guest service requests and in-room dining orders.'
              : activeTab === 'menu'
              ? 'Add dishes, portion weights, allergens, and submit menu changes to the Resort Admin.'
              : 'Manage guest check-ins, active stays, room assignments, and generate QR passes.'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-full border border-[#E5E1D8] shadow-sm self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('dispatch')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'dispatch'
                ? 'bg-[#14213D] text-[#C89B3C] shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Work Orders
          </button>

          {isFrontDeskOrAdmin && (
            <button
              onClick={() => setActiveTab('bookings')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'bookings'
                  ? 'bg-[#14213D] text-[#C89B3C] shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              Check-Ins &amp; Bookings
            </button>
          )}

          {isChefOrRestaurant && (
            <button
              onClick={() => setActiveTab('menu')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'menu'
                  ? 'bg-[#14213D] text-[#C89B3C] shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Utensils className="h-4 w-4" />
              Menu Proposals
            </button>
          )}
        </div>
      </div>

      {activeTab === 'dispatch' && <KanbanBoard userDepartment={userDept} />}
      {activeTab === 'menu' && <ChefMenuManager />}
      {activeTab === 'bookings' && <AdminBookingsView hideHeader={true} />}
    </div>
  );
}
