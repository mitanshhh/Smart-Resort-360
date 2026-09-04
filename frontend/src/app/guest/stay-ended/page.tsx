'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ShieldCheck, Receipt, Home, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SurveyForm from '@/components/guest/SurveyForm';

function StayEndedContent() {
  const searchParams = useSearchParams();
  const stayId = searchParams.get('stayId') || undefined;
  const roomCode = searchParams.get('roomCode') || searchParams.get('room') || undefined;

  const [activeRoom, setActiveRoom] = React.useState<string | undefined>(() => {
    if (roomCode) return roomCode;
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('active_room') || undefined;
    }
    return undefined;
  });

  React.useEffect(() => {
    if (roomCode) {
      setActiveRoom(roomCode);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('active_room', roomCode);
      }
    } else if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('active_room');
      if (stored) setActiveRoom(stored);
    }
  }, [roomCode]);

  const billUrl = stayId ? `/guest/bill?stayId=${stayId}` : (activeRoom ? `/guest/bill?roomCode=${activeRoom}` : '/guest/bill');

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white p-4 sm:p-8 flex items-center justify-center">
      <div className="w-full max-w-xl space-y-6 py-6">
        {/* Top bar quick links */}
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <ShieldCheck className="h-4 w-4" />
            Check-out Completed &amp; Session Secured
          </span>

          <Link href={billUrl}>
            <Button variant="outline" size="sm" className="rounded-xl text-xs gap-1.5 border-slate-800 text-amber-300 hover:text-amber-200">
              <Receipt className="h-3.5 w-3.5" />
              Direct Folio / Bill
            </Button>
          </Link>
        </div>

        {/* Survey Form */}
        <SurveyForm stayId={stayId} roomCode={activeRoom} />
      </div>
    </main>
  );
}

export default function StayEndedPage() {
  return (
    <React.Suspense fallback={
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-xs text-slate-400">
        Loading departure session...
      </div>
    }>
      <StayEndedContent />
    </React.Suspense>
  );
}
