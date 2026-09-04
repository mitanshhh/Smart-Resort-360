'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2, Receipt, ShieldAlert, Sparkles, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import GuestBill from '@/components/guest/GuestBill';
import type { GuestBillData } from '@/types';

function GuestBillContent() {
  const searchParams = useSearchParams();
  const stayId = searchParams.get('stayId');
  const roomCode = searchParams.get('roomCode');

  const [bill, setBill] = React.useState<GuestBillData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchBill = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (stayId) params.set('stayId', stayId);
      if (roomCode) params.set('roomCode', roomCode);

      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`/api/guest/bill${qs}`);
      const data = await res.json();

      if (res.ok && data.success && data.data?.bill) {
        setBill(data.data.bill);
      } else {
        const errorMsg = data.detail || data.error?.message || (
          res.status === 401 ? 'Authentication required. Please verify your room reservation.' :
          res.status === 403 ? 'Access Denied: You are not authorized to view the folio for this room or stay.' :
          'Could not retrieve resort bill folio.'
        );
        setError(errorMsg);
      }
    } catch (e: any) {
      console.error(e);
      setError('An error occurred while retrieving your resort bill.');
    } finally {
      setLoading(false);
    }
  }, [stayId, roomCode]);

  React.useEffect(() => {
    fetchBill();
  }, [fetchBill]);

  const handleTipChange = async (newTip: number) => {
    const res = await fetch('/api/guest/bill/tip', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stayId: bill?.stayId || stayId,
        roomCode: roomCode,
        tip: newTip,
        tipAmount: newTip
      }),
    });
    if (res.ok) {
      fetchBill();
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white p-4 sm:p-8 flex flex-col items-center">
      <div className="w-full max-w-xl space-y-6">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link href="/guest">
            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white -ml-2 rounded-xl text-xs gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              Back to Room
            </Button>
          </Link>

          <Link href="/guest/stay-ended">
            <Button variant="outline" size="sm" className="text-amber-400 border-amber-500/30 hover:bg-amber-500/10 rounded-xl text-xs gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Leave Feedback
            </Button>
          </Link>
        </div>

        {/* Content State */}
        {loading ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
            <p className="text-sm font-medium text-slate-400">
              Retrieving itemized folio &amp; resort charges...
            </p>
          </div>
        ) : error || !bill ? (
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-3">
            <ShieldAlert className="h-8 w-8 text-amber-400 mx-auto" />
            <h2 className="text-base font-bold text-white">
              {error?.toLowerCase().includes('denied') || error?.toLowerCase().includes('authentication')
                ? 'Access Restricted'
                : 'Bill Not Ready'}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              {error || 'Your final bill is generated once departure inspection is recorded upon checkout.'}
            </p>
            <div className="pt-3 flex flex-col gap-2">
              {error?.toLowerCase().includes('denied') || error?.toLowerCase().includes('authentication') ? (
                <>
                  <Link href="/guest">
                    <Button variant="default" size="sm" className="w-full rounded-xl text-xs">
                      Return to My Room
                    </Button>
                  </Link>
                </>
              ) : (
                <Button onClick={() => fetchBill()} variant="outline" size="sm" className="rounded-xl text-xs">
                  Retry Fetching Bill
                </Button>
              )}
            </div>
          </div>
        ) : (
          <GuestBill 
            bill={bill} 
            onTipChange={handleTipChange}
            allowTipEditing={true}
          />
        )}
      </div>
    </main>
  );
}

export default function GuestBillPage() {
  return (
    <React.Suspense fallback={
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
      </div>
    }>
      <GuestBillContent />
    </React.Suspense>
  );
}
