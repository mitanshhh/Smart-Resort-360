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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Staff Navigation */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 px-4 py-3 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 text-slate-400 hover:text-white text-xs mr-2 transition-colors">
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-500 to-emerald-400 flex items-center justify-center text-white font-bold shadow-md shadow-teal-500/20">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-white font-display">
                Staff Operations Hub
              </p>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">{staffUser?.name}</span>
                <Badge variant="outline" className="text-[10px] text-teal-400 border-teal-500/40 py-0">
                  {staffUser?.department || 'Operations'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(staffUser?.role === 'ADMIN' || staffUser?.role === 'SUPER_ADMIN') && (
              <Link href="/admin">
                <Button variant="outline" size="sm" className="rounded-xl text-xs border-slate-700 text-slate-200">
                  Admin Dashboard
                </Button>
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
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
