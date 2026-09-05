'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, User, LayoutGrid, CheckCircle, Info, Receipt } from 'lucide-react';
import { cn } from '@/lib/utils/utils';
import { useRoomParam } from '@/lib/utils/room';

export function GuestBottomNav() {
  const pathname = usePathname();
  const roomParam = useRoomParam();

  const getHref = (baseHref: string) => {
    return roomParam ? `${baseHref}?room=${encodeURIComponent(roomParam)}` : baseHref;
  };

  const navItems = [
    { label: 'Home', href: '/guest', icon: Home },
    { label: 'Services', href: '/guest/services', icon: LayoutGrid },
    { label: 'Requests', href: '/guest/requests', icon: CheckCircle },
    { label: 'Folio Bill', href: '/guest/bill', icon: Receipt },
    { label: 'Room', href: '/guest/room', icon: Info },
  ];


  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#FBFBF9] border-t border-gray-200 px-6 py-3 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.03)] rounded-t-2xl font-sans">
      <div className="max-w-md mx-auto flex items-center justify-between">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={getHref(item.href)}
              className={cn(
                "flex flex-col items-center gap-1.5 transition-colors relative pt-2 pb-1 w-[20%]",
                isActive ? "text-primary" : "text-gray-400 hover:text-gray-500"
              )}
            >
              <Icon 
                className={cn("w-5 h-5")} 
                strokeWidth={1.5}
              />
              
              <span className={cn(
                "text-[10px] capitalize tracking-wide", 
                isActive ? "font-bold" : "font-medium"
              )}>
                {item.label}
              </span>

              {/* Active Underline */}
              {isActive && (
                <div className="absolute -bottom-1 w-5 h-0.5 bg-primary rounded-full" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
