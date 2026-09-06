'use client';

import React, { useState, useEffect } from 'react';
import { KanbanBoard } from '@/components/staff/KanbanBoard';
import { ChefMenuManager } from '@/components/staff/ChefMenuManager';
import { Utensils, LayoutDashboard, Sparkles } from 'lucide-react';

export default function StaffPage() {
  const [activeTab, setActiveTab] = useState<'dispatch' | 'menu'>('dispatch');
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    fetch('/api/auth/session?type=staff')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.user) {
          const u = data.data.user;
          setCurrentUser(u);
          // If staff is restaurant / chef, default tab can still be dispatch or easily toggled
        }
      })
      .catch(() => {});
  }, []);

  const isChefOrRestaurant = currentUser?.role === 'RESTAURANT' || 
    currentUser?.email?.includes('chef') || 
    currentUser?.email?.includes('restaurant') ||
    currentUser?.department?.toLowerCase().includes('culinary') ||
    currentUser?.role === 'ADMIN';

  return (
    <div className="space-y-6 font-sans">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E1D8] pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14213D] font-display tracking-tight flex items-center gap-3">
            <span>
              {activeTab === 'dispatch' ? 'Dispatch & Work Orders' : 'Chef Culinary Studio & Proposals'}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#737E93] mt-1 font-medium">
            {activeTab === 'dispatch'
              ? 'Review, accept, and complete incoming guest service requests and in-room dining orders.'
              : 'Add dishes, portion weights, allergens, and submit menu changes to the Resort Admin.'}
          </p>
        </div>

        {/* Tab Switcher */}
        {isChefOrRestaurant && (
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-full border border-[#E5E1D8] shadow-sm self-start sm:self-auto">
            <button
              onClick={() => setActiveTab('dispatch')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'dispatch'
                  ? 'bg-[#14213D] text-[#C89B3C] shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Kitchen &amp; Order Dispatch
            </button>
            <button
              onClick={() => setActiveTab('menu')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'menu'
                  ? 'bg-[#14213D] text-[#C89B3C] shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Utensils className="h-4 w-4" />
              Menu Editor &amp; Proposals
            </button>
          </div>
        )}
      </div>

      {activeTab === 'dispatch' ? (
        <KanbanBoard userDepartment="ROOM_SERVICE" />
      ) : (
        <ChefMenuManager />
      )}
    </div>
  );
}
