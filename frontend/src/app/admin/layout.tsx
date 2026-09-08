'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { 
  Loader2, 
  Bell, 
  ChevronDown, 
  CheckCircle2, 
  CheckCheck,
  Check,
  Settings, 
  LogOut 
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = React.useState(true);
  const [user, setUser] = React.useState<{ name?: string; email?: string; role?: string; department?: string } | null>(null);
  const [currentDateTime, setCurrentDateTime] = React.useState({ date: '', time: '' });
  
  // Notification & Profile dropdown states
  const [isNotifOpen, setIsNotifOpen] = React.useState(false);
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<any[]>([]);
  const [unreadCount, setUnreadCount] = React.useState<number>(0);

  const notifRef = React.useRef<HTMLDivElement>(null);
  const profileRef = React.useRef<HTMLDivElement>(null);

  const handleMarkAllRead = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetch('/api/admin/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true })
      });
    } catch (err) {
      console.error('Failed to mark all notifications as read', err);
    }
  };

  const handleMarkSingleRead = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await fetch('/api/admin/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  };

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  React.useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentDateTime({
        date: now.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
        time: now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
      });
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  React.useEffect(() => {
    fetch('/api/auth/session?type=staff')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.user) {
          const u = data.data.user;
          setUser(u);
          if (u.role !== 'ADMIN' && u.role !== 'SUPER_ADMIN') {
            router.push('/staff');
            return;
          }
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });

    // Fetch notifications
    const fetchNotifs = () => {
      fetch('/api/admin/notifications')
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data) {
            setNotifications(data.data.notifications || []);
            setUnreadCount(data.data.unreadCount || 0);
          }
        })
        .catch(() => {});
    };

    fetchNotifs();
    const notifInterval = setInterval(fetchNotifs, 15000);
    return () => clearInterval(notifInterval);
  }, [router, pathname]);



  if (loading) {

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] text-[#1A1D20]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#D4AF37]" />
          <p className="text-sm font-medium text-gray-500">Verifying administrator credentials...</p>
        </div>
      </div>
    );
  }

  const displayName = user?.name || user?.email?.split('@')[0] || 'Admin User';
  const displayRole = user?.role === 'SUPER_ADMIN' ? 'Super Administrator' : 'Resort Administrator';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'AD';

  return (
    <div className="min-h-screen flex bg-[#FDFBF7] text-[#1A1D20] font-sans">
      <AdminSidebar />
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-[72px] shrink-0 border-b border-[#E5E2DC] bg-[#FDFBF7] px-4 sm:px-8 flex items-center justify-between relative z-50">
          <div className="flex items-center gap-3 sm:gap-6">
            <button 
              className="sm:hidden w-8 h-8 rounded-full overflow-hidden shrink-0 border border-[#E5E2DC] active:scale-95 transition-transform"
              onClick={() => window.dispatchEvent(new CustomEvent('toggle-admin-sidebar'))}
            >
              <img src="/grand-paradise-logo.png" alt="Logo" className="w-full h-full object-contain drop-shadow-sm bg-white" />
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#B8860B] animate-pulse"></div>
              <span className="text-[13px] font-bold text-[#1A1D20]">Live Resort Operations</span>
            </div>
            <div className="text-[12px] font-medium text-gray-500 flex items-center gap-2">
              <span>{currentDateTime.date || 'Today'}</span>
              <span className="w-1 h-1 rounded-full bg-gray-300"></span>
              <span>{currentDateTime.time}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-5">
            {/* Interactive Notifications Popover */}
            <div className="relative" ref={notifRef}>
              <button 
                onClick={() => {
                  setIsNotifOpen(!isNotifOpen);
                  setIsProfileOpen(false);
                }}
                className="relative p-2 rounded-full text-gray-500 hover:text-[#1A1D20] hover:bg-[#F2EFE9] transition-colors"
                title="Notifications"
              >
                <Bell className="h-5 w-5" strokeWidth={1.75} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-[#E5E1D8] shadow-2xl z-[100] overflow-hidden animate-in fade-in zoom-in-95">
                  <div className="p-4 bg-[#FDFBF7] border-b border-[#E5E1D8] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-[#C89B3C]" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#14213D]">
                        Operational Alerts
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 ? (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-[10px] font-bold text-[#C89B3C] hover:text-[#B3872F] hover:underline flex items-center gap-1 bg-[#C89B3C]/10 hover:bg-[#C89B3C]/20 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                          title="Mark all as read"
                        >
                          <CheckCheck className="h-3 w-3" />
                          Mark all read
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/50 flex items-center gap-1">
                          <Check className="h-3 w-3" /> All read
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-[#647084] bg-white px-2 py-0.5 rounded-full border border-[#E5E1D8]">
                        {notifications.length} Total
                      </span>
                    </div>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-[#F2EFE9]">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-xs text-[#647084]">
                        <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto mb-2 opacity-80" />
                        No alerts. All operations running smoothly!
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 transition-colors relative group ${
                            n.read 
                              ? 'bg-white/60 opacity-70 hover:opacity-100 hover:bg-[#FAF9F5]' 
                              : 'bg-[#FFFDF9] hover:bg-[#FAF9F5]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              {!n.read && (
                                <span 
                                  className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1.5 animate-pulse" 
                                  title="Unread alert" 
                                />
                              )}
                              <Link
                                href={n.link || '/admin/requests'}
                                onClick={() => setIsNotifOpen(false)}
                                className="space-y-0.5 min-w-0 flex-1 block"
                              >
                                <p className={`text-xs font-bold leading-snug ${n.read ? 'text-gray-600 font-medium' : 'text-[#14213D]'}`}>
                                  {n.title}
                                </p>
                                <p className="text-[11px] text-[#647084] line-clamp-2 leading-relaxed">
                                  {n.message}
                                </p>
                              </Link>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Badge
                                className={`text-[9px] font-bold shrink-0 border-none ${
                                  n.priority === 'HIGH' || n.priority === 'URGENT'
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-[#C89B3C] text-white'
                                }`}
                              >
                                {n.priority || 'NORMAL'}
                              </Badge>
                              {!n.read && (
                                <button
                                  onClick={(e) => handleMarkSingleRead(e, n.id)}
                                  className="p-1 rounded-md text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                                  title="Mark as read"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2.5 bg-[#FDFBF7] border-t border-[#E5E1D8] text-center">
                    <Link
                      href="/admin/requests"
                      onClick={() => setIsNotifOpen(false)}
                      className="text-[11px] font-bold text-[#C89B3C] hover:underline"
                    >
                      View All Live Requests &rarr;
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Profile Dropdown with Logout & Settings Link */}
            <div className="relative" ref={profileRef}>
              <div 
                onClick={() => {
                  setIsProfileOpen(!isProfileOpen);
                  setIsNotifOpen(false);
                }}
                className="flex items-center gap-3 cursor-pointer p-1.5 rounded-2xl hover:bg-[#F2EFE9] transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-[#D4AF37] flex items-center justify-center text-white font-bold text-sm shadow-sm">
                  {initials}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-[13px] font-bold text-[#1A1D20] capitalize">{displayName}</p>
                  <p className="text-[11px] text-gray-500 font-medium">{displayRole}</p>
                </div>
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </div>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#E5E1D8] shadow-2xl z-[100] p-2 text-xs space-y-1 animate-in fade-in zoom-in-95 font-sans">
                  <div className="p-2.5 border-b border-[#F2EFE9]">
                    <p className="font-bold text-[#14213D]">{displayName}</p>
                    <p className="text-[10px] text-gray-500 font-mono truncate">{user?.email}</p>
                    <Badge variant="outline" className="mt-1 text-[9px] font-bold text-[#C89B3C] border-[#C89B3C]/30 bg-[#C89B3C]/5">
                      {user?.department || 'Executive Management'}
                    </Badge>
                  </div>

                  <Link
                    href="/admin/settings"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-2 p-2 rounded-xl text-[#14213D] hover:bg-[#FAF9F5] font-semibold transition-colors"
                  >
                    <Settings className="h-4 w-4 text-[#C89B3C]" />
                    Resort Settings
                  </Link>

                  <button
                    onClick={async () => {
                      await fetch('/api/auth/logout', { method: 'POST' });
                      router.push('/');
                      router.refresh();
                    }}
                    className="w-full flex items-center gap-2 p-2 rounded-xl text-rose-600 hover:bg-rose-50 font-semibold transition-colors text-left"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 sm:p-10 relative">
          {/* Subtle palm leaf decorative SVGs */}
          <div className="fixed bottom-0 left-64 pointer-events-none opacity-[0.03] w-[500px] h-[500px] z-0 -translate-x-1/4 translate-y-1/4">
            <svg viewBox="0 0 100 100" fill="currentColor" className="w-full h-full text-[#B8860B]">
              <path d="M50 100 C 50 80, 20 60, 0 60 C 20 70, 45 80, 50 100" />
              <path d="M50 100 C 60 70, 40 40, 20 20 C 40 40, 55 60, 50 100" />
              <path d="M50 100 C 70 80, 90 50, 100 30 C 80 50, 60 70, 50 100" />
              <path d="M50 100 C 80 90, 100 80, 100 80 C 80 95, 60 98, 50 100" />
            </svg>
          </div>
          <div className="fixed top-0 right-0 pointer-events-none opacity-[0.03] w-[600px] h-[600px] z-0 translate-x-1/4 -translate-y-1/4 transform scale-x-[-1]">
            <svg viewBox="0 0 100 100" fill="currentColor" className="w-full h-full text-[#B8860B]">
              <path d="M50 100 C 50 80, 20 60, 0 60 C 20 70, 45 80, 50 100" />
              <path d="M50 100 C 60 70, 40 40, 20 20 C 40 40, 55 60, 50 100" />
              <path d="M50 100 C 70 80, 90 50, 100 30 C 80 50, 60 70, 50 100" />
              <path d="M50 100 C 80 90, 100 80, 100 80 C 80 95, 60 98, 50 100" />
            </svg>
          </div>
          
          <div className="max-w-[1400px] mx-auto relative z-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
