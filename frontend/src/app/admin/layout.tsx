'use client';

import * as React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Loader2 } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (pathname === '/admin/login') {
      setLoading(false);
      return;
    }

    fetch('/api/auth/session?type=staff')
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.data?.user) {
          router.push('/admin/login');
        } else {
          const user = data.data.user;
          // If staff is logged in but not admin/superadmin, route to staff portal
          if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
            router.push('/staff');
          } else {
            setLoading(false);
          }
        }
      })
      .catch(() => {
        router.push('/admin/login');
      });
  }, [router, pathname]);

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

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

  return (
    <div className="min-h-screen flex bg-[#FDFBF7] text-[#1A1D20] font-sans">
      <AdminSidebar />
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-[72px] shrink-0 border-b border-[#E5E2DC] bg-[#FDFBF7] px-8 flex items-center justify-between z-10">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#B8860B]"></div>
              <span className="text-[13px] font-bold text-[#1A1D20]">Live Resort Operations</span>
            </div>
            <div className="text-[12px] font-medium text-gray-500 flex items-center gap-2">
              <span>Thu, 4 Sep 2026</span>
              <span className="w-1 h-1 rounded-full bg-gray-300"></span>
              <span>3:52 PM</span>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <button className="text-gray-500 hover:text-gray-900 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-bell"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
            </button>
            <div className="flex items-center gap-3 cursor-pointer">
              <div className="w-10 h-10 rounded-full bg-[#D4AF37] flex items-center justify-center text-white font-bold text-sm">
                AS
              </div>
              <div className="hidden sm:block">
                <p className="text-[13px] font-bold text-[#1A1D20]">Admin User</p>
                <p className="text-[11px] text-gray-500 font-medium">Resort Administrator</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-down text-gray-400"><path d="m6 9 6 6 6-6"/></svg>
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
