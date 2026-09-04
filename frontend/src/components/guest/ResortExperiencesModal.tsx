'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  Users, 
  Clock, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ChevronRight, 
  ArrowLeft,
  Receipt,
  Plus,
  Minus,
  Image as ImageIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ResortFeatureItem } from '@/types';

interface ResortExperiencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBookingSuccess?: (bookingDetails: string) => void;
  stayId?: string;
  roomCode?: string;
}

const CATEGORY_TABS = [
  { id: 'ALL', label: 'All Experiences' },
  { id: 'SPA', label: 'Spa & Wellness' },
  { id: 'CABANA', label: 'Cabanas & Pools' },
  { id: 'ADVENTURE', label: 'Tours & Watersports' },
  { id: 'DINING', label: 'Bespoke Dining' },
  { id: 'WELLNESS', label: 'Yoga & Meditation' },
];

export default function ResortExperiencesModal({
  isOpen,
  onClose,
  onBookingSuccess,
  stayId,
  roomCode
}: ResortExperiencesModalProps) {
  const [features, setFeatures] = useState<ResortFeatureItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  // Booking Flow State
  const [selectedFeature, setSelectedFeature] = useState<ResortFeatureItem | null>(null);
  const [guestCount, setGuestCount] = useState<number>(2);
  const [selectedDate, setSelectedDate] = useState<string>('Today');
  const [selectedSlot, setSelectedSlot] = useState<string>('3:00 PM');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const fetchFeatures = async () => {
      setLoading(true);
      try {
        const q = roomCode ? `?roomCode=${encodeURIComponent(roomCode)}` : '';
        const res = await fetch(`/api/guest/features${q}`);
        const data = await res.json();
        if (data.success && data.data?.features) {
          setFeatures(data.data.features);
        }
      } catch (e) {
        console.error('Failed to load guest features:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatures();
  }, [isOpen, roomCode]);

  const handleSelectFeature = (feat: ResortFeatureItem) => {
    setSelectedFeature(feat);
    setGuestCount(Math.min(2, feat.capacity));
    setSelectedDate('Today');
    setSelectedSlot(feat.availabilitySchedule ? feat.availabilitySchedule.split('-')[0].trim() : '3:00 PM');
    setSpecialRequests('');
    setErrorNotice(null);
    setSuccessNotice(null);
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFeature) return;

    if (guestCount > selectedFeature.capacity) {
      setErrorNotice(`Guest count exceeds maximum capacity (${selectedFeature.capacity} pax).`);
      return;
    }

    setSubmitting(true);
    setErrorNotice(null);
    try {
      const q = roomCode ? `?roomCode=${encodeURIComponent(roomCode)}` : '';
      const res = await fetch(`/api/guest/features/book${q}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          featureId: selectedFeature.id,
          date: selectedDate,
          timeSlot: selectedSlot,
          guestCount,
          specialRequests: specialRequests.trim() || undefined
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const msg = `Confirmed: ${selectedFeature.name} for ${guestCount} guests on ${selectedDate} (${selectedSlot}). Automatically added to your folio!`;
        setSuccessNotice(msg);
        if (onBookingSuccess) onBookingSuccess(msg);
        setTimeout(() => {
          setSelectedFeature(null);
          setSuccessNotice(null);
          onClose();
        }, 2000);
      } else {
        setErrorNotice(data.detail || data.error?.message || 'Could not complete booking.');
      }
    } catch (e: any) {
      setErrorNotice(e.message || 'An error occurred while reserving experience.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const filteredFeatures = features.filter((f) => {
    if (activeCategory === 'ALL') return true;
    return f.category === activeCategory;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden font-sans">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            {selectedFeature ? (
              <button
                onClick={() => setSelectedFeature(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors mr-1"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
            )}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white font-display">
                {selectedFeature ? `Reserve: ${selectedFeature.name}` : 'Resort Experiences & Amenities'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {selectedFeature ? 'Confirm preferred schedule, capacity, and charges' : 'Curated holistic spa therapies, beachfront cabanas, and coastal adventures'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Notices */}
        {errorNotice && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorNotice}</span>
          </div>
        )}
        {successNotice && (
          <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{successNotice}</span>
          </div>
        )}

        {/* Content View: Browse Catalog vs Booking Form */}
        {!selectedFeature ? (
          <>
            {/* Category Filter Pills */}
            <div className="px-6 py-3 bg-slate-950/40 border-b border-slate-800 flex items-center gap-2 overflow-x-auto scrollbar-none">
              {CATEGORY_TABS.map((cat) => {
                const isSelected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                        : 'bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700/60'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Catalog Grid */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {loading ? (
                <div className="col-span-full p-16 text-center space-y-3">
                  <Loader2 className="h-8 w-8 animate-spin text-amber-400 mx-auto" />
                  <p className="text-xs text-slate-400">Loading resort experiences catalog...</p>
                </div>
              ) : filteredFeatures.length === 0 ? (
                <div className="col-span-full p-12 text-center text-xs text-slate-400">
                  No experiences currently found in this category.
                </div>
              ) : (
                filteredFeatures.map((feat) => {
                  const hasImage = feat.images && feat.images.length > 0;
                  return (
                    <div
                      key={feat.id}
                      onClick={() => handleSelectFeature(feat)}
                      className="bg-slate-800/50 border border-slate-700/80 hover:border-emerald-500/60 rounded-3xl overflow-hidden cursor-pointer transition-all flex flex-col justify-between group shadow-lg active:scale-[0.99]"
                    >
                      <div>
                        {/* Image Header */}
                        <div className="h-40 w-full relative bg-slate-800 overflow-hidden">
                          {hasImage ? (
                            <img
                              src={feat.images[0]}
                              alt={feat.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-600">
                              <ImageIcon className="h-8 w-8" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/20" />

                          <div className="absolute top-3 left-3">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/60 backdrop-blur-md text-amber-300 border border-amber-400/30">
                              {feat.category}
                            </span>
                          </div>

                          <div className="absolute bottom-3 right-3">
                            <span className="px-3 py-1 rounded-xl text-xs font-black bg-emerald-600 text-white shadow-lg shadow-emerald-950">
                              {feat.price === 0 ? 'Complimentary' : `₹${feat.price.toLocaleString('en-IN')}`}
                            </span>
                          </div>
                        </div>

                        {/* Text */}
                        <div className="p-4 space-y-2">
                          <h3 className="font-bold text-sm text-white group-hover:text-emerald-300 transition-colors font-display line-clamp-1">
                            {feat.name}
                          </h3>
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                            {feat.description}
                          </p>

                          <div className="flex items-center gap-3 pt-2 text-[11px] text-slate-400 border-t border-slate-700/60">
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

                      {/* Footer CTA */}
                      <div className="px-4 pb-4 pt-1 flex items-center justify-between text-xs font-semibold text-emerald-400">
                        <span className="text-[10px] text-slate-500 font-mono">
                          {feat.availabilitySchedule || 'Daily'}
                        </span>
                        <div className="flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                          <span>Reserve Experience</span>
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          /* Booking Details Form */
          <form onSubmit={handleBookSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {/* Feature Banner */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-start gap-3.5">
              {selectedFeature.images && selectedFeature.images.length > 0 && (
                <img
                  src={selectedFeature.images[0]}
                  alt={selectedFeature.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
              )}
              <div className="space-y-1 flex-1 min-w-0">
                <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300">
                  {selectedFeature.category}
                </span>
                <h3 className="font-bold text-sm text-white font-display">
                  {selectedFeature.name}
                </h3>
                <p className="text-xs text-slate-400 leading-snug">
                  {selectedFeature.description}
                </p>
                <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-300">
                  <span>Price: <strong className="text-emerald-400 font-mono">{selectedFeature.price === 0 ? 'Complimentary' : `₹${selectedFeature.price.toLocaleString('en-IN')}`}</strong></span>
                  <span>&bull;</span>
                  <span>Capacity: <strong>Up to {selectedFeature.capacity} Guests</strong></span>
                </div>
              </div>
            </div>

            {/* Date & Time Slot */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                  Booking Date
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {['Today', 'Tomorrow', 'Day After'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDate(d)}
                      className={`p-2 rounded-xl text-center font-semibold transition-all ${
                        selectedDate === d
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-amber-400" />
                  Preferred Slot
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {['10:00 AM', '2:30 PM', '5:00 PM'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSlot(s)}
                      className={`p-2 rounded-xl text-center font-semibold transition-all ${
                        selectedSlot === s
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                          : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Capacity Guest Count Selector */}
            <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-xs text-white flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-cyan-400" />
                    Number of Guests
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Maximum permitted: {selectedFeature.capacity} guests
                  </p>
                </div>

                {/* Counter */}
                <div className="flex items-center gap-3 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-700">
                  <button
                    type="button"
                    disabled={guestCount <= 1}
                    onClick={() => setGuestCount((prev) => Math.max(1, prev - 1))}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 disabled:opacity-30"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono font-bold text-white text-sm w-4 text-center">
                    {guestCount}
                  </span>
                  <button
                    type="button"
                    disabled={guestCount >= selectedFeature.capacity}
                    onClick={() => setGuestCount((prev) => Math.min(selectedFeature.capacity, prev + 1))}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 disabled:opacity-30"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {guestCount >= selectedFeature.capacity && (
                <p className="text-[10px] text-amber-400">
                  ✦ Max experience capacity reached ({selectedFeature.capacity} guests).
                </p>
              )}
            </div>

            {/* Special Instructions */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-300">
                Special Requests or Dietary Requirements (Optional)
              </label>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="e.g. Honeymoon setup, deep pressure massage, low spice dinner..."
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none"
              />
            </div>

            {/* Price Breakdown Card */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Charge</span>
                <p className="text-xs text-slate-300">
                  Added to departure folio &bull; Settled upon checkout
                </p>
              </div>

              <div className="text-right font-mono">
                <span className="text-base font-bold text-emerald-400">
                  {selectedFeature.price === 0 ? '₹0.00 (Complimentary)' : `₹${selectedFeature.price.toLocaleString('en-IN')}`}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedFeature(null)}
                className="rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Back to Catalog
              </Button>

              <Button
                type="submit"
                disabled={submitting}
                variant="gradient"
                size="sm"
                className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20 px-5"
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Confirm Reservation &amp; Charge Room
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
