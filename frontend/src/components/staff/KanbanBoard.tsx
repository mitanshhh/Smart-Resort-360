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
  Shield,
  Scale,
  Utensils
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, timeAgo } from '@/lib/utils/utils';
import type { ServiceRequestItem } from '@/types';

function parseDiningTicket(req: ServiceRequestItem) {
  const meta = req.metadata || {};
  let items: Array<{
    qty: string;
    name: string;
    price?: string;
    portionWeight?: string;
    allergens?: string[];
  }> = [];

  // 1. From structured metadata.items
  if (meta.items && Array.isArray(meta.items) && meta.items.length > 0) {
    items = meta.items.map((it: any) => ({
      qty: `${it.quantity || 1}x`,
      name: it.name,
      price: it.price ? `₹${Number(it.price * (it.quantity || 1)).toLocaleString()}` : undefined,
      portionWeight: it.portionWeight,
      allergens: it.allergens || [],
    }));
  } else {
    // 2. Regex parsing from description lines
    const lines = (req.description || '').split('\n').map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      if (line.startsWith('-')) {
        const clean = line.replace(/^-\s*/, '');
        const match = clean.match(/^(\d+x?)\s+([^(₹[\n]+)(?:\(₹?\s*([0-9,.]+)\))?(?:\s*\[([^\]]+)\])?/i);
        if (match) {
          items.push({
            qty: match[1].includes('x') ? match[1] : `${match[1]}x`,
            name: match[2].trim(),
            price: match[3] ? `₹${match[3]}` : undefined,
            portionWeight: match[4] ? match[4].trim() : undefined,
          });
        } else {
          items.push({ qty: '1x', name: clean });
        }
      }
    }
  }

  // Extract special instructions
  let specialNotes = meta.specialNotes || '';
  if (!specialNotes) {
    const noteMatch = (req.description || '').match(/Special Instructions:\s*(.*?)(?:\n|Guest:|$)/is);
    if (noteMatch && noteMatch[1]) specialNotes = noteMatch[1].trim();
  }

  // Extract total price
  let totalPrice = meta.totalPrice ? `₹${Number(meta.totalPrice).toLocaleString()}` : '';
  if (!totalPrice) {
    const totalMatch = (req.description || '').match(/Total:\s*(₹?[0-9,.]+)/i);
    if (totalMatch && totalMatch[1]) totalPrice = totalMatch[1].trim();
  }

  return { items, specialNotes, totalPrice };
}

interface KanbanProps {
  initialRequests?: ServiceRequestItem[];
  userDepartment?: string;
}

