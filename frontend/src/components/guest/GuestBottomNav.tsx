'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Bot, Sparkles, ClipboardList, Info } from 'lucide-react';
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
    { label: 'Concierge', href: '/guest/chat', icon: Bot },
    { label: 'Services', href: '/guest/services', icon: Sparkles },
    { label: 'Requests', href: '/guest/requests', icon: ClipboardList },
    { label: 'Room', href: '/guest/room', icon: Info },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800 px-3 py-2 sm:px-6 shadow-lg shadow-slate-900/5">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={getHref(item.href)}
              className="flex flex-col items-center py-1 px-3 rounded-xl transition-all group"
            >
              <div
                className={cn(
                  'p-2 rounded-2xl transition-all',
                  isActive
                    ? 'bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-500/25 scale-105'
                    : 'text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span
                className={cn(
                  'text-[10px] font-semibold mt-1 transition-colors',
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400'
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
