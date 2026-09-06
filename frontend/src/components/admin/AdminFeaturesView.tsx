'use client';

import * as React from 'react';
import { 
  Sparkles, 
  Plus, 
  Edit3, 
  Trash2, 
  Clock, 
  Users, 
  IndianRupee, 
  CheckCircle2, 
  AlertCircle, 
  Search,
  Image as ImageIcon,
  Tag,
  ToggleLeft,
  ToggleRight,
  Eye,
  Loader2
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogContent } from '@/components/ui/dialog';
import type { ResortFeatureItem } from '@/types';

export function AdminFeaturesView() {
  const [features, setFeatures] = React.useState<ResortFeatureItem[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [search, setSearch] = React.useState<string>('');
  const [categoryFilter, setCategoryFilter] = React.useState<string>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = React.useState<boolean>(false);
  const [editingFeature, setEditingFeature] = React.useState<ResortFeatureItem | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Form State
  const [formData, setFormData] = React.useState({
    name: '',
    category: 'EXPERIENCE',
    description: '',
    price: 0,
    currency: 'INR',
    capacity: 2,
    duration: '60 mins',
    images: '',
    isPaid: false,
    isActive: true,
    availabilitySchedule: 'Daily 8:00 AM - 8:00 PM'
  });

  const fetchFeatures = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/features');
      const data = await res.json();
      if (res.ok && data.success && data.data?.features) {
        setFeatures(data.data.features);
      }
    } catch (e) {
      console.error('Failed to fetch features:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchFeatures();
  }, [fetchFeatures]);

  const openCreateModal = () => {
    setEditingFeature(null);
    setFormData({
      name: '',
      category: 'EXPERIENCE',
      description: '',
      price: 0,
      currency: 'INR',
      capacity: 2,
      duration: '60 mins',
      images: '',
      isPaid: false,
      isActive: true,
      availabilitySchedule: 'Daily 8:00 AM - 8:00 PM'
    });
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEditModal = (feat: ResortFeatureItem) => {
    setEditingFeature(feat);
    setFormData({
      name: feat.name,
      category: feat.category || 'EXPERIENCE',
      description: feat.description || '',
      price: feat.price || 0,
      currency: feat.currency || 'INR',
      capacity: feat.capacity || 2,
      duration: feat.duration || '60 mins',
      images: (feat.images || []).join(', '),
      isPaid: feat.isPaid ?? feat.price > 0,
      isActive: feat.isActive ?? true,
      availabilitySchedule: feat.availabilitySchedule || 'Daily 8:00 AM - 8:00 PM'
    });
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMsg('Feature name is required');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const imageArray = formData.images
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const payload = {
      name: formData.name.trim(),
      category: formData.category,
      description: formData.description.trim(),
      price: Number(formData.price) || 0,
      currency: formData.currency,
      capacity: Number(formData.capacity) || 1,
      duration: formData.duration.trim(),
      images: imageArray,
      isPaid: Number(formData.price) > 0,
      isActive: formData.isActive,
      availabilitySchedule: formData.availabilitySchedule.trim()
    };

    try {
      let res;
      if (editingFeature) {
        res = await fetch(`/api/admin/features/${editingFeature.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch('/api/admin/features', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setNotice(editingFeature ? 'Feature updated successfully' : 'Feature created successfully');
        setTimeout(() => setNotice(null), 3000);
        setIsModalOpen(false);
        fetchFeatures();
      } else {
        setErrorMsg(data.detail || 'Failed to save feature');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg('An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove "${name}"? This will permanently delete the feature.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/features/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice(`Feature "${name}" removed successfully`);
        setTimeout(() => setNotice(null), 3000);
        fetchFeatures();
      } else {
        alert(data.detail || 'Could not delete feature');
      }
    } catch (e) {
      console.error(e);
      alert('Error deleting feature');
    }
  };

  const handleToggleActive = async (feat: ResortFeatureItem) => {
    try {
      const newStatus = !feat.isActive;
      const res = await fetch(`/api/admin/features/${feat.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: newStatus })
      });
      if (res.ok) {
        setFeatures((prev) =>
          prev.map((f) => (f.id === feat.id ? { ...f, isActive: newStatus } : f))
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredFeatures = features.filter((f) => {
    const matchSearch =
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      (f.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (f.category || '').toLowerCase().includes(search.toLowerCase());
    const matchCategory =
      categoryFilter === 'ALL' || f.category?.toUpperCase() === categoryFilter;
    return matchSearch && matchCategory;
  });

  const categories = ['ALL', 'SPA', 'EXPERIENCE', 'DINING', 'TRANSPORT', 'WELLNESS'];

  return (
    <div className="space-y-6 font-sans">
      {/* Notifications */}
      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#647084]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search experiences, spa, activities..."
              className="pl-9 bg-white border-[#E5E1D8] text-[#14213D] text-xs h-10 rounded-full focus-visible:ring-[#C89B3C]"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="hidden md:flex items-center gap-1 bg-[#F5F2EC] p-1 rounded-full border border-[#E5E1D8]">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                  categoryFilter === cat
                    ? 'bg-[#C89B3C] text-white shadow-sm'
                    : 'text-[#647084] hover:text-[#14213D]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <Button
          onClick={openCreateModal}
          className="rounded-full bg-[#C89B3C] hover:bg-[#B08732] text-white border-none gap-2 text-xs font-bold h-10 px-5 shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Feature / Experience
        </Button>
      </div>

      {/* Features Grid */}
      {loading ? (
        <div className="p-16 text-center flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
          <p className="text-sm font-medium text-gray-500">Loading resort amenities & experiences...</p>
        </div>
      ) : filteredFeatures.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white border border-[#E5E1D8] space-y-3">
          <Sparkles className="h-10 w-10 text-[#C89B3C] mx-auto opacity-80" />
          <h3 className="text-base font-bold text-[#14213D]">No resort features found</h3>
          <p className="text-xs text-[#647084] max-w-md mx-auto">
            {search ? `No experiences matching "${search}".` : 'Get started by creating experiences, spa treatments, or cabana rentals for your guests.'}
          </p>
          <Button
            onClick={openCreateModal}
            size="sm"
            className="rounded-full bg-[#C89B3C] text-white text-xs font-bold px-4"
          >
            Create New Feature
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredFeatures.map((feat) => {
            const firstImage = feat.images && feat.images.length > 0 ? feat.images[0] : null;
            return (
              <Card
                key={feat.id}
                className={`rounded-3xl border overflow-hidden transition-all bg-white hover:shadow-md ${
                  feat.isActive ? 'border-[#E5E1D8]' : 'border-gray-200 opacity-60'
                }`}
              >
                {/* Feature Image Banner */}
                <div className="h-44 w-full bg-[#F5F2EC] relative overflow-hidden">
                  {firstImage ? (
                    <img
                      src={firstImage}
                      alt={feat.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#C89B3C]/50">
                      <Sparkles className="h-12 w-12" />
                    </div>
                  )}

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <Badge className="bg-[#14213D] text-white text-[10px] font-bold border-none">
                      {feat.category || 'EXPERIENCE'}
                    </Badge>
                    {feat.isActive ? (
                      <Badge className="bg-emerald-600 text-white text-[10px] font-bold border-none">
                        Active
                      </Badge>
                    ) : (
                      <Badge className="bg-gray-500 text-white text-[10px] font-bold border-none">
                        Hidden
                      </Badge>
                    )}
                  </div>

                  {/* Price Tag */}
                  <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full shadow-sm border border-black/5 text-[#14213D] font-bold text-xs flex items-center gap-1">
                    {feat.price > 0 ? (
                      <>₹{feat.price.toLocaleString('en-IN')}</>
                    ) : (
                      <span className="text-emerald-600">Complimentary</span>
                    )}
                  </div>
                </div>

                <CardContent className="p-5 space-y-3">
                  <div>
                    <h3 className="text-base font-bold text-[#14213D] tracking-tight line-clamp-1">
                      {feat.name}
                    </h3>
                    <p className="text-xs text-[#647084] mt-1 line-clamp-2 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#F2EFE9] flex items-center justify-between text-[11px] text-[#647084]">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#C89B3C]" />
                      <span>{feat.duration || '60 mins'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#C89B3C]" />
                      <span>Max {feat.capacity} Pax</span>
                    </div>
                  </div>

                  <div className="text-[10px] text-[#7E8B9E] font-medium truncate">
                    Schedule: {feat.availabilitySchedule || 'Daily'}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-3 border-t border-[#F2EFE9] flex items-center justify-between">
                    <button
                      onClick={() => handleToggleActive(feat)}
                      className="text-[11px] font-semibold text-[#647084] hover:text-[#14213D] flex items-center gap-1"
                    >
                      {feat.isActive ? (
                        <>
                          <ToggleRight className="h-4 w-4 text-emerald-600" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="h-4 w-4 text-gray-400" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => openEditModal(feat)}
                        size="sm"
                        variant="outline"
                        className="h-8 px-2.5 rounded-lg text-xs border-[#E5E1D8] text-[#14213D] hover:bg-[#FAF8F5]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span className="ml-1">Edit</span>
                      </Button>

                      <Button
                        onClick={() => handleDelete(feat.id, feat.name)}
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2 rounded-lg text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Feature Modal Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-xl rounded-3xl p-6 bg-white border-[#E5E1D8] text-[#14213D] font-sans">
          <DialogHeader className="pb-3 border-b border-[#E5E1D8]">
            <DialogTitle className="text-lg font-bold flex items-center gap-2 text-[#14213D]">
              <Sparkles className="h-5 w-5 text-[#C89B3C]" />
              {editingFeature ? 'Edit Resort Feature' : 'Add New Resort Feature & Experience'}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#647084]">
              Configure amenities, spa treatments, watersports, and experiential offerings for guests.
            </DialogDescription>
          </DialogHeader>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-2">
            <div>
              <label className="text-[10px] text-[#647084] font-semibold uppercase">Feature / Experience Name *</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Couples Sunset Yacht Cruise"
                className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] focus-visible:ring-[#C89B3C]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] text-[#647084] font-semibold uppercase">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="mt-1 w-full h-10 px-3 rounded-md bg-white border border-[#E5E1D8] text-[#14213D] focus:outline-none focus:ring-1 focus:ring-[#C89B3C]"
                >
                  <option value="EXPERIENCE">Resort Experience</option>
                  <option value="SPA">Spa &amp; Wellness</option>
                  <option value="DINING">Specialty Dining</option>
                  <option value="TRANSPORT">Private Transport</option>
                  <option value="WATERSPORTS">Watersports &amp; Marine</option>
                  <option value="AMENITY">Resort Amenity</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-[#647084] font-semibold uppercase">Price (INR - ₹)</label>
                <Input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                  placeholder="0 for complimentary"
                  className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] font-mono focus-visible:ring-[#C89B3C]"
                  min="0"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-[#647084] font-semibold uppercase">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Highlight what is special about this offering..."
                rows={3}
                className="mt-1 w-full p-2.5 rounded-md bg-white border border-[#E5E1D8] text-[#14213D] focus:outline-none focus:ring-1 focus:ring-[#C89B3C]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] text-[#647084] font-semibold uppercase">Duration</label>
                <Input
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="e.g. 90 mins"
                  className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] focus-visible:ring-[#C89B3C]"
                />
              </div>

              <div>
                <label className="text-[10px] text-[#647084] font-semibold uppercase">Max Capacity (Pax)</label>
                <Input
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                  className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] font-mono focus-visible:ring-[#C89B3C]"
                  min="1"
                />
              </div>

              <div>
                <label className="text-[10px] text-[#647084] font-semibold uppercase">Status</label>
                <div className="flex items-center gap-2 mt-2.5">
                  <input
                    type="checkbox"
                    id="isActiveCheck"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-[#E5E1D8] text-[#C89B3C] focus:ring-[#C89B3C]"
                  />
                  <label htmlFor="isActiveCheck" className="text-xs font-semibold text-[#14213D] cursor-pointer">
                    Visible to Guests
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="text-[10px] text-[#647084] font-semibold uppercase">Availability Schedule</label>
              <Input
                value={formData.availabilitySchedule}
                onChange={(e) => setFormData({ ...formData, availabilitySchedule: e.target.value })}
                placeholder="e.g. Daily 9:00 AM - 6:00 PM"
                className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] focus-visible:ring-[#C89B3C]"
              />
            </div>

            <div>
              <label className="text-[10px] text-[#647084] font-semibold uppercase">Image URLs (Comma separated)</label>
              <Input
                value={formData.images}
                onChange={(e) => setFormData({ ...formData, images: e.target.value })}
                placeholder="https://images.unsplash.com/..., https://..."
                className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] focus-visible:ring-[#C89B3C]"
              />
            </div>

            <div className="pt-3 border-t border-[#E5E1D8] flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl text-xs border-[#E5E1D8] text-[#14213D]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl text-xs font-bold bg-[#C89B3C] hover:bg-[#B08732] text-white"
              >
                {isSubmitting ? 'Saving...' : editingFeature ? 'Save Changes' : 'Create Feature'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
