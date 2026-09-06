'use client';

import * as React from 'react';
import { 
  X, 
  Sparkles, 
  Clock, 
  Users, 
  CheckCircle2, 
  Calendar as CalendarIcon, 
  Loader2, 
  Compass, 
  Info,
  Waves,
  UtensilsCrossed,
  SunMedium
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ResortFeatureItem } from '@/types';

interface ResortExperiencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomCode?: string;
  initialFeature?: ResortFeatureItem | null;
  categoryFilter?: string;
  onBookingSuccess?: () => void;
}

interface SlotAvailability {
  timeSlot: string;
  capacity: number;
  bookedCount: number;
  spotsLeft: number;
  isBooked: boolean;
  statusLabel: string;
}

export default function ResortExperiencesModal({
  isOpen,
  onClose,
  roomCode,
  initialFeature,
  categoryFilter,
  onBookingSuccess
}: ResortExperiencesModalProps) {
  const [features, setFeatures] = React.useState<ResortFeatureItem[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [selectedFeature, setSelectedFeature] = React.useState<ResortFeatureItem | null>(null);
  const [bookingDate, setBookingDate] = React.useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [timeSlot, setTimeSlot] = React.useState<string>('04:30 PM');
  const [guestCount, setGuestCount] = React.useState<number>(2);
  const [specialRequests, setSpecialRequests] = React.useState<string>('');
  const [slotsAvailability, setSlotsAvailability] = React.useState<SlotAvailability[]>([]);
  const [loadingSlots, setLoadingSlots] = React.useState<boolean>(false);

  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const fetchFeatures = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/guest/features');
      const data = await res.json();
      if (res.ok && data.success && data.data?.features) {
        setFeatures(data.data.features);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (isOpen) {
      fetchFeatures();
      setSelectedFeature(initialFeature || null);
      setSuccessMsg(null);
      setError(null);
    }
  }, [isOpen, initialFeature, fetchFeatures]);

  // Fetch real-time slot availability whenever feature or booking date changes
  React.useEffect(() => {
    if (!selectedFeature || !bookingDate) return;
    let isCancelled = false;
    const fetchAvailability = async () => {
      setLoadingSlots(true);
      try {
        const res = await fetch(`/api/guest/features/${selectedFeature.id}/availability?date=${encodeURIComponent(bookingDate)}`);
        const data = await res.json();
        if (!isCancelled && res.ok && data.success && Array.isArray(data.slots)) {
          setSlotsAvailability(data.slots);
          // If current timeSlot is fully booked, select the first available slot
          const currentSlot = data.slots.find((s: SlotAvailability) => s.timeSlot === timeSlot);
          if (currentSlot && currentSlot.isBooked) {
            const firstAvailable = data.slots.find((s: SlotAvailability) => !s.isBooked && s.spotsLeft >= guestCount);
            if (firstAvailable) {
              setTimeSlot(firstAvailable.timeSlot);
            }
          }
        }
      } catch (err) {
        console.error('Error fetching slot availability:', err);
      } finally {
        if (!isCancelled) setLoadingSlots(false);
      }
    };
    fetchAvailability();
    return () => {
      isCancelled = true;
    };
  }, [selectedFeature, bookingDate, guestCount]);

  if (!isOpen) return null;

  const handleBook = async () => {
    if (!selectedFeature) return;
    // Client-side verification
    const chosenSlot = slotsAvailability.find((s) => s.timeSlot === timeSlot);
    if (chosenSlot && (chosenSlot.isBooked || chosenSlot.spotsLeft < guestCount)) {
      setError(`Slot ${timeSlot} is already booked or does not have enough capacity for ${guestCount} guests.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/guest/features/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          featureId: selectedFeature.id,
          date: bookingDate,
          timeSlot: timeSlot,
          guestCount: guestCount,
          specialRequests: specialRequests,
          roomCode: roomCode
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg(data.data?.message || `Successfully booked ${selectedFeature.name}!`);
        setTimeout(() => {
          setSelectedFeature(null);
          if (onBookingSuccess) onBookingSuccess();
        }, 1500);
      } else {
        setError(data.detail || 'Could not process experience booking.');
      }
    } catch (e: any) {
      console.error(e);
      setError('An error occurred while booking this resort experience.');
    } finally {
      setSubmitting(false);
    }
  };

  const defaultSlots = [
    '09:00 AM', '11:30 AM', '02:00 PM', '04:30 PM', '06:00 PM', '08:00 PM'
  ];
  const displaySlots = slotsAvailability.length > 0
    ? slotsAvailability
    : defaultSlots.map(s => ({
        timeSlot: s,
        capacity: selectedFeature?.capacity || 2,
        bookedCount: 0,
        spotsLeft: selectedFeature?.capacity || 2,
        isBooked: false,
        statusLabel: `${selectedFeature?.capacity || 2} spots left`
      }));


  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="bg-[#14213D] border border-transparent w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] text-white">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-white/10 flex items-center justify-between bg-[#14213D]/90 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#C89B3C]/10 text-[#C89B3C] border border-[#C89B3C]/20">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-white">
                {(selectedFeature?.category === 'DINING' || categoryFilter === 'DINING')
                  ? 'Specialty Dining & Table Reservation'
                  : 'Resort Experiences & Spa'}
              </h2>
              <p className="text-[12px] text-gray-400 mt-0.5">
                {(selectedFeature?.category === 'DINING' || categoryFilter === 'DINING')
                  ? 'Reserve an exclusive culinary journey or private beach table'
                  : 'Curated luxury activities & holistic wellness sessions'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {successMsg ? (
            <div className="p-8 rounded-3xl bg-[#C89B3C]/10 border border-[#C89B3C]/30 text-center space-y-3">
              <CheckCircle2 className="h-10 w-10 text-[#C89B3C] mx-auto" />
              <h3 className="text-lg font-bold text-[#C89B3C]">Experience Booked!</h3>
              <p className="text-[13px] text-white/80">{successMsg}</p>
            </div>
          ) : selectedFeature ? (
            /* Booking Details Form */
            <div className="space-y-5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedFeature(null)}
                className="text-gray-400 hover:text-white hover:bg-white/10 text-[12px] font-bold -ml-2 rounded-xl"
              >
                &larr; Back to Experiences
              </Button>

              <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-bold text-white">{selectedFeature.name}</h3>
                  <span className="text-[15px] font-bold text-[#C89B3C]">₹{selectedFeature.price.toLocaleString()}</span>
                </div>
                <p className="text-[12px] text-gray-400 leading-relaxed">{selectedFeature.description}</p>
                <div className="flex items-center gap-4 text-[11px] font-bold text-gray-400 pt-2">
                  <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-[#C89B3C]" /> {selectedFeature.duration || '60 mins'}</span>
                  <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-[#C89B3C]" /> Max Capacity: {selectedFeature.capacity} Pax</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-[13px]">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[13px] text-white font-medium focus:outline-none focus:border-[#C89B3C] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">
                    Number of Guests
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={selectedFeature.capacity}
                    value={guestCount}
                    onChange={(e) => setGuestCount(parseInt(e.target.value) || 1)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[13px] text-white font-medium focus:outline-none focus:border-[#C89B3C] transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2 mt-2">
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400">
                    Activity Time Slots &amp; Availability
                  </label>
                  {loadingSlots && (
                    <span className="text-[10px] text-[#C89B3C] flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" /> Checking slot status...
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                  {displaySlots.map((slotInfo) => {
                    const isFull = slotInfo.isBooked || slotInfo.spotsLeft < guestCount;
                    const isSelected = timeSlot === slotInfo.timeSlot;
                    return (
                      <button
                        key={slotInfo.timeSlot}
                        type="button"
                        disabled={isFull}
                        onClick={() => setTimeSlot(slotInfo.timeSlot)}
                        className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                          isFull
                            ? 'bg-red-500/10 border-red-500/20 text-gray-400 cursor-not-allowed opacity-75'
                            : isSelected
                            ? 'bg-[#C89B3C] border-[#C89B3C] text-white shadow-lg shadow-[#C89B3C]/20'
                            : 'bg-white/5 border-white/10 text-gray-300 hover:border-[#C89B3C]/50 hover:text-white'
                        }`}
                      >
                        <span className="text-[12px] font-bold">{slotInfo.timeSlot}</span>
                        <span
                          className={`text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-md ${
                            isFull
                              ? 'bg-red-500/20 text-red-400'
                              : isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-[#C89B3C]/10 text-[#C89B3C]'
                          }`}
                        >
                          {isFull ? 'Booked / Full' : `${slotInfo.spotsLeft} spot${slotInfo.spotsLeft !== 1 ? 's' : ''} left`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2 mt-2">
                  Special Notes / Preferences
                </label>
                <textarea
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  rows={2}
                  placeholder="E.g. Dietary preferences, preferred spa pressure, anniversary setup..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-[13px] text-white font-medium placeholder:text-gray-500 focus:outline-none focus:border-[#C89B3C] resize-none transition-colors"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-[12px] font-medium">
                  {error}
                </div>
              )}

              <Button
                onClick={handleBook}
                disabled={submitting}
                className="w-full h-14 bg-[#C89B3C] hover:bg-[#B8860B] text-white rounded-xl font-bold text-[13px] gap-2 shadow-xl shadow-[#C89B3C]/20 transition-all mt-4"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Confirming Reservation...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Confirm Experience Reservation (₹{selectedFeature.price.toLocaleString()})
                  </>
                )}
              </Button>
            </div>
          ) : loading ? (
            <div className="py-16 text-center flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
              <p className="text-[13px] font-medium text-gray-400">Loading resort experiences &amp; spa treatments...</p>
            </div>
          ) : (
            /* Experience Catalog Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(categoryFilter && categoryFilter !== 'ALL' 
                ? features.filter(f => f.category === categoryFilter) 
                : features).map((feat) => (
                <div
                  key={feat.id}
                  className="bg-white/5 border border-white/10 hover:border-[#C89B3C]/50 hover:bg-white/10 rounded-2xl p-5 flex flex-col justify-between transition-all group hover:shadow-xl hover:shadow-[#C89B3C]/10"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[14px] font-bold text-white group-hover:text-[#C89B3C] transition-colors leading-snug">
                        {feat.name}
                      </h3>
                      <Badge variant="outline" className="bg-[#C89B3C]/10 text-[#C89B3C] border-[#C89B3C]/30 text-[9px] uppercase tracking-wider shrink-0 font-bold px-2 py-0.5">
                        {feat.category}
                      </Badge>
                    </div>
                    <p className="text-[12px] text-gray-400 line-clamp-2 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10 mt-4 flex items-center justify-between">
                    <div>
                      <span className="text-[14px] font-bold text-white">
                        ₹{feat.price.toLocaleString()}
                      </span>
                      <p className="text-[11px] font-medium text-gray-500 mt-0.5">{feat.duration || '60 mins'}</p>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => setSelectedFeature(feat)}
                      className="bg-[#C89B3C] hover:bg-[#B8860B] text-white rounded-xl text-[12px] font-bold px-4 py-2 h-auto"
                    >
                      Book Session
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
