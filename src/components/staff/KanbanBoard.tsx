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
      case 'HOUSEKEEPING': return <Sparkles className="h-4 w-4 text-emerald-500" />;
      case 'MAINTENANCE': return <Wrench className="h-4 w-4 text-amber-500" />;
      case 'ROOM_SERVICE': return <UtensilsCrossed className="h-4 w-4 text-teal-500" />;
      case 'RECEPTION': return <PhoneCall className="h-4 w-4 text-cyan-500" />;
      case 'TRANSPORT': return <Car className="h-4 w-4 text-indigo-500" />;
      default: return <Clock className="h-4 w-4 text-slate-500" />;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'URGENT': return <Badge variant="destructive">URGENT</Badge>;
      case 'HIGH': return <Badge variant="warning">HIGH</Badge>;
      case 'NORMAL': return <Badge variant="secondary">NORMAL</Badge>;
      default: return <Badge variant="outline">LOW</Badge>;
    }
  };

  const columns = [
    { id: 'PENDING', title: 'Pending Dispatch', color: 'border-amber-500/40 bg-amber-500/5' },
    { id: 'IN_PROGRESS', title: 'In Progress / Accepted', color: 'border-blue-500/40 bg-blue-500/5' },
    { id: 'COMPLETED', title: 'Completed', color: 'border-emerald-500/40 bg-emerald-500/5' },
  ];

  const isManagerOrAdmin = currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN';

  return (
    <div className="space-y-6">
      {/* Role-Based Department Header & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        {isManagerOrAdmin ? (
          <div className="flex flex-wrap items-center gap-2">
            {['ALL', 'HOUSEKEEPING', 'MAINTENANCE', 'ROOM_SERVICE', 'RECEPTION', 'TRANSPORT'].map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all',
                  selectedDept === dept
                    ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                )}
              >
                {dept.replace('_', ' ')}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              {getIcon(selectedDept)}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {currentUser?.department || selectedDept.replace('_', ' ')} Work Orders
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5 mt-0.5">
                <Clock className="h-3 w-3" />
                <span>Morning Shift: 07:00 - 15:00 (On-Duty Roster)</span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Filtered strictly to your department role ({currentUser?.role || 'Staff'})
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          {/* Only Executive Head Chef Sofia Garcia or Admins have procurement authorization */}
          {(isManagerOrAdmin || (currentUser?.role === 'RESTAURANT' && (currentUser?.name?.includes('Sofia') || currentUser?.email?.includes('restaurant')))) && (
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
              className="rounded-xl border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 gap-1.5 text-xs font-semibold"
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              <span>Request Kitchen Stock</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={fetchRequests}
            disabled={loading}
            className="rounded-xl gap-2 text-xs"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refresh
          </Button>
        </div>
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
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className={cn('w-2.5 h-2.5 rounded-full', 
                    col.id === 'PENDING' ? 'bg-amber-500' :
                    col.id === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-emerald-500'
                  )} />
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                    {col.title}
                  </h3>
                </div>
                <Badge variant="outline" className="text-xs font-mono font-bold">
                  {colRequests.length}
                </Badge>
              </div>

              {/* Cards List */}
              <div className="space-y-3 min-h-[300px]">
                {colRequests.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                    <p className="text-xs text-slate-400">No requests in this stage</p>
                  </div>
                ) : (
                  colRequests.map((req) => (
                    <Card key={req.id} className={cn('border transition-all hover:shadow-md', col.color)}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-sm">
                            {getIcon(req.type)}
                            <span>Room {req.roomNumber}</span>
                          </div>
                          {getPriorityBadge(req.priority)}
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                          <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Issue / Task:</span>
                          <p className="text-xs text-slate-900 dark:text-white font-semibold leading-relaxed">
                            {req.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{req.guestName}</span>
                          <span>{timeAgo(req.createdAt)}</span>
                        </div>

                        {/* Action Buttons */}
                        <div className="pt-2 flex gap-2">
                          {req.status === 'PENDING' && (
                            <Button
                              size="sm"
                              variant="gradient"
                              onClick={() => updateStatus(req.id, 'IN_PROGRESS')}
                              className="w-full text-xs h-8 rounded-xl gap-1.5 shadow-sm"
                            >
                              <Play className="h-3 w-3" /> Accept Task
                            </Button>
                          )}

                          {(req.status === 'IN_PROGRESS' || req.status === 'ACCEPTED') && (
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => updateStatus(req.id, 'COMPLETED')}
                              className="w-full text-xs h-8 rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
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
