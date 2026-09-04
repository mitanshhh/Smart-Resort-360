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

  React.useEffect(() => {
    fetch('/api/auth/session?type=staff')
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.data?.user) {
          router.push('/admin/login');
        } else {
          setStaffUser(data.data.user);
          setLoading(false);
        }
      })
      .catch(() => {
        router.push('/admin/login');
      });
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
          <p className="text-sm font-medium text-slate-400">Loading staff workspace...</p>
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
            <div className="w-10 h-10 rounded-full bg-[#C89B3C] flex items-center justify-center text-white font-bold shadow-md shadow-[#C89B3C]/20">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#14213D] font-display tracking-tight">
                Staff Operations Hub
              </p>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#C89B3C] font-semibold">{staffUser?.name}</span>
                <span className="text-[10px] text-[#D4AF37] opacity-60">|</span>
                <Badge variant="outline" className="text-[10px] text-[#C89B3C] border-[#C89B3C]/30 bg-[#C89B3C]/5 py-0 h-4.5 px-2 rounded-full uppercase tracking-wider">
                  {staffUser?.department || 'Operations'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(staffUser?.role === 'ADMIN' || staffUser?.role === 'SUPER_ADMIN') && (
              <Link href="/admin">
                <Button variant="outline" size="sm" className="rounded-xl text-xs border-[#E5E1D8] text-[#14213D] hover:bg-[#F8F5EE]">
                  Admin Dashboard
                </Button>
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl text-[#C89B3C] hover:text-[#B3872F] hover:bg-[#F8F5EE] transition-colors"
              title="Sign out"
            >
              <LogOut className="h-5 w-5" strokeWidth={1.5} />
            </button>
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
