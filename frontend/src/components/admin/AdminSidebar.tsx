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
    <aside className="w-64 shrink-0 bg-[#FDFBF7] text-[#1A1D20] flex flex-col border-r border-[#E5E2DC] min-h-screen font-sans">
      {/* Brand Header */}
      <div className="p-6">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center text-[#C89B3C]">
            {/* Custom Logo SVG mimicking the reference */}
            <svg width="32" height="32" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 2C10.0589 2 2 10.0589 2 20C2 29.9411 10.0589 38 20 38C29.9411 38 38 29.9411 38 20C38 10.0589 29.9411 2 20 2ZM20 4C28.8366 4 36 11.1634 36 20C36 28.8366 28.8366 36 20 36C11.1634 36 4 28.8366 4 20C4 11.1634 11.1634 4 20 4Z" fill="currentColor"/>
              <path d="M14 14V26H26V14H14ZM16 16H24V24H16V16Z" fill="currentColor"/>
              <path d="M20 8V12M20 28V32M8 20H12M28 20H32" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <h1 className="font-bold text-[#1A1D20] text-sm tracking-tight font-display">
              Grand Paradise Resort
            </h1>
            <p className="text-[10px] text-gray-500 font-medium mt-0.5">
              Management Portal
            </p>
          </div>
        </Link>
      </div>

      {/* Primary Operational Hubs Navigation */}
      <div className="px-4 pt-4 pb-3">
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
          Operational Hubs
        </span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto pr-4">
        {navHubs.map((hub) => {
          const isActive = pathname === hub.href || (hub.href !== '/admin' && pathname.startsWith(hub.href));
          const Icon = hub.icon;
          return (
            <Link
              key={hub.href}
              href={hub.href}
              className={cn(
                'flex items-center gap-3 py-3 pl-6 pr-4 transition-all group relative rounded-r-3xl',
                isActive
                  ? 'bg-[#F8F5EE] text-[#14213D]'
                  : 'text-[#647084] hover:text-[#14213D] hover:bg-[#F8F5EE]/50'
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#C89B3C] rounded-r-full"></div>
              )}
              <div className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                isActive ? 'text-[#C89B3C]' : 'text-[#647084] group-hover:text-[#C89B3C]'
              )}>
                <Icon className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div className="min-w-0 flex-1">
                <p className={cn(
                  "text-[13px] leading-snug truncate",
                  isActive ? "font-bold text-[#14213D]" : "font-medium"
                )}>{hub.label}</p>
                <p className={cn(
                  'text-[10px] mt-0.5 truncate font-medium',
                  isActive ? 'text-[#C89B3C]' : 'text-[#647084] group-hover:text-[#647084]'
                )}>
                  {hub.description}
                </p>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="p-4 mt-auto mb-4 px-6">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 text-sm font-bold text-[#14213D] hover:text-[#C89B3C] transition-colors"
        >
          <LogOut className="h-5 w-5 text-[#C89B3C]" strokeWidth={2} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
