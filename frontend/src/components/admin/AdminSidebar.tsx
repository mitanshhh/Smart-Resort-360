'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  DoorOpen, 
  ClipboardList, 
  ShieldCheck, 
  Building2,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { cn } from '@/lib/utils/utils';

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('admin_sidebar_collapsed');
    if (saved === 'true') {
      setIsCollapsed(true);
    }
    const handleToggle = () => setIsMobileOpen(p => !p);
    window.addEventListener('toggle-admin-sidebar', handleToggle);
    return () => window.removeEventListener('toggle-admin-sidebar', handleToggle);
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const newVal = !prev;
      localStorage.setItem('admin_sidebar_collapsed', newVal.toString());
      return newVal;
    });
  };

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

  if (!mounted) {
    return (
      <aside className="w-64 shrink-0 bg-[#FDFBF7] border-r border-[#E5E2DC] min-h-screen"></aside>
    );
  }

  return (
    <>
      {/* Mobile Backdrop */}
      <div 
        className={cn(
          "fixed inset-0 bg-[#1A1D20]/40 backdrop-blur-sm z-[90] transition-opacity duration-300 sm:hidden", 
          isMobileOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setIsMobileOpen(false)}
      />
      
      <aside className={cn(
        "shrink-0 bg-[#FDFBF7] text-[#1A1D20] flex flex-col border-r border-[#E5E2DC] h-[100dvh] font-sans transition-transform duration-300 z-[100]",
        "fixed sm:relative top-0 left-0 bottom-0",
        isMobileOpen ? "translate-x-0" : "-translate-x-full sm:translate-x-0",
        isCollapsed ? "w-20" : "w-64"
      )}>
      {/* Brand Header */}
      <div className={cn("p-6 flex items-center", isCollapsed ? "flex-col gap-4 px-4 py-6 justify-center" : "justify-between")}>
        <Link href="/admin" className={cn("flex items-center gap-3", isCollapsed && "justify-center")}>
          <div className="w-10 h-10 shrink-0">
            <img src="/grand-paradise-logo.png" alt="Grand Paradise Resort Logo" className="w-full h-full object-contain drop-shadow-sm" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <h1 className="font-bold text-[#1A1D20] text-sm tracking-tight font-display truncate">
                Grand Paradise
              </h1>
              <p className="text-[10px] text-gray-500 font-medium mt-0.5 truncate">
                Management Portal
              </p>
            </div>
          )}
        </Link>
        
        <button 
          onClick={toggleCollapse}
          className="p-1.5 rounded-lg text-gray-400 hover:text-[#1A1D20] hover:bg-[#F2EFE9] transition-colors shrink-0"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>
      </div>

      {/* Primary Operational Hubs Navigation */}
      <div className={cn("pt-4 pb-3", isCollapsed ? "px-0 text-center" : "px-4")}>
        {!isCollapsed ? (
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
            Operational Hubs
          </span>
        ) : (
          <div className="w-6 h-px bg-[#E5E2DC] mx-auto"></div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto pr-2 overflow-x-hidden">
        {navHubs.map((hub) => {
          const isActive = pathname === hub.href || (hub.href !== '/admin' && pathname.startsWith(hub.href));
          const Icon = hub.icon;
          return (
            <Link
              key={hub.href}
              href={hub.href}
              className={cn(
                'flex items-center transition-all group relative',
                isCollapsed ? 'justify-center mx-3 my-2 py-3 rounded-2xl' : 'gap-3 py-3 pl-6 pr-4 rounded-r-3xl mr-2',
                isActive
                  ? 'bg-[#F8F5EE] text-[#14213D]'
                  : 'text-[#647084] hover:text-[#14213D] hover:bg-[#F8F5EE]/50'
              )}
            >
              {isActive && !isCollapsed && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#C89B3C] rounded-r-full"></div>
              )}
              {isActive && isCollapsed && (
                <div className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-[#C89B3C] rounded-r-full"></div>
              )}
              <div className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                isActive ? 'text-[#C89B3C]' : 'text-[#647084] group-hover:text-[#C89B3C]'
              )}>
                <Icon className="h-5 w-5" strokeWidth={1.5} />
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1 opacity-100 transition-opacity duration-300">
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
              )}
              {isCollapsed && (
                <div className="absolute left-full ml-4 px-3 py-1.5 bg-[#14213D] text-white text-[12px] font-bold rounded-lg shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-[100] transition-opacity">
                  {hub.label}
                  <div className="absolute left-[-4px] top-1/2 -translate-y-1/2 w-0 h-0 border-t-[4px] border-t-transparent border-r-[4px] border-r-[#14213D] border-b-[4px] border-b-transparent"></div>
                </div>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
    </>
  );
}