export function KanbanBoard({ initialRequests = [], userDepartment = 'ROOM_SERVICE' }: KanbanProps) {
  const [requests, setRequests] = React.useState<ServiceRequestItem[]>(initialRequests);
  const [currentUser, setCurrentUser] = React.useState<any>(null);
  const [selectedDept, setSelectedDept] = React.useState<string>(userDepartment || 'ROOM_SERVICE');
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
          else if (u.role === 'RESTAURANT' || u.email?.includes('chef') || u.department?.toLowerCase().includes('culinary')) {
            setSelectedDept('ROOM_SERVICE');
          }
          else if (u.role === 'FRONT_DESK') setSelectedDept('RECEPTION');
          else if (userDepartment) {
            setSelectedDept(userDepartment);
          }
          else {
            setSelectedDept('ROOM_SERVICE');
          }
        }
      })
      .catch(() => {});
  }, [userDepartment]);

  const isChefUser = currentUser?.role === 'RESTAURANT' || 
    currentUser?.email?.includes('chef') || 
    currentUser?.department?.toLowerCase().includes('culinary');

  const isAdminOrManager = (currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'MANAGER') && !isChefUser;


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

  const isCulinaryView = selectedDept === 'ROOM_SERVICE' || currentUser?.role === 'RESTAURANT';

  const columns = [
    { 
      id: 'PENDING', 
      title: isCulinaryView ? 'Incoming Orders (Pending)' : 'Pending Dispatch', 
      color: 'border-[#FDEBC8] bg-[#FFF9F0]' 
    },
    { 
      id: 'IN_PROGRESS', 
      title: isCulinaryView ? 'Cooking in Kitchen' : 'In Progress / Accepted', 
      color: 'border-[#D0E2FF] bg-[#F0F5FF]' 
    },
    { 
      id: 'COMPLETED', 
      title: isCulinaryView ? 'Prepared & Delivered' : 'Completed', 
      color: 'border-[#C8E6C9] bg-[#F0FFF4]' 
    },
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
        </div>


        {/* Strict RBAC: Only Restaurant, Chef, Kitchen or Admin roles can request kitchen stock */}
        {(['RESTAURANT', 'CHEF', 'KITCHEN', 'EXECUTIVE_CHEF', 'ADMIN', 'SUPER_ADMIN'].includes((currentUser?.role || '').toUpperCase()) || 
          ['RESTAURANT', 'KITCHEN', 'FOOD_BEVERAGE'].includes((selectedDept || '').toUpperCase())) && (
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
        )}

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
                  colRequests.map((req) => {
                    const roomNum = req.roomNumber || (req as any).room?.number || req.metadata?.roomNumber || '101';
                    const guestName = req.guestName || (req as any).guest?.name || req.metadata?.guestName || 'Resort Guest';
                    const isDiningOrder = req.type === 'ROOM_SERVICE';
                    const diningData = isDiningOrder ? parseDiningTicket(req) : null;

                    return (
                      <Card key={req.id} className={cn('border rounded-2xl transition-all hover:shadow-md shadow-sm', col.color)}>
                        <CardContent className="p-4 space-y-3">
                          {/* Header: Room & Priority */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center border border-[#E5E1D8] shadow-sm shrink-0">
                                {getIcon(req.type)}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-extrabold text-[#14213D] text-sm tracking-tight">
                                    Room #{roomNum}
                                  </span>
                                  {isDiningOrder && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-black uppercase">
                                      DINING
                                    </span>
                                  )}
                                  {req.type === 'TRANSPORT' && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-900 border border-sky-300 text-[9px] font-black uppercase">
                                      TRANSPORT
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] font-medium text-gray-500 block leading-tight">
                                  {guestName}
                                </span>
                              </div>
                            </div>
                            {getPriorityBadge(req.priority)}
                          </div>

                          {/* Body: Kitchen Order Ticket vs Standard Issue */}
                          {isDiningOrder && diningData ? (
                            <div className="space-y-2.5 bg-[#FAF8F5] p-3 rounded-2xl border border-[#E5E1D8]">
                              {/* KOT Header */}
                              <div className="flex items-center justify-between border-b border-amber-200/60 pb-1.5">
                                <span className="text-[10px] uppercase tracking-wider font-extrabold text-[#C89B3C] flex items-center gap-1">
                                  <UtensilsCrossed className="h-3 w-3" />
                                  Kitchen Order Ticket
                                </span>
                                <span className="text-[10px] font-bold text-gray-600 bg-white px-2 py-0.5 rounded-full border border-gray-200">
                                  {diningData.items.length} item{diningData.items.length !== 1 ? 's' : ''}
                                </span>
                              </div>

                              {/* Itemized Dish List */}
                              <div className="space-y-1.5">
                                {diningData.items.length > 0 ? (
                                  diningData.items.map((dish, idx) => (
                                    <div key={idx} className="p-2.5 rounded-xl bg-white border border-[#E5E1D8] shadow-xs flex items-start justify-between gap-2">
                                      <div className="flex items-start gap-2">
                                        <span className="w-6 h-6 rounded-lg bg-[#14213D] text-[#C89B3C] font-black text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                                          {dish.qty}
                                        </span>
                                        <div>
                                          <h5 className="font-bold text-xs text-[#14213D] leading-snug">
                                            {dish.name}
                                          </h5>
                                          <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                            {dish.portionWeight && (
                                              <span className="text-[10px] font-bold text-gray-600 bg-[#FAF8F5] border border-[#E5E1D8] px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                                <Scale className="h-2.5 w-2.5 text-[#C89B3C]" />
                                                {dish.portionWeight}
                                              </span>
                                            )}
                                            {dish.allergens && dish.allergens.length > 0 && (
                                              <span className="text-[9px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                                <AlertCircle className="h-2.5 w-2.5 text-amber-600" />
                                                {dish.allergens.join(', ')}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                      {dish.price && (
                                        <span className="text-xs font-extrabold text-[#C89B3C] shrink-0 pt-0.5">
                                          {dish.price}
                                        </span>
                                      )}
                                    </div>
                                  ))
                                ) : (
                                  <p className="text-xs text-gray-700 whitespace-pre-line p-2.5 rounded-xl bg-white border border-[#E5E1D8]">
                                    {req.description}
                                  </p>
                                )}
                              </div>

                              {/* Special Instructions Callout */}
                              {diningData.specialNotes && (
                                <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs">
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block mb-0.5 flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3 text-amber-600 shrink-0" />
                                    Chef Instructions / Dietary Request:
                                  </span>
                                  <p className="font-medium italic text-[11px] leading-relaxed">&quot;{diningData.specialNotes}&quot;</p>
                                </div>
                              )}

                              {/* Total Price Bar */}
                              {diningData.totalPrice && (
                                <div className="flex items-center justify-between text-xs px-1 pt-1 border-t border-dashed border-gray-200 font-medium">
                                  <span className="text-gray-500">Order Total (Billed to Room):</span>
                                  <span className="font-extrabold text-sm text-[#14213D]">{diningData.totalPrice}</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="p-3 rounded-xl bg-white border border-[#E5E1D8] shadow-sm">
                              <span className="text-[9px] uppercase tracking-wider font-bold text-[#647084] block mb-1">Issue / Task:</span>
                              <p className="text-[13px] text-[#14213D] font-bold leading-snug whitespace-pre-line">
                                {req.description}
                              </p>
                            </div>
                          )}

                          {/* Footer: Guest & Time */}
                          <div className="flex items-center justify-between pt-1 text-[11px] text-[#647084] font-medium border-t border-gray-100/80">
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3 text-gray-400" />
                              {guestName}
                            </span>
                            <span className="flex items-center gap-1 font-mono text-gray-400">
                              <Clock className="h-3 w-3" />
                              {timeAgo(req.createdAt)}
                            </span>
                          </div>

                          {/* Action Buttons */}
                          <div className="pt-1 flex gap-2">
                            {req.status === 'PENDING' && (
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => updateStatus(req.id, 'IN_PROGRESS')}
                                className={cn(
                                  'w-full text-xs font-bold h-10 rounded-xl gap-2 shadow-md transition-all active:scale-98',
                                  isDiningOrder
                                    ? 'bg-[#14213D] hover:bg-[#1f315a] text-[#C89B3C] border border-[#C89B3C]/40 shadow-[#14213D]/20'
                                    : 'bg-[#C89B3C] hover:bg-[#B3872F] text-white border-none'
                                )}
                              >
                                <Play className="h-3.5 w-3.5 fill-current" />
                                {isDiningOrder ? 'Accept Order & Start Cooking' : 'Accept Task'}
                              </Button>
                            )}

                            {(req.status === 'IN_PROGRESS' || req.status === 'ACCEPTED') && (
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => updateStatus(req.id, 'COMPLETED')}
                                className={cn(
                                  'w-full text-xs font-bold h-10 rounded-xl gap-2 shadow-md transition-all active:scale-98',
                                  isDiningOrder
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 border-none'
                                    : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-[#2563EB]/20 border-none'
                                )}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                {isDiningOrder ? 'Mark Prepared & Dispatched' : 'Mark Completed'}
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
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
