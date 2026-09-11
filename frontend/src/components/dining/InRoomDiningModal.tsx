'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, 
  Search, 
  Plus, 
  Minus, 
  ShoppingBag, 
  Utensils, 
  Wine, 
  Coffee, 
  Sparkles, 
  Flame, 
  Leaf, 
  Check, 
  ChevronRight,
  Scale,
  AlertCircle,
  Clock,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { RESORT_DINING_CATALOG, MenuItem as CatalogMenuItem } from '@/lib/data/catalog';

export interface DynamicMenuItem {
  id: string;
  name: string;
  categoryKey: string;
  categoryLabel?: string;
  category?: string;
  description: string;
  price: number;
  portionWeight?: string;
  dietaryType?: string;
  isVeg?: boolean;
  isSpicy?: boolean;
  allergens?: string[];
  ingredients?: string[];
  prepTimeMinutes?: number;
  imageUrl?: string;
}

interface InRoomDiningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitOrder?: (orderSummary: string) => void;
  roomCode?: string;
}

const CATEGORIES = [
  { key: 'all', label: 'All Items', icon: Utensils },
  { key: 'starters_veg', label: 'Starters (Veg)', icon: Leaf },
  { key: 'starters_nonveg', label: 'Starters (Non-Veg)', icon: Flame },
  { key: 'mains_veg', label: 'Main Course (Veg)', icon: Leaf },
  { key: 'mains_nonveg', label: 'Main Course (Non-Veg)', icon: Flame },
  { key: 'breads_rice', label: 'Breads & Rice', icon: Utensils },
  { key: 'pizzas', label: 'Pizzas (12" Thin)', icon: Sparkles },
  { key: 'pastas', label: 'Pastas', icon: Utensils },
  { key: 'desserts', label: 'Desserts', icon: Sparkles },
  { key: 'soft_beverages', label: 'Beverages (Soft)', icon: Coffee },
  { key: 'bar_cocktails', label: 'Bar & Cocktails', icon: Wine },
];

