'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Building2, LogOut, Shield, Sparkles, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(true);
  const [staffUser, setStaffUser] = React.useState<any>(null);
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const profileRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  React.useEffect(() => {
    fetch('/api/auth/session?type=staff')
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.data?.user) {
          router.push('/');
        } else {
          setStaffUser(data.data.user);
          setLoading(false);
        }
      })
      .catch(() => {
        router.push('/');
      });
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  };


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] text-[#14213D]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
          <p className="text-sm font-medium text-gray-500">Loading staff workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#14213D] flex flex-col relative overflow-hidden">
      {/* Top Staff Navigation */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E5E1D8] px-4 py-3 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-1.5 text-[#C89B3C] hover:text-[#B3872F] text-[13px] font-medium mr-4 transition-colors">
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
            <div className="w-10 h-10 shrink-0">
              <img src="/grand-paradise-logo.png" alt="Grand Paradise Resort Logo" className="w-full h-full object-contain drop-shadow-md" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#14213D] font-display tracking-tight">
                Staff Operations Hub
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(staffUser?.role === 'ADMIN' || staffUser?.role === 'SUPER_ADMIN') && (
              <Link href="/admin">
                <Button variant="outline" size="sm" className="rounded-xl text-xs border-[#E5E1D8] text-[#14213D] hover:bg-[#F8F5EE] mr-2">
                  Admin Dashboard
                </Button>
              </Link>
            )}
            <div className="relative" ref={profileRef}>
              <div 
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-3 cursor-pointer p-1.5 rounded-2xl hover:bg-[#F2EFE9] transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-[#D4AF37] flex items-center justify-center text-white font-bold text-sm shadow-sm">
                  {staffUser?.name ? staffUser.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : 'ST'}
                </div>
              </div>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#E5E1D8] shadow-2xl z-[100] p-2 text-xs space-y-1 animate-in slide-in-from-top-2 fade-in font-sans">
                  <div className="p-2.5 border-b border-[#F2EFE9]">
                    <p className="font-bold text-[#14213D] capitalize">{staffUser?.name || 'Staff User'}</p>
                    <p className="text-[10px] text-gray-500 font-mono truncate">{staffUser?.email}</p>
                    <Badge variant="outline" className="mt-1 text-[9px] font-bold text-[#C89B3C] border-[#C89B3C]/30 bg-[#C89B3C]/5">
                      {staffUser?.department || 'Operations'}
                    </Badge>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 p-2 rounded-xl text-rose-600 hover:bg-rose-50 font-semibold transition-colors text-left"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Kanban Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8">
        {children}
      </main>
    </div>
  );
}
