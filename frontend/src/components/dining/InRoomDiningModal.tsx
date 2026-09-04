'use client';

import React, { useState, useMemo } from 'react';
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
  ChevronRight 
} from 'lucide-react';
import { RESORT_DINING_CATALOG, MenuItem } from '@/lib/data/catalog';

interface InRoomDiningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitOrder: (orderSummary: string) => void;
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

export default function InRoomDiningModal({ isOpen, onClose, onSubmitOrder }: InRoomDiningModalProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [specialNotes, setSpecialNotes] = useState<string>('');

  const filteredItems = useMemo(() => {
    return RESORT_DINING_CATALOG.filter((item) => {
      const matchesCategory = activeCategory === 'all' || item.categoryKey === activeCategory;
      const matchesSearch = searchQuery.trim() === '' || 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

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
    const list: Array<{ item: MenuItem; qty: number }> = [];

    Object.entries(cart).forEach(([id, qty]) => {
      const item = RESORT_DINING_CATALOG.find((m) => m.id === id);
      if (item && qty > 0) {
        itemsCount += qty;
        priceSum += item.price * qty;
        list.push({ item, qty });
      }
    });

    return { totalItems: itemsCount, totalPrice: priceSum, cartItemsList: list };
  }, [cart]);

  const handleOrderSubmit = () => {
    if (cartItemsList.length === 0) return;

    const summaryParts = cartItemsList.map(
      ({ item, qty }) => `${qty}x ${item.name} (₹${item.price * qty})`
    );

    let summaryText = `I would like to order from In-Room Dining:\n` + summaryParts.map((p) => `- ${p}`).join('\n');
    summaryText += `\nTotal: ₹${totalPrice}`;
    if (specialNotes.trim()) {
      summaryText += `\nSpecial Instructions: ${specialNotes.trim()}`;
    }

    onSubmitOrder(summaryText);
    setCart({});
    setSpecialNotes('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-3 sm:p-6 transition-all duration-300 animate-in fade-in">
      <div className="relative w-full max-w-5xl h-[90vh] flex flex-col bg-[#F2EFE9] border border-white rounded-3xl shadow-2xl overflow-hidden font-sans">
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-200 bg-white flex items-center justify-between shadow-sm z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#F2EFE9] text-primary flex items-center justify-center shadow-inner">
              <Utensils className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 font-display tracking-tight">
                Resort In-Room Dining & Bar Menu
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 font-medium">
                Fresh gourmet dining & bar selections delivered directly to your room (Prices in ₹ INR)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 rounded-2xl bg-[#F2EFE9] text-gray-500 hover:text-gray-900 hover:bg-gray-200 transition-colors shadow-inner"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="p-4 bg-white border-b border-gray-200 space-y-4 shadow-sm z-10">
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Malai Paneer, Tandoori Prawns, Butter Chicken, Cocktails, Tiramisu..."
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F2EFE9] border-none text-gray-900 placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-inner font-medium"
            />
          </div>

          {/* Category Chips Horizontal Scroll */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                    isActive
                      ? 'bg-primary text-white shadow-[0_4px_14px_rgba(212,175,55,0.3)]'
                      : 'bg-white text-gray-600 hover:bg-[#F2EFE9] border border-gray-200 shadow-sm'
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
          {filteredItems.map((item) => {
            const qty = cart[item.id] || 0;
            return (
              <div
                key={item.id}
                className="p-5 rounded-3xl bg-white border border-gray-100 shadow-soft hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex w-4 h-4 rounded-md border ${
                          item.isVeg
                            ? 'border-green-600 bg-green-50 text-green-700'
                            : 'border-red-600 bg-red-50 text-red-700'
                        } items-center justify-center text-[10px] font-black`}
                      >
                        ●
                      </span>
                      <h3 className="font-bold text-gray-900 text-sm sm:text-base font-display">
                        {item.name}
                      </h3>
                    </div>
                    <span className="font-extrabold text-primary text-base whitespace-nowrap">
                      ₹{item.price}
                    </span>
                  </div>

                  <p className="text-xs text-gray-500 font-medium leading-relaxed mb-4">
                    {item.description}
                  </p>
                </div>

                {/* Card Bottom Controls */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    {item.category}
                  </span>

                  {qty === 0 ? (
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="px-4 py-2 rounded-full bg-white border border-primary text-primary font-bold text-xs hover:bg-primary hover:text-white transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                      Add to Order
                    </button>
                  ) : (
                    <div className="flex items-center gap-4 bg-primary text-white rounded-full px-4 py-1.5 font-bold text-sm shadow-[0_4px_14px_rgba(212,175,55,0.3)]">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="hover:scale-110 transition-transform active:scale-95"
                      >
                        <Minus className="h-4 w-4" strokeWidth={2.5} />
                      </button>
                      <span className="w-4 text-center">{qty}</span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="hover:scale-110 transition-transform active:scale-95"
                      >
                        <Plus className="h-4 w-4" strokeWidth={2.5} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Cart Bar */}
        {totalItems > 0 && (
          <div className="p-4 bg-white border-t border-gray-200 shadow-[0_-10px_40px_rgba(0,0,0,0.05)] flex flex-col sm:flex-row items-center justify-between gap-4 animate-in slide-in-from-bottom z-10">
            <div className="flex-1 w-full space-y-2">
              <div className="flex items-center justify-between sm:justify-start sm:gap-6 px-1">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                  <ShoppingBag className="h-4 w-4 text-primary" strokeWidth={2.5} />
                  {totalItems} item(s) selected
                </span>
                <span className="text-lg font-extrabold text-primary font-display">
                  Total: ₹{totalPrice}
                </span>
              </div>
              <input
                type="text"
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                placeholder="Add special instructions (e.g., less spicy, extra ice)..."
                className="w-full px-4 py-2.5 rounded-full bg-[#F2EFE9] border-none text-gray-900 placeholder-gray-500 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary shadow-inner"
              />
            </div>

            <button
              onClick={handleOrderSubmit}
              className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(212,175,55,0.3)] transition-transform active:scale-95 whitespace-nowrap h-12"
            >
              Submit Order
              <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
