'use client';

import * as React from 'react';
import { 
  Bell, 
  Sparkles, 
  Wrench, 
  UtensilsCrossed, 
  PhoneCall, 
  Car, 
  CheckCircle2, 
  X, 
  ExternalLink 
} from 'lucide-react';
import Link from 'next/link';
import type { ServiceRequestItem } from '@/types';

interface NotificationToast {
  id: string;
  title: string;
  message: string;
  type: string;
  requestId: string;
  timestamp: number;
}

export function GuestNotificationToast() {
  const [activeToast, setActiveToast] = React.useState<NotificationToast | null>(null);
  const [permission, setPermission] = React.useState<NotificationPermission>('default');
  const prevRequestsRef = React.useRef<Map<string, string>>(new Map());
  const initialLoadRef = React.useRef(true);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  const requestBrowserPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const res = await Notification.requestPermission();
        setPermission(res);
        if (res === 'granted') {
          new Notification('Smart Resort 360', {
            body: 'Push notifications enabled! You will receive live updates for room requests and orders.',
            icon: '/icon.png',
          });
        }
      } catch (e) {
        console.error('Notification permission error', e);
      }
    }
  };

  // Poll for request status changes every 8 seconds (paused when tab hidden)
  React.useEffect(() => {
    let isMounted = true;

    const pollRequests = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const res = await fetch('/api/guest/requests');
        if (!res.ok) return;
        const data = await res.json();
        if (!data.success || !Array.isArray(data.data?.requests)) return;

        const currentRequests: ServiceRequestItem[] = data.data.requests;

        // Skip firing notifications on the very first load to avoid spamming past requests
        if (initialLoadRef.current) {
          currentRequests.forEach(r => {
            prevRequestsRef.current.set(r.id, r.status);
          });
          initialLoadRef.current = false;
          return;
        }

        // Compare status transitions
        for (const req of currentRequests) {
          const prevStatus = prevRequestsRef.current.get(req.id);

          if (prevStatus && prevStatus !== req.status) {
            let title = 'Request Update';
            let message = `Your request "${req.description}" status is now ${req.status.toLowerCase().replace('_', ' ')}.`;

            if (req.status === 'ACCEPTED' || req.status === 'IN_PROGRESS') {
              title = `${req.type.replace('_', ' ')} Dispatched`;
              message = `Staff has accepted your request: "${req.description}" and is attending to it.`;
            } else if (req.status === 'COMPLETED') {
              title = `${req.type.replace('_', ' ')} Completed`;
              message = `Your request: "${req.description}" has been completed!`;
            } else if (req.status === 'CANCELLED') {
              title = 'Booking Cancelled';
              message = `Your request: "${req.description}" was cancelled.`;
            }

            const toastObj: NotificationToast = {
              id: `${req.id}_${Date.now()}`,
              title,
              message,
              type: req.type,
              requestId: req.id,
              timestamp: Date.now(),
            };

            if (isMounted) {
              setActiveToast(toastObj);

              // Also fire native browser push notification if permitted
              if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
                try {
                  new Notification(`Grand Paradise Resort: ${title}`, {
                    body: message,
                    icon: '/favicon.ico',
                  });
                } catch (e) {}
              }
            }

            break; // show one toast at a time
          }
        }

        // Update tracking map
        currentRequests.forEach(r => {
          prevRequestsRef.current.set(r.id, r.status);
        });
      } catch (err) {
        // silent fail
      }
    };

    pollRequests();
    const interval = setInterval(pollRequests, 8000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Auto-dismiss toast after 6 seconds
  React.useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 6500);
    return () => clearTimeout(timer);
  }, [activeToast]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'HOUSEKEEPING':
        return <Sparkles className="h-5 w-5 text-emerald-400" />;
      case 'MAINTENANCE':
        return <Wrench className="h-5 w-5 text-amber-400" />;
      case 'ROOM_SERVICE':
        return <UtensilsCrossed className="h-5 w-5 text-teal-400" />;
      case 'TRANSPORT':
        return <Car className="h-5 w-5 text-cyan-400" />;
      default:
        return <Bell className="h-5 w-5 text-blue-400" />;
    }
  };

  return (
    <>
      {/* Subtle Permission Prompt if not granted */}
      {permission === 'default' && (
        <div className="fixed bottom-20 left-4 right-20 sm:right-auto sm:left-6 sm:max-w-xs z-40 bg-[#1C1C1E]/95 border border-[#D4AF37]/40 backdrop-blur-md p-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs text-white animate-in fade-in slide-in-from-bottom duration-300">
          <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center shrink-0">
            <Bell className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold leading-tight text-white">Enable Live Alerts?</p>
            <p className="text-[10px] text-gray-300 truncate">Get notified on staff updates.</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={requestBrowserPermission}
              className="px-2.5 py-1 rounded-xl bg-[#D4AF37] hover:bg-[#B8860B] text-[#1C1C1E] font-bold text-[10px] transition-colors"
            >
              Allow
            </button>
            <button
              onClick={() => setPermission('denied')}
              className="p-1 text-gray-400 hover:text-white rounded-lg transition-colors"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Floating In-App Push Notification Banner */}
      {activeToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="p-4 rounded-2xl bg-[#1C1C1E]/95 border border-[#D4AF37]/30 shadow-2xl backdrop-blur-md text-white flex items-start gap-3 relative overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-[#2A2A2E] border border-[#3A3A3E] flex items-center justify-center shrink-0 mt-0.5 text-[#D4AF37]">
              {getIcon(activeToast.type)}
            </div>

            <div className="flex-1 min-w-0 pr-6">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
                  Live Update
                </span>
                <span className="text-[10px] text-gray-400">• Just now</span>
              </div>
              <h4 className="text-xs font-bold text-white mt-0.5">{activeToast.title}</h4>
              <p className="text-[11px] text-gray-300 mt-1 leading-snug line-clamp-2">
                {activeToast.message}
              </p>

              <div className="mt-2.5 flex items-center gap-3">
                <Link
                  href="/guest/requests"
                  onClick={() => setActiveToast(null)}
                  className="text-[10px] font-bold text-[#D4AF37] hover:underline flex items-center gap-1"
                >
                  <span>Track Status</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </Link>
              </div>
            </div>

            <button
              onClick={() => setActiveToast(null)}
              className="absolute top-3 right-3 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
