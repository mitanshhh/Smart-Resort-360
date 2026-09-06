'use client';

import { Key, Wifi, Calendar, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils/utils';

interface StayHeaderProps {
  roomNumber: string;
  roomType: string;
  guestName: string;
  checkOutDate?: string | null;
  wifiSsid?: string;
  wifiPassword?: string;
}

export function StayHeader({
  roomNumber,
  roomType,
  guestName,
  checkOutDate,
  wifiSsid,
  wifiPassword,
}: StayHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl p-4 sm:p-5 shadow-md transition-all">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          alt="Luxury Resort Background" 
          className="w-full h-full object-cover object-center" 
          src="https://images.unsplash.com/photo-1540541338287-41700207dee6?q=80&w=2070&auto=format&fit=crop" 
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-black/60 to-[#111111]/95"></div>
      </div>

      <div className="relative z-10">
        {/* Top Badges */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/50 border border-white/15 text-white/90 text-[9px] uppercase font-bold tracking-wider backdrop-blur-md">
            <Key className="h-3 w-3 text-primary" />
            Room {roomNumber} &bull; {roomType}
          </div>
          <Badge variant="outline" className="text-primary border-primary/30 font-semibold text-[9px] tracking-wider uppercase bg-primary/10 backdrop-blur-sm py-0 h-5 px-2">
            Active Stay
          </Badge>
        </div>

        {/* Welcome Title */}
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-white leading-snug font-display">
          Welcome, {guestName}
        </h1>
        <p className="text-[11px] text-white/75 mt-0.5 mb-3 flex items-center gap-1 font-sans">
          <Sparkles className="h-3 w-3 text-primary" />
          Grand Paradise
        </p>

        {/* Stay Details Grid */}
        <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/10 text-xs">
          <div className="flex items-center gap-2 text-white">
            <div className="w-6 h-6 rounded-full bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
              <Calendar className="h-3 w-3 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-wider text-primary font-semibold leading-none">Check-out</p>
              <p className="font-semibold text-white/95 text-[11px] mt-0.5 truncate">
                {checkOutDate ? formatDate(checkOutDate) : 'In 4 days'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-white">
            <div className="w-6 h-6 rounded-full bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
              <Wifi className="h-3 w-3 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-wider text-primary font-semibold leading-none">Guest WiFi</p>
              <p className="font-semibold text-white/95 text-[11px] mt-0.5 truncate">
                {wifiSsid || 'Paradise_Guest'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
