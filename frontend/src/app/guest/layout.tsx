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

  React.useEffect(() => {
    if (pathname === '/guest/stay-ended') {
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
        if (!data.success || !data.data?.stay) {
          router.replace('/');
        } else {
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

  if (pathname === '/guest/stay-ended') {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium tracking-wide text-secondary">Loading your stay experience...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24 text-foreground flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-surface/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-border/20 px-4 py-3 sm:px-6">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground leading-none">
                Grand Paradise Resort
              </p>
              <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-widest mt-1">
                Room {sessionData?.stay?.roomNumber || '101'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Sign out of room"
            className="p-2.5 rounded-[12px] text-secondary hover:text-foreground dark:hover:text-white hover:bg-surface-container dark:hover:bg-slate-800 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Page Content */}
      <GuestNotificationToast />
      <main className={cn("flex-1 w-full mx-auto p-2 sm:p-4", pathname === '/guest/chat' ? 'max-w-6xl pt-1 sm:pt-2' : 'max-w-md')}>
        {children}
      </main>

      {/* Bottom PWA Navigation */}
      <GuestBottomNav />
    </div>
  );
}
