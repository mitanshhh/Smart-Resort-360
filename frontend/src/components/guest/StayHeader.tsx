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
    <div className="relative overflow-hidden rounded-[24px] p-6 sm:p-8 shadow-dark transition-all">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          alt="Luxury Resort Background" 
          className="w-full h-full object-cover object-center" 
          src="https://images.unsplash.com/photo-1540541338287-41700207dee6?q=80&w=2070&auto=format&fit=crop" 
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/50 to-[#111111]/95"></div>
      </div>

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 border border-white/10 text-white/90 text-[10px] uppercase font-bold tracking-widest backdrop-blur-md">
            <Key className="h-3.5 w-3.5 text-primary" />
            Room {roomNumber} &bull; {roomType}
          </div>
          <Badge variant="outline" className="text-primary border-primary/30 font-medium text-[10px] tracking-widest uppercase bg-primary/10 backdrop-blur-sm">
            Active Stay
          </Badge>
        </div>

        <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-white mb-2 font-display">
          Welcome, {guestName}
        </h1>
        <p className="text-sm text-white/70 mb-6 flex items-center gap-1.5 font-sans">
          <Sparkles className="h-4 w-4 text-primary" />
          Grand Paradise
        </p>

        <div className="grid grid-cols-2 gap-3 pt-5 border-t border-white/10 text-xs sm:text-sm">
          <div className="flex items-center gap-3 text-white">
            <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
              <Calendar className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-primary font-semibold">Check-out</p>
              <p className="font-semibold text-white/90">
                {checkOutDate ? formatDate(checkOutDate) : 'In 4 days'} (11:00 AM)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-white">
            <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
              <Wifi className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-primary font-semibold">Guest WiFi</p>
              <p className="font-semibold text-white/90 truncate">
                {wifiSsid || 'Paradise_Guest'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
