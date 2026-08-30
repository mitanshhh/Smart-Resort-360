'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  DoorOpen, 
  ClipboardList, 
  ShieldCheck, 
  LogOut, 
  Building2,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils/utils';

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const navHubs = [
    { 
      label: 'Executive Command Center', 
      href: '/admin', 
      icon: LayoutDashboard,
      description: 'Overview, Revenue AI & Staffing'
    },
    { 
      label: 'Guest & Room Operations', 
      href: '/admin/operations', 
      icon: DoorOpen,
      description: 'Bookings, Rooms & Guest CRM'
    },
    { 
      label: 'Service & F&B Hub', 
      href: '/admin/requests', 
      icon: ClipboardList,
      description: 'Service Tickets & F&B Inventory'
    },
    { 
      label: 'System & Security', 
      href: '/admin/settings', 
      icon: ShieldCheck,
      description: 'Settings, Sessions & Audit Logs'
    },
  ];

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <aside className="w-64 shrink-0 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 min-h-screen font-sans">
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

      {/* Primary Operational Hubs Navigation */}
      <div className="px-4 pt-4 pb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Operational Hubs
        </span>
      </div>

      <nav className="flex-1 px-3 space-y-2 overflow-y-auto">
        {navHubs.map((hub) => {
          const isActive = pathname === hub.href || (hub.href !== '/admin' && pathname.startsWith(hub.href));
          const Icon = hub.icon;
          return (
            <Link
              key={hub.href}
              href={hub.href}
              className={cn(
                'flex items-start gap-3 p-3 rounded-2xl transition-all group relative',
                isActive
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/20 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
              )}
            >
              <div className={cn(
                'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-colors',
                isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400 group-hover:text-white'
              )}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold leading-snug truncate">{hub.label}</p>
                <p className={cn(
                  'text-[10px] mt-0.5 truncate',
                  isActive ? 'text-emerald-100' : 'text-slate-500 group-hover:text-slate-400'
                )}>
                  {hub.description}
                </p>
              </div>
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
