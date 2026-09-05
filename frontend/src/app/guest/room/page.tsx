'use client';

import * as React from 'react';
import Link from 'next/link';

import { 
  Wifi, 
  Copy, 
  Check, 
  Thermometer, 
  ShieldAlert, 
  Info, 
  Clock, 
  Phone, 
  Sparkles,
  Key,
  Tv,
  Coffee,
  Bath,
  Wind,
  Bed,
  Waves,
  Monitor,
  Zap,
  Archive,
  Lock,
  Receipt
} from 'lucide-react';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { GuestStayInfo } from '@/types';
import { useRoomParam } from '@/lib/utils/room';

export default function GuestRoomPage() {
  const roomParam = useRoomParam();

  const [stayInfo, setStayInfo] = React.useState<GuestStayInfo | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    const q = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';
    fetch(`/api/guest/stay${q}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setStayInfo(data.data);
        }
      })
      .catch(() => {});
  }, [roomParam]);

  const copyWifi = () => {
    if (stayInfo?.resort.wifiPassword) {
      navigator.clipboard.writeText(stayInfo.resort.wifiPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getAmenityIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('wifi')) return <Wifi className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
    if (n.includes('tv') || n.includes('monitor')) return <Monitor className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
    if (n.includes('ac') || n.includes('air') || n.includes('climate')) return <Zap className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
    if (n.includes('minibar') || n.includes('bar')) return <Archive className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
    if (n.includes('safe') || n.includes('lock')) return <Lock className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
    if (n.includes('nespresso') || n.includes('coffee')) return <Coffee className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
    if (n.includes('tub') || n.includes('bath')) return <Bath className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
    if (n.includes('bed')) return <Bed className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
    if (n.includes('ocean') || n.includes('sea') || n.includes('pool')) return <Waves className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
    return <Sparkles className="h-6 w-6 text-[#2A2E33]" strokeWidth={1.5} />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 font-display">
            Room &amp; Resort Guide
          </h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Everything you need to know during your stay.
          </p>
        </div>

        <Link href={roomParam ? `/guest/bill?room=${encodeURIComponent(roomParam)}` : '/guest/bill'}>
          <button className="flex items-center gap-2.5 px-4 py-2.5 bg-white border border-[#E5E1D8] text-[#14213D] rounded-2xl shadow-sm hover:shadow-md hover:border-[#C89B3C]/50 transition-all text-[12px] font-bold">
            <Receipt className="h-4 w-4 text-[#C89B3C]" />
            View Room Folio &amp; Invoice
          </button>
        </Link>
      </div>


      {/* Room Overview Card */}
      <div className="bg-white rounded-3xl shadow-soft overflow-hidden">
        <div 
          className="relative p-6 flex flex-col justify-end min-h-[160px]"
          style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&q=80&w=800')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Dark Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/40 to-transparent"></div>
          
          <div className="relative z-10 flex items-end justify-between w-full">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/90 text-[#111111] text-[10px] font-bold uppercase tracking-wider mb-2 shadow-sm">
                <Key className="h-3 w-3" strokeWidth={2.5} />
                Room {stayInfo?.room.number || '101'}
              </div>
              <h2 className="text-2xl font-bold font-display text-white tracking-wide">
                {stayInfo?.room.type || 'Deluxe Room'}
              </h2>
              <p className="text-xs text-white/80 mt-1 font-medium tracking-wide">
                Floor {stayInfo?.room.floor || '1'} &bull; Capacity {stayInfo?.room.capacity || '2'} Guests
              </p>
            </div>
            <span className="px-2.5 py-1 bg-white/20 backdrop-blur-md border border-white/20 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg">
              OCCUPIED
            </span>
          </div>
        </div>

        <div className="p-6 pb-8">
          <h3 className="text-base font-semibold text-[#1A1D20] mb-4">
            In-Room Amenities
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {(stayInfo?.room?.amenities?.length ? stayInfo.room.amenities : ['WIFI', 'TV', 'AC', 'MINIBAR', 'SAFE']).map((a, i) => (
              <div
                key={i}
                className="flex flex-col items-center justify-center aspect-[1/1.05] rounded-2xl bg-[#FBFBF9] border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
              >
                <div className="mb-2">
                  {getAmenityIcon(a)}
                </div>
                <span className="text-[11px] font-medium text-[#1A1D20] capitalize tracking-wide text-center">
                  {a.replace(/_/g, ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* WiFi Card */}
      <div className="bg-white rounded-3xl shadow-soft p-5">
        <h3 className="text-[15px] font-semibold flex items-center gap-2 text-gray-900 mb-4">
          <Wifi className="h-5 w-5 text-primary" strokeWidth={2} />
          High-Speed Resort WiFi
        </h3>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F2EFE9] text-xs">
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Network SSID</p>
              <p className="font-bold text-gray-900 mt-0.5">
                {stayInfo?.resort.wifiSsid || 'Paradise_Guest'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F2EFE9] text-xs">
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Password</p>
              <p className="font-mono font-bold text-primary mt-0.5">
                {stayInfo?.resort.wifiPassword || 'paradise2024'}
              </p>
            </div>
            <button
              onClick={copyWifi}
              className="w-8 h-8 flex items-center justify-center rounded-xl bg-white shadow-sm text-gray-500 hover:text-primary transition-colors"
            >
              {copied ? <Check className="h-4 w-4 text-green-500" strokeWidth={2.5} /> : <Copy className="h-4 w-4" strokeWidth={2} />}
            </button>
          </div>
        </div>
      </div>

      {/* Key Policies & Contacts */}
      <div className="bg-white rounded-3xl shadow-soft p-5">
        <h3 className="text-[15px] font-semibold flex items-center gap-2 text-gray-900 mb-4">
          <Info className="h-5 w-5 text-primary" strokeWidth={2} />
          Resort Policies &amp; Contacts
        </h3>
        
        <div className="space-y-4 text-xs text-gray-600 font-medium">
          <div className="flex items-start gap-3 p-3 rounded-2xl hover:bg-gray-50 transition-colors">
            <Clock className="h-5 w-5 text-gray-400 shrink-0" strokeWidth={1.5} />
            <div>
              <p className="font-bold text-gray-900 text-sm">Check-in &amp; Check-out</p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Check-in: {stayInfo?.resort.checkInTime || '3:00 PM'} &bull; Check-out: {stayInfo?.resort.checkOutTime || '11:00 AM'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-2xl hover:bg-gray-50 transition-colors">
            <Phone className="h-5 w-5 text-gray-400 shrink-0" strokeWidth={1.5} />
            <div>
              <p className="font-bold text-gray-900 text-sm">Front Desk &amp; Concierge</p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Dial 0 from in-room phone or call {stayInfo?.resort.phone || '+1-800-PARADISE'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-2xl hover:bg-red-50 transition-colors">
            <ShieldAlert className="h-5 w-5 text-red-400 shrink-0" strokeWidth={1.5} />
            <div>
              <p className="font-bold text-gray-900 text-sm">Emergency Assistance</p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Dial 911 or alert security immediately via Front Desk.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
