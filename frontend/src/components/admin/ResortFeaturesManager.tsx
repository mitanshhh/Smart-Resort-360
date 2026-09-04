'use client';

import * as React from 'react';
import { 
  Sparkles, 
  Plus, 
  Edit3, 
  Trash2, 
  Search, 
  Users, 
  Clock, 
  CheckCircle2, 
  X, 
  Image as ImageIcon,
  DollarSign, 
  ShieldCheck,
  AlertCircle,
  Loader2,
  Eye,
  Tag
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ResortFeatureItem } from '@/types';

const CATEGORY_OPTIONS = [
  { id: 'ALL', label: 'All Categories' },
  { id: 'SPA', label: 'Spa & Wellness' },
  { id: 'CABANA', label: 'Cabanas & Pools' },
  { id: 'ADVENTURE', label: 'Tours & Watersports' },
  { id: 'DINING', label: 'Bespoke Dining' },
  { id: 'WELLNESS', label: 'Fitness & Yoga' },
  { id: 'TRANSPORT', label: 'Travel Desk' },
];

const PRESET_IMAGES = [
  { label: 'Ayurvedic Spa', url: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&auto=format&fit=crop&q=80' },
  { label: 'Beachfront Cabana', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80' },
  { label: 'Island Catamaran', url: 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=800&auto=format&fit=crop&q=80' },
  { label: 'Candlelight Dinner', url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80' },
  { label: 'Jet Ski Waves', url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80' },
  { label: 'Ocean Sunrise Yoga', url: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&auto=format&fit=crop&q=80' },
  { label: 'Infinity Plunge Pool', url: 'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800&auto=format&fit=crop&q=80' },
];

export default function ResortFeaturesManager() {
  const [features, setFeatures] = React.useState<ResortFeatureItem[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [selectedCategory, setSelectedCategory] = React.useState<string>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = React.useState<boolean>(false);
  const [editingFeature, setEditingFeature] = React.useState<ResortFeatureItem | null>(null);
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [notification, setNotification] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form State
  const [name, setName] = React.useState<string>('');
  const [category, setCategory] = React.useState<string>('SPA');
  const [description, setDescription] = React.useState<string>('');
  const [price, setPrice] = React.useState<number>(0);
  const [capacity, setCapacity] = React.useState<number>(2);
  const [duration, setDuration] = React.useState<string>('60 mins');
  const [imageUrl, setImageUrl] = React.useState<string>('');
  const [schedule, setSchedule] = React.useState<string>('Daily 9:00 AM - 8:00 PM');
  const [isActive, setIsActive] = React.useState<boolean>(true);

  const fetchFeatures = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/features');
      const data = await res.json();
      if (data.success && data.data?.features) {
        setFeatures(data.data.features);
      }
    } catch (e) {
      console.error('Failed to load resort features:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchFeatures();
  }, [fetchFeatures]);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleOpenCreateModal = () => {
    setEditingFeature(null);
    setName('');
    setCategory('SPA');
    setDescription('');
    setPrice(3500);
    setCapacity(2);
    setDuration('60 mins');
    setImageUrl(PRESET_IMAGES[0].url);
    setSchedule('Daily 9:00 AM - 8:00 PM');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (f: ResortFeatureItem) => {
    setEditingFeature(f);
    setName(f.name);
    setCategory(f.category);
    setDescription(f.description);
    setPrice(f.price);
    setCapacity(f.capacity);
    setDuration(f.duration || '60 mins');
    setImageUrl(f.images && f.images.length > 0 ? f.images[0] : '');
    setSchedule(f.availabilitySchedule || 'Daily 9:00 AM - 8:00 PM');
    setIsActive(f.isActive !== false);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      showNotice('error', 'Please provide a name and description.');
      return;
    }
    if (price < 0) {
      showNotice('error', 'Price cannot be negative.');
      return;
    }
    if (capacity < 1) {
      showNotice('error', 'Capacity must be at least 1 guest.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        description: description.trim(),
        price: Number(price),
        capacity: Number(capacity),
        duration: duration.trim(),
        images: imageUrl.trim() ? [imageUrl.trim()] : [],
        isPaid: Number(price) > 0,
        isActive,
        availabilitySchedule: schedule.trim()
      };

      const url = editingFeature 
        ? `/api/admin/features/${editingFeature.id}` 
        : '/api/admin/features';
      const method = editingFeature ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        showNotice('success', editingFeature ? `Updated "${name}" successfully!` : `Created "${name}" feature!`);
        setIsModalOpen(false);
        fetchFeatures();
      } else {
        showNotice('error', data.detail || 'Failed to save feature.');
      }
    } catch (e: any) {
      showNotice('error', e.message || 'An error occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, featureName: string) => {
    if (!confirm(`Are you sure you want to remove "${featureName}" from resort features?`)) return;
    try {
      const res = await fetch(`/api/admin/features/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        showNotice('success', `Removed "${featureName}".`);
        fetchFeatures();
      } else {
        showNotice('error', data.detail || 'Could not delete feature.');
      }
    } catch (e) {
      showNotice('error', 'Failed to delete feature.');
    }
  };

  const filteredFeatures = features.filter((f) => {
    const matchesSearch = searchQuery === '' || 
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      f.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'ALL' || f.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6 text-slate-100">
      {/* Top Banner & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 p-5 rounded-3xl border border-slate-800 backdrop-blur-xl">
        <div>
          <h2 className="text-xl font-bold font-display text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" />
            Resort Features &amp; Paid Experiences
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure luxury amenities, wellness therapies, and paid adventures. Changes reflect live on guest booking folios.
          </p>
        </div>

        <Button
          onClick={handleOpenCreateModal}
          variant="gradient"
          size="sm"
          className="rounded-xl gap-2 text-xs shadow-lg shadow-emerald-500/20 self-start sm:self-auto h-9"
        >
          <Plus className="h-4 w-4" />
          Add Resort Feature
        </Button>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200 ${
          notification.type === 'success' 
            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
            : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
        }`}>
          {notification.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/40 p-3 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search massage, cabana, jet ski..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
          {CATEGORY_OPTIONS.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                    : 'bg-slate-800/60 text-slate-400 hover:text-white border border-slate-700/60'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Features Grid */}
      {loading ? (
        <div className="p-16 text-center space-y-3 bg-slate-900/50 rounded-3xl border border-slate-800">
          <Loader2 className="h-8 w-8 animate-spin text-amber-400 mx-auto" />
          <p className="text-xs text-slate-400">Loading live resort features...</p>
        </div>
      ) : filteredFeatures.length === 0 ? (
        <div className="p-12 text-center space-y-3 bg-slate-900/40 rounded-3xl border border-slate-800">
          <Sparkles className="h-8 w-8 text-slate-500 mx-auto" />
          <h3 className="text-sm font-bold text-white">No resort features found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {searchQuery ? 'Try adjusting your search filters.' : 'Click "Add Resort Feature" above to configure your first experience.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFeatures.map((feat) => {
            const hasCover = feat.images && feat.images.length > 0;
            return (
              <div
                key={feat.id}
                className="bg-slate-900/90 border border-slate-800 rounded-3xl overflow-hidden hover:border-slate-700 transition-all flex flex-col justify-between shadow-lg group"
              >
                <div>
                  {/* Image Cover */}
                  <div className="h-44 w-full relative bg-slate-800 overflow-hidden">
                    {hasCover ? (
                      <img
                        src={feat.images[0]}
                        alt={feat.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600 bg-slate-850">
                        <ImageIcon className="h-10 w-10 opacity-30" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/30" />

                    {/* Top Badges */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/60 backdrop-blur-md text-amber-300 border border-amber-400/30">
                        {feat.category}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold backdrop-blur-md border ${
                        feat.isActive !== false
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      }`}>
                        {feat.isActive !== false ? 'Active' : 'Disabled'}
                      </span>
                    </div>

                    {/* Price Tag Overlay */}
                    <div className="absolute bottom-3 right-3">
                      <span className="px-3 py-1 rounded-xl text-xs font-black bg-emerald-600 text-white shadow-lg shadow-emerald-950">
                        {feat.price === 0 ? 'Complimentary' : `₹${feat.price.toLocaleString('en-IN')}`}
                      </span>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 space-y-2.5">
                    <h3 className="font-bold text-sm text-white font-display line-clamp-1">
                      {feat.name}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {feat.description}
                    </p>

                    <div className="flex items-center gap-3 pt-2 text-[11px] text-slate-400 border-t border-slate-800/80">
                      <div className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-cyan-400" />
                        <span>Max {feat.capacity} Guests</span>
                      </div>
                      {feat.duration && (
                        <div className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-amber-400" />
                          <span>{feat.duration}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="px-4 pb-4 pt-2 border-t border-slate-800/60 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-500 font-mono truncate">
                    {feat.availabilitySchedule || 'Daily Availability'}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleOpenEditModal(feat)}
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
                      title="Edit Feature"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(feat.id, feat.name)}
                      className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition-colors"
                      title="Delete Feature"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col font-sans">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">
                    {editingFeature ? 'Edit Resort Feature' : 'Add New Resort Feature'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Set experience pricing, max guest capacity, and photography
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-300">Feature / Experience Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ayurvedic Abhyanga Deep Tissue Massage"
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Resort Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="SPA">SPA & Wellness</option>
                    <option value="CABANA">CABANA & Pools</option>
                    <option value="ADVENTURE">ADVENTURE & Watersports</option>
                    <option value="DINING">DINING & Bespoke Meals</option>
                    <option value="WELLNESS">WELLNESS & Yoga</option>
                    <option value="TRANSPORT">TRANSPORT & Travel Desk</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Price in ₹ INR (0 = Complimentary)</label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Max Guest Capacity (Pax) *</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    required
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <p className="text-[10px] text-slate-500">Bookings exceeding this capacity will be restricted.</p>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Experience Duration</label>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. 60 mins, 3 Hours, Full Day"
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-300">Availability Schedule</label>
                  <input
                    type="text"
                    value={schedule}
                    onChange={(e) => setSchedule(e.target.value)}
                    placeholder="e.g. Daily 9:00 AM - 8:00 PM"
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-300">Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detailed explanation of what is included in this experience..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none"
                  />
                </div>

                {/* Photography Section */}
                <div className="space-y-2 sm:col-span-2 pt-2 border-t border-slate-800">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
                    Cover Photography (Image URL)
                  </label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />

                  {/* Preset photo selector */}
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500">Or pick from resort curated photo library:</span>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                      {PRESET_IMAGES.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setImageUrl(preset.url)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-[10px] text-slate-300 hover:text-white whitespace-nowrap transition-all"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Image Preview */}
                  {imageUrl && (
                    <div className="mt-2 h-28 w-full rounded-xl overflow-hidden border border-slate-700 relative">
                      <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[9px] text-emerald-400 font-bold">
                        Image Preview
                      </span>
                    </div>
                  )}
                </div>

                {/* Active Switch */}
                <div className="flex items-center gap-2 sm:col-span-2 pt-2">
                  <input
                    type="checkbox"
                    id="isActiveFeature"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4 bg-slate-800 border-slate-700"
                  />
                  <label htmlFor="isActiveFeature" className="text-xs text-slate-300 font-semibold cursor-pointer">
                    Enable this feature for immediate guest booking on mobile UI
                  </label>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-800">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  variant="gradient"
                  size="sm"
                  className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20 px-4"
                >
                  {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  {editingFeature ? 'Update Feature' : 'Save Feature'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
