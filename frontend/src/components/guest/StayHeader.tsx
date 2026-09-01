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
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-850 to-emerald-950 text-white p-6 sm:p-8 shadow-xl border border-slate-800">
      {/* Background decoration */}
      <div className="absolute -right-12 -top-12 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-12 -bottom-12 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold backdrop-blur-md">
            <Key className="h-3.5 w-3.5" />
            Room {roomNumber} &bull; {roomType}
          </div>
          <Badge variant="success" className="bg-emerald-500 text-white border-0 font-medium text-[11px]">
            ACTIVE STAY
          </Badge>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2 font-display">
          Welcome, {guestName}
        </h1>
        <p className="text-sm text-slate-300 mb-6 flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          Grand Paradise Resort & Spa
        </p>

        <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-700/60 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-slate-300">
            <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Check-out</p>
              <p className="font-semibold text-white">
                {checkOutDate ? formatDate(checkOutDate) : 'In 4 days'} (11:00 AM)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-300">
            <Wifi className="h-4 w-4 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Guest WiFi</p>
              <p className="font-semibold text-white truncate">
                {wifiSsid || 'Paradise_Guest'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
