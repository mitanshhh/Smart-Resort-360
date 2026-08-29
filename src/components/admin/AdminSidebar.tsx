'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  DoorOpen, 
  CalendarDays, 
  Users, 
  ClipboardList, 
  ShieldCheck, 
  History, 
  Settings, 
  LogOut, 
  TrendingUp,
  Clock,
  Package,
  Building2
} from 'lucide-react';
import { cn } from '@/lib/utils/utils';

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { label: 'Overview', href: '/admin', icon: LayoutDashboard },
    { label: 'Revenue Intelligence', href: '/admin/revenue', icon: TrendingUp },
    { label: 'Staff Scheduling', href: '/admin/staff-schedule', icon: Clock },
    { label: 'F&B Inventory', href: '/admin/inventory', icon: Package },
    { label: 'Rooms & QR Codes', href: '/admin/rooms', icon: DoorOpen },
    { label: 'Bookings & Stays', href: '/admin/bookings', icon: CalendarDays },
    { label: 'Guest CRM', href: '/admin/guests', icon: Users },
    { label: 'Service Requests', href: '/admin/requests', icon: ClipboardList },
    { label: 'Active Sessions', href: '/admin/sessions', icon: ShieldCheck },
    { label: 'Audit Logs', href: '/admin/audit-logs', icon: History },
    { label: 'Resort Settings', href: '/admin/settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <aside className="w-64 shrink-0 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 min-h-screen">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-500/20">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-bold text-white text-base tracking-tight font-display">
              Smart Resort 360
            </h1>
            <p className="text-[11px] text-emerald-400 font-medium">
              Management Portal
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group',
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
              )}
            >
              <Icon className={cn('h-4 w-4 transition-colors', isActive ? 'text-white' : 'text-slate-400 group-hover:text-white')} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="p-4 border-t border-slate-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