export default function InRoomDiningModal({ 
  isOpen, 
  onClose, 
  onSubmitOrder,
  roomCode 
}: InRoomDiningModalProps) {
  const [menuItems, setMenuItems] = useState<DynamicMenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [specialNotes, setSpecialNotes] = useState<string>('');

  const [submittingOrder, setSubmittingOrder] = useState<boolean>(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderConfirmation, setOrderConfirmation] = useState<{
    id: string;
    roomNumber: string;
    totalPrice: number;
    estimatedDelivery: string;
    itemCount: number;
  } | null>(null);

  // Fetch live menu with portion weights and allergens
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    const fetchMenu = async () => {
      setLoadingMenu(true);
      try {
        const res = await fetch('/api/guest/dining/menu');
        const data = await res.json();
        if (isMounted && res.ok && data.success && Array.isArray(data.items) && data.items.length > 0) {
          setMenuItems(data.items.map((it: any) => ({
            ...it,
            category: it.categoryLabel || it.categoryKey,
            isVeg: it.dietaryType ? (it.dietaryType === 'VEG' || it.dietaryType === 'VEGAN') : it.isVeg
          })));
        } else if (isMounted) {
          // Fallback to static catalog with defaults
          setMenuItems(RESORT_DINING_CATALOG.map(item => ({
            ...item,
            portionWeight: item.categoryKey.includes('starters') ? '280g' : item.categoryKey.includes('mains') ? '400g' : 'Standard',
            allergens: item.categoryKey.includes('pizzas') || item.categoryKey.includes('pastas') ? ['Gluten', 'Dairy'] : item.isVeg ? ['Dairy'] : ['Fish', 'Dairy'],
            dietaryType: item.isVeg ? 'VEG' : 'NON_VEG'
          })));
        }
      } catch (err) {
        console.error('Error fetching dynamic menu:', err);
        if (isMounted) {
          setMenuItems(RESORT_DINING_CATALOG.map(item => ({
            ...item,
            portionWeight: 'Standard',
            allergens: [],
            dietaryType: item.isVeg ? 'VEG' : 'NON_VEG'
          })));
        }
      } finally {
        if (isMounted) setLoadingMenu(false);
      }
    };
    fetchMenu();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCategory = activeCategory === 'all' || item.categoryKey === activeCategory;
      const matchesSearch = searchQuery.trim() === '' || 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.allergens && item.allergens.some(a => a.toLowerCase().includes(searchQuery.toLowerCase())));
      return matchesCategory && matchesSearch;
    });
  }, [menuItems, activeCategory, searchQuery]);

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prev) => {
      const current = prev[itemId] || 0;
      const updated = Math.max(0, current + delta);
      const newCart = { ...prev };
      if (updated === 0) {
        delete newCart[itemId];
      } else {
        newCart[itemId] = updated;
      }
      return newCart;
    });
  };

  const { totalItems, totalPrice, cartItemsList } = useMemo(() => {
    let itemsCount = 0;
    let priceSum = 0;
    const list: Array<{ item: DynamicMenuItem; qty: number }> = [];

    Object.entries(cart).forEach(([id, qty]) => {
      const item = menuItems.find((m) => m.id === id);
      if (item && qty > 0) {
        itemsCount += qty;
        priceSum += item.price * qty;
        list.push({ item, qty });
      }
    });

    return { totalItems: itemsCount, totalPrice: priceSum, cartItemsList: list };
  }, [cart, menuItems]);

  const handleOrderSubmit = async () => {
    if (cartItemsList.length === 0) return;
    setSubmittingOrder(true);
    setOrderError(null);

    const payload = {
      roomCode: roomCode || (typeof window !== 'undefined' ? localStorage.getItem('smartresort_room_code') || '101' : '101'),
      items: cartItemsList.map(({ item, qty }) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: qty,
        portionWeight: item.portionWeight || 'Standard',
        allergens: item.allergens || [],
        specialRequests: specialNotes || undefined
      })),
      specialNotes: specialNotes.trim() || undefined
    };

    try {
      const res = await fetch('/api/guest/dining/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      let data;
      try {
        data = await res.json();
      } catch (parseErr) {
        console.error('Failed to parse response as JSON:', parseErr);
        setOrderError(`Server error (Status ${res.status}). The resort backend may be temporarily unavailable.`);
        setSubmittingOrder(false);
        return;
      }

      if (res.ok && data.success && data.order) {
        setOrderConfirmation({
          id: data.order.id,
          roomNumber: data.order.roomNumber || 'Your Suite',
          totalPrice: data.order.totalPrice || totalPrice,
          estimatedDelivery: data.order.estimatedDelivery || '25-35 mins',
          itemCount: data.order.itemCount || totalItems
        });

        if (onSubmitOrder) {
          const itemsText = cartItemsList.map(({ item, qty }) => `${qty}x ${item.name}`).join(', ');
          const orderSummary = `Order placed from In-Room Dining Menu: ${itemsText} (Total: ₹${totalPrice.toLocaleString()})`;
          onSubmitOrder(orderSummary);
        }

        setCart({});
        setSpecialNotes('');
      } else {
        const errorDetail = data.detail 
          ? (Array.isArray(data.detail) ? JSON.stringify(data.detail) : String(data.detail))
          : 'Could not dispatch order to kitchen. Please try again or call front desk.';
        setOrderError(errorDetail);
      }
    } catch (err: any) {
      console.error('Error placing dining order:', err);
      setOrderError('Network error while placing dining order. Please check connection.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleClose = () => {
    setOrderConfirmation(null);
    setOrderError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-3 sm:p-6 transition-all duration-300 animate-in fade-in font-sans">
      <div className="relative w-full max-w-5xl h-[90vh] flex flex-col bg-[#FAF8F5] border border-[#E5E1D8] rounded-3xl shadow-2xl overflow-hidden font-sans">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E5E1D8] bg-white flex items-center justify-between shadow-sm z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#FDF7E8] text-[#C89B3C] flex items-center justify-center border border-[#F2EFE9]">
              <Utensils className="h-6 w-6" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#14213D] font-display tracking-tight">
                Resort In-Room Dining &amp; Bar Menu
              </h2>
              <p className="text-xs sm:text-sm text-[#737E93] font-medium">
                Fresh gourmet dining dispatched directly to Chef &amp; Kitchen (Prices in ₹ INR)
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2.5 rounded-2xl bg-[#F2EFE9] text-gray-500 hover:text-gray-900 hover:bg-gray-200 transition-colors shadow-inner"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="p-4 bg-white border-b border-[#E5E1D8] space-y-4 shadow-sm z-10">
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, ingredients, or allergens (e.g. Truffle, Paneer, Gluten-Free)..."
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#FAF8F5] border border-[#E5E1D8] text-gray-900 placeholder-gray-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C] transition-all"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                    isActive
                      ? 'bg-[#14213D] text-[#C89B3C] shadow-[0_4px_14px_rgba(20,33,61,0.2)]'
                      : 'bg-white text-gray-600 hover:bg-[#FAF8F5] border border-[#E5E1D8] shadow-sm'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={isActive ? 2.5 : 2} />
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu Items Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {loadingMenu ? (
            <div className="col-span-full py-20 text-center flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
              <p className="text-sm font-medium text-gray-500">Loading Chef&apos;s culinary menu &amp; daily specials...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="col-span-full py-16 text-center text-gray-500">
              <Utensils className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="font-bold text-gray-700">No dishes match your selection</p>
              <p className="text-xs text-gray-400 mt-1">Try another category or clear the search query</p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const qty = cart[item.id] || 0;
              const isVeg = item.dietaryType === 'VEG' || item.dietaryType === 'VEGAN' || item.isVeg;
              return (
                <div
                  key={item.id}
                  className="p-5 rounded-3xl bg-white border border-[#E5E1D8] shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Header: Dietary Dot + Name + Price */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex w-4 h-4 rounded-md border ${
                            isVeg
                              ? 'border-green-600 bg-green-50 text-green-700'
                              : 'border-red-600 bg-red-50 text-red-700'
                          } items-center justify-center text-[10px] font-black shrink-0`}
                        >
                          ●
                        </span>
                        <div>
                          <h3 className="font-bold text-[#14213D] text-sm sm:text-base font-display">
                            {item.name}
                          </h3>
                        </div>
                      </div>
                      <span className="font-extrabold text-[#C89B3C] text-base whitespace-nowrap">
                        ₹{item.price.toLocaleString()}
                      </span>
                    </div>

                    {/* Weight & Dietary Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-2">
                      {item.portionWeight && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E5E1D8] text-[11px] font-bold text-gray-600">
                          <Scale className="h-3 w-3 text-[#C89B3C]" />
                          {item.portionWeight}
                        </span>
                      )}
                      {item.prepTimeMinutes && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E5E1D8] text-[11px] font-medium text-gray-500">
                          <Clock className="h-3 w-3 text-gray-400" />
                          {item.prepTimeMinutes}m prep
                        </span>
                      )}
                      {item.dietaryType && (
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase ${
                          item.dietaryType === 'VEGAN'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : item.dietaryType === 'GLUTEN_FREE'
                            ? 'bg-sky-50 text-sky-700 border border-sky-200'
                            : isVeg
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          {item.dietaryType}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-gray-600 font-medium leading-relaxed mb-3">
                      {item.description}
                    </p>

                    {/* Allergens Notice */}
                    {item.allergens && item.allergens.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-700 bg-amber-50/80 border border-amber-200/60 rounded-xl px-2.5 py-1 mb-3">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>Allergens: <strong>{item.allergens.join(', ')}</strong></span>
                      </div>
                    )}
                  </div>

                  {/* Card Bottom Controls */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 mt-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      {item.categoryLabel || item.category || 'Specialty'}
                    </span>

                    {qty === 0 ? (
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="px-4 py-2 rounded-full bg-white border border-[#C89B3C] text-[#C89B3C] font-bold text-xs hover:bg-[#C89B3C] hover:text-white transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                        Add to Order
                      </button>
                    ) : (
                      <div className="flex items-center gap-4 bg-[#14213D] text-[#C89B3C] rounded-full px-4 py-1.5 font-bold text-sm shadow-[0_4px_14px_rgba(20,33,61,0.2)]">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="hover:scale-110 transition-transform active:scale-95 text-white"
                        >
                          <Minus className="h-4 w-4" strokeWidth={2.5} />
                        </button>
                        <span className="w-4 text-center text-white">{qty}</span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="hover:scale-110 transition-transform active:scale-95 text-white"
                        >
                          <Plus className="h-4 w-4" strokeWidth={2.5} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Cart Bar */}
        {totalItems > 0 && !orderConfirmation && (
          <div className="p-4 bg-white border-t border-[#E5E1D8] shadow-[0_-10px_40px_rgba(0,0,0,0.05)] flex flex-col sm:flex-row items-center justify-between gap-4 animate-in slide-in-from-bottom z-10">
            <div className="flex-1 w-full space-y-2">
              <div className="flex items-center justify-between sm:justify-start sm:gap-6 px-1">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                  <ShoppingBag className="h-4 w-4 text-[#C89B3C]" strokeWidth={2.5} />
                  {totalItems} item(s) selected
                </span>
                <span className="text-lg font-extrabold text-[#14213D] font-display">
                  Total: ₹{totalPrice.toLocaleString()}
                </span>
              </div>
              <p className="text-[10px] text-gray-400 font-medium px-1 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Orders are acknowledged within 5 minutes.
              </p>
              <input
                type="text"
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                placeholder="Chef instructions (e.g. less spicy, no onions, extra ice)..."
                className="w-full px-4 py-2.5 rounded-full bg-[#FAF8F5] border border-[#E5E1D8] text-gray-900 placeholder-gray-500 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
              />
              {orderError && (
                <p className="text-xs font-medium text-red-600 px-1">{orderError}</p>
              )}
            </div>

            <button
              onClick={handleOrderSubmit}
              disabled={submittingOrder}
              className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#14213D] hover:bg-[#1f315a] text-[#C89B3C] font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 whitespace-nowrap h-12"
            >
              {submittingOrder ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#C89B3C]" />
                  Dispatching to Kitchen...
                </>
              ) : (
                <>
                  Send Order to Chef
                  <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                </>
              )}
            </button>
          </div>
        )}

        {/* In-Modal Confirmation Screen */}
        {orderConfirmation && (
          <div className="absolute inset-0 bg-[#14213D]/95 backdrop-blur-md flex items-center justify-center p-6 z-30 animate-in fade-in text-white">
            <div className="max-w-md w-full bg-white text-[#14213D] rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E5E1D8] text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-green-50 border border-green-200 text-green-600 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div>
                <h3 className="text-2xl font-bold font-display text-[#14213D]">
                  Order Placed with Chef!
                </h3>
                <p className="text-xs text-[#737E93] mt-1 font-medium">
                  Your meal request was dispatched directly to the culinary dispatch board.
                </p>
              </div>

              <div className="bg-[#FAF8F5] rounded-2xl p-4 border border-[#E5E1D8] text-left space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Order ID:</span>
                  <span className="font-mono font-bold text-[#14213D]">#{orderConfirmation.id.slice(0, 8).toUpperCase()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Delivering To:</span>
                  <span className="font-bold text-[#14213D]">Room #{orderConfirmation.roomNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Charged:</span>
                  <span className="font-extrabold text-[#C89B3C]">₹{orderConfirmation.totalPrice.toLocaleString()} (Billed to Folio)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Estimated Delivery:</span>
                  <span className="font-bold text-green-700">{orderConfirmation.estimatedDelivery}</span>
                </div>
              </div>

              <button
                onClick={handleClose}
                className="w-full py-3.5 rounded-full bg-[#14213D] hover:bg-[#1f315a] text-[#C89B3C] font-bold text-sm shadow-md transition-transform active:scale-95"
              >
                Back to Resort Hub
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
