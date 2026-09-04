'use client';

import * as React from 'react';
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
  Key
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
    const pwd = stayInfo?.resort?.wifiPassword || 'WelcomeGuest2024';
    navigator.clipboard.writeText(pwd);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-display">
          Room &amp; Resort Guide
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Everything you need to know during your stay.
        </p>
      </div>

      {/* Room Overview Card */}
      <Card className="border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-6 bg-gradient-to-br from-slate-900 to-slate-850 text-white flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold mb-2">
              <Key className="h-3 w-3" />
              Room {stayInfo?.room?.number || '302'}
            </div>
            <h2 className="text-xl font-bold font-display">
              {stayInfo?.room?.type || 'Penthouse Suite'}
            </h2>
            <p className="text-xs text-slate-400">
              Floor {stayInfo?.room?.floor || '3'} &bull; Capacity {stayInfo?.room?.capacity || '4'} Guests
            </p>
          </div>
          <Badge variant="success" className="bg-emerald-500 text-white border-0 font-medium">
            OCCUPIED
          </Badge>
        </div>

        <CardContent className="p-6 space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Included In-Room Amenities
            </h3>
            <div className="flex flex-wrap gap-2">
              {(stayInfo?.room?.amenities || [
                'high_speed_wifi', 'smart_tv', 'air_conditioning', 
                'private_balcony', 'digital_safe', 'infinity_plunge_pool', 'minibar'
              ]).map((a, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium capitalize"
                >
                  {typeof a === 'string' ? a.replace(/_/g, ' ') : String(a)}
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* WiFi Card */}
      <Card className="border-slate-200/80 dark:border-slate-800 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <Wifi className="h-4 w-4 text-emerald-500" />
            High-Speed Resort WiFi
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-semibold">Network SSID</p>
              <p className="font-bold text-slate-900 dark:text-white">
                {stayInfo?.resort?.wifiSsid || 'CelestialResort_5G'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-semibold">Password</p>
              <p className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {stayInfo?.resort?.wifiPassword || 'WelcomeGuest2024'}
              </p>
            </div>
            <button
              onClick={copyWifi}
              className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Key Policies & Contacts */}
      <Card className="border-slate-200/80 dark:border-slate-800 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <Info className="h-4 w-4 text-teal-500" />
            Resort Policies &amp; Contacts
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-start gap-2.5">
            <Clock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Check-in &amp; Check-out</p>
              <p className="text-[11px] text-slate-500">
                Check-in: {stayInfo?.resort?.checkInTime || '2:00 PM'} &bull; Check-out: {stayInfo?.resort?.checkOutTime || '11:00 AM'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Phone className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Front Desk &amp; Concierge</p>
              <p className="text-[11px] text-slate-500">
                Dial 0 from in-room phone or call {stayInfo?.resort?.phone || '+91 832 287 9000'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Emergency Assistance</p>
              <p className="text-[11px] text-slate-500">
                Dial 911 or alert security immediately via Front Desk.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
