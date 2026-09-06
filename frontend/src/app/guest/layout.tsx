'use client';

import * as React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { GuestBottomNav } from '@/components/guest/GuestBottomNav';
import { GuestNotificationToast } from '@/components/guest/GuestNotificationToast';
import { LogOut, Bell, Shield, Sparkles, Loader2, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils/utils';
import { useRoomParam } from '@/lib/utils/room';

export default function GuestLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const roomParam = useRoomParam();

  const [loading, setLoading] = React.useState(true);
  const [sessionData, setSessionData] = React.useState<any>(null);
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const guestName = (
    sessionData?.guest?.name ||
    (sessionData?.guest?.firstName
      ? `${sessionData.guest.firstName} ${sessionData.guest.lastName || ''}`.trim()
      : 'Alex Rivera')
  );

  const getInitials = () => {
    if (sessionData?.guest?.firstName && sessionData?.guest?.lastName) {
      return `${sessionData.guest.firstName[0]}${sessionData.guest.lastName[0]}`.toUpperCase();
    }
    if (guestName) {
      const parts = guestName.trim().split(/\s+/);
      if (parts.length >= 2 && parts[0] && parts[1]) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      if (parts[0]) return parts[0].substring(0, 2).toUpperCase();
    }
    return 'AR';
  };

  const roomText = sessionData?.stay?.roomNumber 
    ? `Room ${sessionData.stay.roomNumber}` 
    : 'Room 101';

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
    <div className="min-h-screen bg-[#FDFBF7] pb-24 text-[#14213D] flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#FDFBF7]/90 backdrop-blur-xl border-b border-[#E5E1D8] px-4 py-3 sm:px-6">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-[#C89B3C] flex items-center justify-center text-white font-bold shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#14213D] leading-none">
                Grand Paradise Resort
              </p>
              <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-1">
                {roomText}
              </p>
            </div>
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-1.5 focus:outline-none bg-transparent hover:bg-black/5 p-1 rounded-full transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-[#FDFBF7] border border-[#C89B3C]/50 text-[#14213D] font-bold text-[13px] flex items-center justify-center shadow-sm">
                {getInitials()}
              </div>
              <ChevronDown className={`h-3.5 w-3.5 text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E5E1D8] rounded-2xl shadow-xl shadow-black/[0.04] p-1.5 z-50">
                <div className="px-3.5 py-3 border-b border-[#E5E1D8] flex gap-3 items-center">
                  <div className="w-10 h-10 shrink-0 rounded-full bg-[#FDFBF7] border border-[#C89B3C]/50 text-[#14213D] font-bold text-[13px] flex items-center justify-center">
                    {getInitials()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-[#14213D] truncate">{guestName}</p>
                    <p className="text-[11px] font-medium text-gray-500 mt-0.5 truncate">{roomText}</p>
                    {sessionData?.guest?.email && (
                      <p className="text-[10px] text-gray-400 mt-0.5 truncate">{sessionData.guest.email}</p>
                    )}
                  </div>
                </div>
                <div className="pt-1.5 pb-1">
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl text-[13px] font-bold text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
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
