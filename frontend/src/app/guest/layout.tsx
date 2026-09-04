'use client';

import * as React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { GuestBottomNav } from '@/components/guest/GuestBottomNav';
import { GuestNotificationToast } from '@/components/guest/GuestNotificationToast';
import { LogOut, Bell, Shield, Sparkles, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils/utils';
import { useRoomParam } from '@/lib/utils/room';

export default function GuestLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const roomParam = useRoomParam();

  const [loading, setLoading] = React.useState(true);
  const [sessionData, setSessionData] = React.useState<any>(null);

  const isFullPageGuestRoute = pathname === '/guest/stay-ended' || pathname === '/guest/bill';

  React.useEffect(() => {
    if (isFullPageGuestRoute) {
      setLoading(false);
      return;
    }

    let isSubscribed = true;
    const safetyTimeout = setTimeout(() => {
      if (isSubscribed && loading) {
        setLoading(false);
      }
    }, 1500);

    const q = roomParam ? `&roomCode=${encodeURIComponent(roomParam)}` : '';
    fetch(`/api/auth/session?type=guest${q}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isSubscribed) return;
        clearTimeout(safetyTimeout);
        if (!data.success) {
          if (data.error?.code === 'ROOM_MISMATCH' && data.error?.actualRoom) {
            sessionStorage.setItem('active_room', data.error.actualRoom);
            router.replace(`${pathname}?room=${encodeURIComponent(data.error.actualRoom)}`);
            return;
          }
          router.replace('/');
        } else if (!data.data?.stay) {
          router.replace('/');
        } else {
          if (data.data.stay.status === 'COMPLETED' || data.data.stay.status === 'CHECKED_OUT') {
            router.replace(`/guest/stay-ended?stayId=${data.data.stay.id}`);
            return;
          }
          setSessionData(data.data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!isSubscribed) return;
        clearTimeout(safetyTimeout);
        router.replace('/');
      });

    return () => {
      isSubscribed = false;
      clearTimeout(safetyTimeout);
    };
  }, [router, pathname, roomParam]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  };

  if (isFullPageGuestRoute) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          <p className="text-sm font-medium text-slate-400">Loading your stay experience...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-24 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 py-3 sm:px-6">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white leading-none">
                {sessionData?.resort?.name || 'Grand Paradise Resort'}
              </p>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                Room {sessionData?.stay?.roomNumber || '101'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Sign out of room"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Page Content */}
      <GuestNotificationToast />
      <main className={cn("flex-1 w-full mx-auto p-2 sm:p-4", pathname === '/guest/chat' ? 'max-w-6xl' : 'max-w-md')}>
        {children}
      </main>

      {/* Bottom PWA Navigation */}
      <GuestBottomNav />
    </div>
  );
}
