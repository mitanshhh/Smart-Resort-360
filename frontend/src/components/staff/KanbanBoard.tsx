'use client';

import * as React from 'react';
import { 
  Sparkles, 
  Wrench, 
  UtensilsCrossed, 
  PhoneCall, 
  Car, 
  CheckCircle2, 
  Clock, 
  Play, 
  AlertCircle, 
  User, 
  Check, 
  RefreshCw,
  Shield 
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, timeAgo } from '@/lib/utils/utils';
import type { ServiceRequestItem } from '@/types';

interface KanbanProps {
  initialRequests?: ServiceRequestItem[];
  userDepartment?: string;
}

export function KanbanBoard({ initialRequests = [], userDepartment = 'ALL' }: KanbanProps) {
  const [requests, setRequests] = React.useState<ServiceRequestItem[]>(initialRequests);
  const [currentUser, setCurrentUser] = React.useState<any>(null);
  const [selectedDept, setSelectedDept] = React.useState<string>(userDepartment);
  const [loading, setLoading] = React.useState(false);

  // Kitchen inventory request state
  const [isKitchenModalOpen, setIsKitchenModalOpen] = React.useState(false);
  const [kitchenItems, setKitchenItems] = React.useState<any[]>([]);
  const [selectedItemId, setSelectedItemId] = React.useState('');
  const [orderQty, setOrderQty] = React.useState('15');
  const [orderNotes, setOrderNotes] = React.useState('');
  const [submittingOrder, setSubmittingOrder] = React.useState(false);
  const [orderNotice, setOrderNotice] = React.useState<string | null>(null);

  // Load staff user's session to determine role-based view
  React.useEffect(() => {
    fetch('/api/auth/session?type=staff')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.user) {
          const u = data.data.user;
          setCurrentUser(u);
          if (u.department === 'Travel Desk') setSelectedDept('TRANSPORT');
          else if (u.role === 'HOUSEKEEPING') setSelectedDept('HOUSEKEEPING');
          else if (u.role === 'MAINTENANCE') setSelectedDept('MAINTENANCE');
          else if (u.role === 'RESTAURANT') setSelectedDept('ROOM_SERVICE');
          else if (u.role === 'FRONT_DESK') setSelectedDept('RECEPTION');
          else setSelectedDept('ALL');
        }
      })
      .catch(() => {});
  }, []);

  const fetchRequests = React.useCallback(async () => {
    setLoading(true);
    try {
      const query = selectedDept === 'ALL' ? '' : `?type=${selectedDept}`;
      const res = await fetch(`/api/staff/requests${query}`);
      const data = await res.json();
      if (data.success && data.data?.requests) {
        setRequests(data.data.requests);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [selectedDept]);

  React.useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/staff/requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setRequests((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: newStatus as any } : r))
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'HOUSEKEEPING': return <Sparkles className="h-3.5 w-3.5 text-[#C89B3C]" />;
      case 'MAINTENANCE': return <Wrench className="h-3.5 w-3.5 text-[#C89B3C]" />;
      case 'ROOM_SERVICE': return <UtensilsCrossed className="h-3.5 w-3.5 text-[#C89B3C]" />;
      case 'RECEPTION': return <PhoneCall className="h-3.5 w-3.5 text-[#C89B3C]" />;
      case 'TRANSPORT': return <Car className="h-3.5 w-3.5 text-[#C89B3C]" />;
      default: return <Clock className="h-3.5 w-3.5 text-[#647084]" />;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'URGENT': return <Badge variant="destructive" className="bg-rose-500 text-white border-rose-500 rounded-full px-2 py-0 h-5 text-[9px] uppercase tracking-wider font-bold">URGENT</Badge>;
      case 'HIGH': return <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-200 rounded-full px-2 py-0 h-5 text-[9px] uppercase tracking-wider font-bold">HIGH</Badge>;
      case 'NORMAL': return <Badge variant="secondary" className="bg-[#E5E1D8]/50 text-[#14213D] border-[#E5E1D8] hover:bg-[#E5E1D8] rounded-full px-2 py-0 h-5 text-[9px] uppercase tracking-wider font-bold">NORMAL</Badge>;
      default: return <Badge variant="outline" className="rounded-full px-2 py-0 h-5 text-[9px] uppercase tracking-wider font-bold text-[#647084]">LOW</Badge>;
    }
  };

  const columns = [
    { id: 'PENDING', title: 'Pending Dispatch', color: 'border-[#FDEBC8] bg-[#FFF9F0]' },
    { id: 'IN_PROGRESS', title: 'In Progress / Accepted', color: 'border-[#D0E2FF] bg-[#F0F5FF]' },
    { id: 'COMPLETED', title: 'Completed', color: 'border-[#C8E6C9] bg-[#F0FFF4]' },
  ];

  const isManagerOrAdmin = currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN';

  return (
    <div className="space-y-6">
      {/* Role-Based Department Header & Refresh */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#E5E1D8] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-[#F8F5EE] flex items-center justify-center">
              <div className="text-[#C89B3C]">
                {getIcon(selectedDept)}
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-[#14213D]">
                {currentUser?.name ? `${currentUser.name} - ` : ''}{currentUser?.department || selectedDept.replace('_', ' ')}
              </p>
              <p className="text-[11px] text-[#2E7D32] font-semibold flex items-center gap-1.5 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-[#2E7D32]" />
                <span>On-Duty Roster • {currentUser?.role || 'Staff'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-full border border-[#E5E1D8]">
            {['ALL', 'HOUSEKEEPING', 'MAINTENANCE', 'ROOM_SERVICE', 'RECEPTION', 'TRANSPORT'].map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={cn(
                  'px-4 py-1.5 rounded-full text-[10px] uppercase font-bold tracking-wider transition-all',
                  selectedDept === dept
                    ? 'bg-[#C89B3C] text-white shadow-sm'
                    : 'text-[#647084] hover:bg-[#F8F5EE] hover:text-[#14213D]'
                )}
              >
                {dept === 'ALL' ? 'All Work Orders' : dept.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 pr-28">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                const res = await fetch('/api/admin/inventory');
                const json = await res.json();
                if (json.success && json.data?.items) {
                  setKitchenItems(json.data.items);
                  if (json.data.items.length > 0 && !selectedItemId) {
                    setSelectedItemId(json.data.items[0].id);
                  }
                }
              } catch (e) {}
              setIsKitchenModalOpen(true);
            }}
            className="rounded-full border-[#C89B3C] text-[#C89B3C] hover:bg-[#F8F5EE] hover:text-[#C89B3C] gap-1.5 text-xs font-bold px-4 h-9"
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            <span>Request Kitchen Stock</span>
          </Button>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchRequests}
          disabled={loading}
          className="absolute top-4 right-4 rounded-full border-[#E5E1D8] text-[#14213D] hover:bg-[#F8F5EE] gap-1.5 text-xs font-bold px-4 h-9"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* 3-Column Kanban Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {columns.map((col) => {
          const colRequests = requests.filter((r) =>
            col.id === 'IN_PROGRESS'
              ? r.status === 'IN_PROGRESS' || r.status === 'ACCEPTED'
              : r.status === col.id
          );

          return (
            <div key={col.id} className="space-y-4">
              {/* Column Header */}
              <div className="flex items-center justify-between pb-2 border-b border-[#E5E1D8]">
                <div className="flex items-center gap-2">
                  <div className={cn('w-2.5 h-2.5 rounded-full', 
                    col.id === 'PENDING' ? 'bg-[#F59E0B]' :
                    col.id === 'IN_PROGRESS' ? 'bg-[#2563EB]' : 'bg-[#059669]'
                  )} />
                  <h3 className="font-bold text-sm text-[#14213D]">
                    {col.title}
                  </h3>
                </div>
                <Badge variant="outline" className="text-xs font-mono font-bold text-[#14213D] border-[#E5E1D8] bg-white rounded-full">
                  {colRequests.length}
                </Badge>
              </div>

              {/* Cards List */}
              <div className="space-y-3 min-h-[300px]">
                {colRequests.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed border-[#E5E1D8] rounded-2xl bg-white/50">
                    <p className="text-xs text-[#647084]">No requests in this stage</p>
                  </div>
                ) : (
                  colRequests.map((req) => (
                    <Card key={req.id} className={cn('border rounded-2xl transition-all hover:shadow-md shadow-sm', col.color)}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-bold text-[#14213D] text-sm">
                            <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center border border-[#E5E1D8] shadow-sm">
                              {getIcon(req.type)}
                            </div>
                            <span>Room {req.roomNumber}</span>
                          </div>
                          {getPriorityBadge(req.priority)}
                        </div>

                        <div className="p-3 rounded-xl bg-white border border-[#E5E1D8] shadow-sm">
                          <span className="text-[9px] uppercase tracking-wider font-bold text-[#647084] block mb-1">Issue / Task:</span>
                          <p className="text-[13px] text-[#14213D] font-bold leading-snug">
                            {req.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-1 text-[11px] text-[#647084] font-medium">
                          <span>{req.guestName}</span>
                          <span>{timeAgo(req.createdAt)}</span>
                        </div>

                        {/* Action Buttons */}
                        <div className="pt-2 flex gap-2">
                          {req.status === 'PENDING' && (
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => updateStatus(req.id, 'IN_PROGRESS')}
                              className="w-full text-xs font-bold h-9 rounded-xl gap-1.5 shadow-md shadow-[#C89B3C]/20 bg-[#C89B3C] hover:bg-[#B3872F] text-white border-none"
                            >
                              <Play className="h-3 w-3 fill-current" /> Accept Task
                            </Button>
                          )}

                          {(req.status === 'IN_PROGRESS' || req.status === 'ACCEPTED') && (
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => updateStatus(req.id, 'COMPLETED')}
                              className="w-full text-xs font-bold h-9 rounded-xl gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-md shadow-[#2563EB]/20 border-none"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Kitchen Stock Request Modal */}
      {isKitchenModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 font-display">
                <UtensilsCrossed className="h-5 w-5 text-amber-500" />
                <span>Kitchen Ingredient Restock Request</span>
              </h3>
              <button onClick={() => setIsKitchenModalOpen(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            {orderNotice ? (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{orderNotice}</span>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!selectedItemId || Number(orderQty) <= 0) return;
                  setSubmittingOrder(true);
                  try {
                    const res = await fetch('/api/admin/inventory/orders', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        itemId: selectedItemId,
                        quantity: Number(orderQty),
                        requestedBy: `${currentUser?.name || 'Chef'} (Kitchen & In-Room Dining)`,
                        notes: orderNotes.trim() || undefined,
                      }),
                    });
                    const json = await res.json();
                    if (json.success) {
                      setOrderNotice('Request submitted to General Manager for purchase approval!');
                      setTimeout(() => {
                        setOrderNotice(null);
                        setIsKitchenModalOpen(false);
                      }, 2500);
                    }
                  } catch (err) {
                    console.error(err);
                  } finally {
                    setSubmittingOrder(false);
                  }
                }}
                className="space-y-4 text-xs"
              >
                <div>
                  <label className="text-slate-500 dark:text-slate-400 font-semibold uppercase">
                    Select Ingredient / Consumable *
                  </label>
                  <select
                    value={selectedItemId}
                    onChange={(e) => setSelectedItemId(e.target.value)}
                    className="mt-1 w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white"
                    required
                  >
                    {kitchenItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.currentStock} {item.unit} available)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-500 dark:text-slate-400 font-semibold uppercase">
                    Requested Quantity *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={orderQty}
                    onChange={(e) => setOrderQty(e.target.value)}
                    className="mt-1 w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-500 dark:text-slate-400 font-semibold uppercase">
                    Urgency / Menu Purpose
                  </label>
                  <input
                    placeholder="e.g. Needed for Friday dinner seafood buffet & tandoori platters"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    className="mt-1 w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsKitchenModalOpen(false)}
                    className="rounded-xl border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="gradient"
                    disabled={submittingOrder}
                    className="rounded-xl font-bold"
                  >
                    {submittingOrder ? 'Submitting...' : 'Send Request to Manager'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
