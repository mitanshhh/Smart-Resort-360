'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Utensils, 
  Plus, 
  Edit3, 
  Trash2, 
  Scale, 
  AlertCircle, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Clock3, 
  Search, 
  Sparkles, 
  ChevronRight, 
  Loader2, 
  Flame, 
  Leaf, 
  History, 
  Check, 
  X,
  FileText
} from 'lucide-react';

interface MenuItemData {
  id: string;
  name: string;
  categoryKey: string;
  categoryLabel?: string;
  description: string;
  price: number;
  portionWeight: string;
  dietaryType: string;
  isSpicy: boolean;
  allergens: string[];
  ingredients: string[];
  prepTimeMinutes: number;
  isAvailable: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface MenuProposal {
  id: string;
  action: 'ADD' | 'UPDATE' | 'DELETE';
  menuItemId?: string;
  originalItemName?: string;
  proposedData: any;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  submittedByName?: string;
  submittedNotes?: string;
  adminNotes?: string;
  createdAt?: string;
  reviewedAt?: string;
}

const ALLERGEN_OPTIONS = [
  'Dairy', 'Gluten', 'Peanuts', 'Tree Nuts', 'Shellfish', 
  'Fish', 'Soy', 'Eggs', 'Sesame', 'Mustard', 'Celery'
];

const CATEGORY_OPTIONS = [
  { key: 'starters_veg', label: 'Starters (Veg)' },
  { key: 'starters_nonveg', label: 'Starters (Non-Veg)' },
  { key: 'mains_veg', label: 'Main Course (Veg)' },
  { key: 'mains_nonveg', label: 'Main Course (Non-Veg)' },
  { key: 'breads_rice', label: 'Breads & Rice' },
  { key: 'pizzas', label: 'Pizzas (12" Thin)' },
  { key: 'pastas', label: 'Pastas' },
  { key: 'desserts', label: 'Desserts' },
  { key: 'soft_beverages', label: 'Beverages (Soft)' },
  { key: 'bar_cocktails', label: 'Bar & Cocktails' },
];

export function ChefMenuManager() {
  const [activeTab, setActiveTab] = useState<'menu' | 'proposals'>('menu');
  const [menuItems, setMenuItems] = useState<MenuItemData[]>([]);
  const [proposals, setProposals] = useState<MenuProposal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<'ADD' | 'UPDATE' | 'DELETE'>('ADD');
  const [selectedItem, setSelectedItem] = useState<MenuItemData | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form Fields
  const [formData, setFormData] = useState({
    name: '',
    categoryKey: 'mains_veg',
    categoryLabel: 'Main Course (Veg)',
    price: 450,
    portionWeight: '350g',
    dietaryType: 'VEG',
    isSpicy: false,
    allergens: [] as string[],
    ingredientsText: '',
    prepTimeMinutes: 20,
    description: '',
    chefNotes: ''
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [menuRes, propRes] = await Promise.all([
        fetch('/api/chef/menu'),
        fetch('/api/chef/proposals')
      ]);
      const menuData = await menuRes.json();
      const propData = await propRes.json();
      if (menuRes.ok && menuData.success) {
        setMenuItems(menuData.items || []);
      }
      if (propRes.ok && propData.success) {
        setProposals(propData.proposals || []);
      }
    } catch (err) {
      console.error('Error fetching chef data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAddModal = () => {
    setModalMode('ADD');
    setSelectedItem(null);
    setFormData({
      name: '',
      categoryKey: 'mains_veg',
      categoryLabel: 'Main Course (Veg)',
      price: 450,
      portionWeight: '350g',
      dietaryType: 'VEG',
      isSpicy: false,
      allergens: ['Dairy'],
      ingredientsText: 'Cottage Cheese, Butter, Spices',
      prepTimeMinutes: 20,
      description: '',
      chefNotes: 'Seasonal addition recommendation by Executive Chef'
    });
    setFeedbackMsg(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: MenuItemData) => {
    setModalMode('UPDATE');
    setSelectedItem(item);
    setFormData({
      name: item.name,
      categoryKey: item.categoryKey,
      categoryLabel: item.categoryLabel || item.categoryKey,
      price: item.price,
      portionWeight: item.portionWeight || '300g',
      dietaryType: item.dietaryType || 'VEG',
      isSpicy: item.isSpicy || false,
      allergens: item.allergens || [],
      ingredientsText: (item.ingredients || []).join(', '),
      prepTimeMinutes: item.prepTimeMinutes || 20,
      description: item.description,
      chefNotes: `Updated portion and flavor profile for ${item.name}`
    });
    setFeedbackMsg(null);
    setIsModalOpen(true);
  };

  const openDeleteModal = (item: MenuItemData) => {
    setModalMode('DELETE');
    setSelectedItem(item);
    setFormData((prev) => ({
      ...prev,
      chefNotes: `Request removal of ${item.name} due to seasonal ingredient shortage.`
    }));
    setFeedbackMsg(null);
    setIsModalOpen(true);
  };

  const toggleAllergen = (allergen: string) => {
    setFormData((prev) => {
      const exists = prev.allergens.includes(allergen);
      return {
        ...prev,
        allergens: exists 
          ? prev.allergens.filter(a => a !== allergen) 
          : [...prev.allergens, allergen]
      };
    });
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedbackMsg(null);

    const ingredientsList = formData.ingredientsText
      .split(',')
      .map(i => i.trim())
      .filter(Boolean);

    const catObj = CATEGORY_OPTIONS.find(c => c.key === formData.categoryKey);
    const categoryLabel = catObj ? catObj.label : formData.categoryLabel;

    const proposedPayload = {
      action: modalMode,
      menuItemId: selectedItem?.id || undefined,
      submittedByName: 'Executive Chef',
      submittedNotes: formData.chefNotes,
      proposedData: modalMode === 'DELETE' ? { name: selectedItem?.name } : {
        name: formData.name,
        categoryKey: formData.categoryKey,
        categoryLabel: categoryLabel,
        description: formData.description,
        price: Number(formData.price),
        portionWeight: formData.portionWeight,
        dietaryType: formData.dietaryType,
        isSpicy: formData.isSpicy,
        allergens: formData.allergens,
        ingredients: ingredientsList,
        prepTimeMinutes: Number(formData.prepTimeMinutes),
        isAvailable: true
      }
    };

    try {
      const res = await fetch('/api/chef/menu/propose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(proposedPayload)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setFeedbackMsg({
          type: 'success',
          text: `Proposal submitted! Sent to Resort Admin for approval before publishing to guests.`
        });
        setTimeout(() => {
          setIsModalOpen(false);
          fetchData();
        }, 1200);
      } else {
        setFeedbackMsg({
          type: 'error',
          text: data.detail || 'Failed to submit proposal to Admin.'
        });
      }
    } catch (err: any) {
      console.error(err);
      setFeedbackMsg({ type: 'error', text: 'Network error submitting menu proposal.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdrawProposal = async (proposalId: string) => {
    if (!confirm('Are you sure you want to withdraw this proposal?')) return;
    try {
      const res = await fetch(`/api/chef/proposals/${proposalId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      const matchCat = selectedCategory === 'ALL' || item.categoryKey === selectedCategory;
      const matchQuery = !searchQuery.trim() || 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.portionWeight.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.allergens.some(a => a.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchQuery;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const pendingProposalsCount = useMemo(() => {
    return proposals.filter(p => p.status === 'PENDING').length;
  }, [proposals]);

  return (
    <div className="space-y-6 font-sans">
      {/* Top Header & Tab Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-[#E5E1D8] shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-[#FDF7E8] text-[#C89B3C] border border-[#F2EFE9]">
              <Utensils className="h-6 w-6" strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#14213D] font-display">
                Executive Chef Menu Studio
              </h2>
              <p className="text-xs text-[#737E93] font-medium">
                Manage dishes, weights, allergens &amp; submit additions/changes to Admin for approval
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setActiveTab('menu')}
            className={`px-4 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'menu'
                ? 'bg-[#14213D] text-[#C89B3C] shadow-sm'
                : 'bg-[#FAF8F5] text-gray-600 hover:bg-gray-100 border border-[#E5E1D8]'
            }`}
          >
            <Utensils className="h-4 w-4" />
            Active Menu ({menuItems.length})
          </button>

          <button
            onClick={() => setActiveTab('proposals')}
            className={`px-4 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'proposals'
                ? 'bg-[#14213D] text-[#C89B3C] shadow-sm'
                : 'bg-[#FAF8F5] text-gray-600 hover:bg-gray-100 border border-[#E5E1D8]'
            }`}
          >
            <History className="h-4 w-4" />
            Proposals &amp; Admin Status
            {pendingProposalsCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                {pendingProposalsCount}
              </span>
            )}
          </button>

          <button
            onClick={openAddModal}
            className="px-5 py-2.5 rounded-full bg-[#C89B3C] hover:bg-[#b58b34] text-white text-xs font-bold shadow-md shadow-[#C89B3C]/20 transition-all flex items-center gap-1.5 active:scale-95"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Propose New Dish
          </button>
        </div>
      </div>

      {/* Main Content: Active Menu vs Proposals Tracker */}
      {activeTab === 'menu' ? (
        <div className="space-y-4">
          {/* Filters & Search */}
          <div className="bg-white p-4 rounded-2xl border border-[#E5E1D8] shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish, weight, ingredient..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FAF8F5] border border-[#E5E1D8] text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 scrollbar-none">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  selectedCategory === 'ALL'
                    ? 'bg-[#14213D] text-white'
                    : 'bg-[#FAF8F5] text-gray-600 hover:bg-gray-100 border border-[#E5E1D8]'
                }`}
              >
                All Categories
              </button>
              {CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    selectedCategory === cat.key
                      ? 'bg-[#14213D] text-white'
                      : 'bg-[#FAF8F5] text-gray-600 hover:bg-gray-100 border border-[#E5E1D8]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dishes Grid */}
          {loading ? (
            <div className="py-20 text-center flex flex-col items-center justify-center gap-3 bg-white rounded-3xl border border-[#E5E1D8]">
              <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
              <p className="text-sm font-medium text-gray-500">Loading culinary dishes...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-3xl border border-[#E5E1D8] text-gray-500">
              <Utensils className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="font-bold text-gray-700">No dishes match current filter</p>
              <button
                onClick={openAddModal}
                className="mt-3 text-xs font-bold text-[#C89B3C] hover:underline"
              >
                + Propose a new dish in this category
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl p-5 border border-[#E5E1D8] shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Top row: Name & Price */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center text-[9px] font-bold ${
                              item.dietaryType === 'VEG' || item.dietaryType === 'VEGAN'
                                ? 'border-green-600 text-green-600 bg-green-50'
                                : 'border-red-600 text-red-600 bg-red-50'
                            }`}
                          >
                            ●
                          </span>
                          <h3 className="font-bold text-[#14213D] text-base font-display">
                            {item.name}
                          </h3>
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mt-0.5 block">
                          {item.categoryLabel || item.categoryKey}
                        </span>
                      </div>
                      <span className="text-base font-extrabold text-[#C89B3C] shrink-0">
                        ₹{item.price.toLocaleString()}
                      </span>
                    </div>

                    {/* Portions, Weights, Prep time */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E5E1D8] text-[11px] font-bold text-gray-700">
                        <Scale className="h-3 w-3 text-[#C89B3C]" />
                        {item.portionWeight || 'Standard Portion'}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E5E1D8] text-[11px] font-medium text-gray-500">
                        <Clock className="h-3 w-3 text-gray-400" />
                        {item.prepTimeMinutes || 20}m prep
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase ${
                        item.dietaryType === 'VEGAN'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : item.dietaryType === 'GLUTEN_FREE'
                          ? 'bg-sky-50 text-sky-700 border border-sky-200'
                          : item.dietaryType === 'VEG'
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {item.dietaryType}
                      </span>
                    </div>

                    <p className="text-xs text-gray-600 leading-relaxed mb-3">
                      {item.description}
                    </p>

                    {/* Key Ingredients */}
                    {item.ingredients && item.ingredients.length > 0 && (
                      <div className="mb-2.5 text-[11px] text-gray-500">
                        <span className="font-bold text-gray-700">Ingredients: </span>
                        {item.ingredients.join(', ')}
                      </div>
                    )}

                    {/* Allergens Warning */}
                    {item.allergens && item.allergens.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-700 bg-amber-50/80 border border-amber-200/60 rounded-xl px-2.5 py-1 mb-2">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>Contains Allergens: <strong>{item.allergens.join(', ')}</strong></span>
                      </div>
                    )}
                  </div>

                  {/* Actions: Edit & Remove Proposal */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2 mt-2">
                    <button
                      onClick={() => openEditModal(item)}
                      className="px-3 py-1.5 rounded-full bg-white hover:bg-gray-50 border border-gray-200 text-[#14213D] font-bold text-xs flex items-center gap-1 shadow-sm transition-all"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-[#C89B3C]" />
                      Edit Details
                    </button>
                    <button
                      onClick={() => openDeleteModal(item)}
                      className="px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 font-bold text-xs flex items-center gap-1 shadow-sm transition-all"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Request Removal
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Proposals History & Tracking Tab */
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E5E1D8] shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-[#14213D] font-display">
                Menu Proposals Sent to Resort Admin
              </h3>
              <p className="text-xs text-gray-500 font-medium">
                Admin accepts or rejects changes before they reflect on the guest in-room dining menu
              </p>
            </div>
            <button
              onClick={fetchData}
              className="px-3 py-1.5 rounded-full bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-bold text-gray-700 hover:bg-gray-100 flex items-center gap-1"
            >
              Refresh Status
            </button>
          </div>

          {proposals.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <FileText className="h-10 w-10 mx-auto text-gray-300 mb-2" />
              <p className="font-bold text-gray-700 text-sm">No proposals submitted yet</p>
              <p className="text-xs text-gray-400 mt-1">Use the &quot;Propose New Dish&quot; button to submit your first change.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {proposals.map((prop) => {
                const isPending = prop.status === 'PENDING';
                const isApproved = prop.status === 'APPROVED';
                const isRejected = prop.status === 'REJECTED';
                const pData = prop.proposedData || {};

                return (
                  <div
                    key={prop.id}
                    className="p-4 rounded-2xl border border-[#E5E1D8] bg-[#FAF8F5] flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white transition-all"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                            prop.action === 'ADD'
                              ? 'bg-emerald-100 text-emerald-800'
                              : prop.action === 'UPDATE'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {prop.action} DISH
                        </span>

                        <h4 className="text-sm font-bold text-[#14213D]">
                          {pData.name || prop.originalItemName || 'Menu Item'}
                        </h4>

                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isApproved
                              ? 'bg-green-100 text-green-800'
                              : isRejected
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800 animate-pulse'
                          }`}
                        >
                          {isApproved ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Live for Guests
                            </>
                          ) : isRejected ? (
                            <>
                              <XCircle className="h-3 w-3" /> Rejected by Admin
                            </>
                          ) : (
                            <>
                              <Clock3 className="h-3 w-3" /> Awaiting Admin Approval
                            </>
                          )}
                        </span>
                      </div>

                      <div className="text-xs text-gray-600 flex flex-wrap items-center gap-3">
                        {pData.price && <span>Price: <strong>₹{pData.price}</strong></span>}
                        {pData.portionWeight && <span>Weight: <strong>{pData.portionWeight}</strong></span>}
                        {pData.allergens && pData.allergens.length > 0 && (
                          <span>Allergens: <strong>{pData.allergens.join(', ')}</strong></span>
                        )}
                        {prop.createdAt && (
                          <span className="text-gray-400">
                            Submitted: {new Date(prop.createdAt).toLocaleDateString()} at {new Date(prop.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>

                      {prop.submittedNotes && (
                        <p className="text-xs italic text-gray-600 bg-white/60 p-2 rounded-xl border border-gray-200/50">
                          &quot;{prop.submittedNotes}&quot; — <em>{prop.submittedByName || 'Chef'}</em>
                        </p>
                      )}

                      {prop.adminNotes && (
                        <div className="text-xs font-semibold text-blue-900 bg-blue-50/80 p-2 rounded-xl border border-blue-200 flex items-center gap-1.5">
                          <span>Admin Feedback: {prop.adminNotes}</span>
                        </div>
                      )}
                    </div>

                    {isPending && (
                      <button
                        onClick={() => handleWithdrawProposal(prop.id)}
                        className="self-end md:self-center px-3 py-1.5 rounded-full bg-white border border-gray-200 text-xs font-bold text-gray-500 hover:text-red-600 hover:border-red-200 transition-colors shadow-sm"
                      >
                        Cancel Proposal
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit / Delete Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#E5E1D8] max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden font-sans">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-[#E5E1D8] bg-[#FAF8F5] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-2xl ${
                  modalMode === 'DELETE' 
                    ? 'bg-red-50 text-red-600 border border-red-200' 
                    : 'bg-[#FDF7E8] text-[#C89B3C] border border-[#F2EFE9]'
                }`}>
                  {modalMode === 'DELETE' ? <Trash2 className="h-5 w-5" /> : <Utensils className="h-5 w-5" />}
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#14213D] font-display">
                    {modalMode === 'ADD' 
                      ? 'Propose New Culinary Dish' 
                      : modalMode === 'UPDATE' 
                      ? `Edit Menu Item: ${selectedItem?.name}` 
                      : `Request Removal: ${selectedItem?.name}`}
                  </h3>
                  <p className="text-xs text-[#737E93] font-medium">
                    This will be reviewed by the Resort Admin prior to appearing on the guest dining portal.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-full hover:bg-gray-200 text-gray-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmitProposal} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
              {modalMode === 'DELETE' ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs leading-relaxed">
                    <strong>Warning:</strong> You are submitting a removal request for <strong>{selectedItem?.name}</strong>.
                    Once approved by the Admin, this dish will be removed from the guest in-room dining catalog.
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#14213D] mb-1">
                      Reason for Removal (for Admin) *
                    </label>
                    <textarea
                      required
                      value={formData.chefNotes}
                      onChange={(e) => setFormData({ ...formData, chefNotes: e.target.value })}
                      rows={3}
                      placeholder="E.g. Seasonal ingredient unavailable, replacing with summer catch..."
                      className="w-full p-3 rounded-2xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#14213D] mb-1">
                        Dish Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="E.g. Wild Truffle Risotto"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#14213D] mb-1">
                        Category *
                      </label>
                      <select
                        value={formData.categoryKey}
                        onChange={(e) => setFormData({ ...formData, categoryKey: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
                      >
                        {CATEGORY_OPTIONS.map((c) => (
                          <option key={c.key} value={c.key}>{c.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#14213D] mb-1">
                        Price (₹ INR) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#14213D] mb-1 flex items-center gap-1">
                        <Scale className="h-3.5 w-3.5 text-[#C89B3C]" />
                        Portion Weight / Size *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.portionWeight}
                        onChange={(e) => setFormData({ ...formData, portionWeight: e.target.value })}
                        placeholder="E.g. 280g (6 pcs), 350ml, 12 inch"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#14213D] mb-1">
                        Dietary Classification *
                      </label>
                      <select
                        value={formData.dietaryType}
                        onChange={(e) => setFormData({ ...formData, dietaryType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
                      >
                        <option value="VEG">Vegetarian (VEG)</option>
                        <option value="NON_VEG">Non-Vegetarian (NON-VEG)</option>
                        <option value="VEGAN">Vegan</option>
                        <option value="GLUTEN_FREE">Gluten-Free</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#14213D] mb-1 flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-gray-400" />
                        Prep Time (Minutes) *
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={formData.prepTimeMinutes}
                        onChange={(e) => setFormData({ ...formData, prepTimeMinutes: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
                      />
                    </div>
                  </div>

                  {/* Allergens Checklist */}
                  <div>
                    <label className="block text-xs font-bold text-[#14213D] mb-1 flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                      Allergens Used in this Recipe (Click all that apply)
                    </label>
                    <div className="flex flex-wrap gap-1.5 p-3 rounded-2xl bg-[#FAF8F5] border border-[#E5E1D8]">
                      {ALLERGEN_OPTIONS.map((allergen) => {
                        const isSelected = formData.allergens.includes(allergen);
                        return (
                          <button
                            type="button"
                            key={allergen}
                            onClick={() => toggleAllergen(allergen)}
                            className={`px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 ${
                              isSelected
                                ? 'bg-amber-600 text-white shadow-sm'
                                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                            {allergen}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ingredients */}
                  <div>
                    <label className="block text-xs font-bold text-[#14213D] mb-1">
                      Key Ingredients (Comma Separated) *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.ingredientsText}
                      onChange={(e) => setFormData({ ...formData, ingredientsText: e.target.value })}
                      placeholder="E.g. Fresh Kingfish, Coconut Milk, Kokum, Curry Leaves"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-bold text-[#14213D] mb-1">
                      Dish Description &amp; Presentation *
                    </label>
                    <textarea
                      required
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={2}
                      placeholder="Culinary notes, spices, preparation method, and presentation for the guest menu..."
                      className="w-full p-3 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
                    />
                  </div>

                  {/* Chef Notes to Admin */}
                  <div>
                    <label className="block text-xs font-bold text-[#14213D] mb-1">
                      Proposal Note to Resort Admin
                    </label>
                    <input
                      type="text"
                      value={formData.chefNotes}
                      onChange={(e) => setFormData({ ...formData, chefNotes: e.target.value })}
                      placeholder="E.g. Recommended signature special using seasonal fresh catch"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
                    />
                  </div>
                </>
              )}

              {feedbackMsg && (
                <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  feedbackMsg.type === 'success' 
                    ? 'bg-green-50 text-green-700 border border-green-200' 
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}>
                  {feedbackMsg.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                  {feedbackMsg.text}
                </div>
              )}

              {/* Modal Actions */}
              <div className="pt-4 border-t border-[#E5E1D8] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-full bg-white border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-6 py-2.5 rounded-full text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition-all ${
                    modalMode === 'DELETE'
                      ? 'bg-red-600 hover:bg-red-700 shadow-red-500/20'
                      : 'bg-[#14213D] hover:bg-[#1f315a] text-[#C89B3C] shadow-[#14213D]/20'
                  }`}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Sending to Admin...
                    </>
                  ) : (
                    <>
                      Submit Proposal to Admin
                      <ChevronRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
