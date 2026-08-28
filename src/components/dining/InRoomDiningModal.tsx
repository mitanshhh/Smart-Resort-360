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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-6 transition-all duration-300 animate-in fade-in">
      <div className="relative w-full max-w-5xl h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden font-sans">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-emerald-950/20 via-slate-900 to-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <Utensils className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Resort In-Room Dining & Bar Menu
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Fresh gourmet dining & bar selections delivered directly to Room 101 (Prices in ₹ INR)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Malai Paneer, Tandoori Prawns, Butter Chicken, Cocktails, Tiramisu..."
              className="w-full pl-11 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Category Chips Horizontal Scroll */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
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
                className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block w-3.5 h-3.5 rounded-sm border ${
                          item.isVeg
                            ? 'border-emerald-600 bg-emerald-100 text-emerald-700'
                            : 'border-red-600 bg-red-100 text-red-700'
                        } flex items-center justify-center text-[8px] font-bold`}
                      >
                        ●
                      </span>
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base">
                        {item.name}
                      </h3>
                    </div>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-base whitespace-nowrap">
                      ₹{item.price}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                    {item.description}
                  </p>
                </div>

                {/* Card Bottom Controls */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700/40">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    {item.category}
                  </span>

                  {qty === 0 ? (
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="px-4 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-xs hover:bg-emerald-600 hover:text-white transition-all flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to Order
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 bg-emerald-600 text-white rounded-xl px-3 py-1 font-bold text-xs shadow-md shadow-emerald-600/20">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="hover:opacity-80 transition-opacity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-4 text-center">{qty}</span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="hover:opacity-80 transition-opacity"
                      >
                        <Plus className="h-3.5 w-3.5" />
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
          <div className="p-4 bg-slate-900 border-t border-slate-800 text-white flex flex-col sm:flex-row items-center justify-between gap-4 animate-in slide-in-from-bottom">
            <div className="flex-1 w-full space-y-1">
              <div className="flex items-center justify-between sm:justify-start sm:gap-6">
                <span className="text-xs font-medium text-slate-400 flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-emerald-400" />
                  {totalItems} item(s) selected
                </span>
                <span className="text-lg font-extrabold text-emerald-400">
                  Total: ₹{totalPrice}
                </span>
              </div>
              <input
                type="text"
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                placeholder="Add special instructions (e.g., less spicy, extra ice, no cutlery)..."
                className="w-full px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-400 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-400"
              />
            </div>

            <button
              onClick={handleOrderSubmit}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all whitespace-nowrap"
            >
              Submit Room Service Order
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
