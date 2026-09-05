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
  onBookingSuccess?: () => void;
}

export default function ResortExperiencesModal({
  isOpen,
  onClose,
  roomCode,
  onBookingSuccess
}: ResortExperiencesModalProps) {
  const [features, setFeatures] = React.useState<ResortFeatureItem[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [selectedFeature, setSelectedFeature] = React.useState<ResortFeatureItem | null>(null);
  const [bookingDate, setBookingDate] = React.useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [timeSlot, setTimeSlot] = React.useState<string>('4:30 PM');
  const [guestCount, setGuestCount] = React.useState<number>(2);
  const [specialRequests, setSpecialRequests] = React.useState<string>('');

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
      setSuccessMsg(null);
      setError(null);
    }
  }, [isOpen, fetchFeatures]);

  if (!isOpen) return null;

  const handleBook = async () => {
    if (!selectedFeature) return;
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
          specialRequests: specialRequests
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

  const timeSlots = [
    '09:00 AM', '11:30 AM', '02:00 PM', '04:30 PM', '06:00 PM', '08:00 PM'
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] text-white">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Resort Experiences &amp; Spa</h2>
              <p className="text-xs text-slate-400">Curated luxury activities &amp; holistic wellness sessions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {successMsg ? (
            <div className="p-8 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
              <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
              <h3 className="text-lg font-bold text-emerald-300">Experience Booked!</h3>
              <p className="text-xs text-emerald-200/80">{successMsg}</p>
            </div>
          ) : selectedFeature ? (
            /* Booking Details Form */
            <div className="space-y-5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedFeature(null)}
                className="text-slate-400 hover:text-white text-xs -ml-2 rounded-xl"
              >
                &larr; Back to Experiences
              </Button>

              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">{selectedFeature.name}</h3>
                  <span className="text-sm font-bold text-emerald-400">₹{selectedFeature.price.toLocaleString()}</span>
                </div>
                <p className="text-xs text-slate-400">{selectedFeature.description}</p>
                <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-teal-400" /> {selectedFeature.duration || '60 mins'}</span>
                  <span className="flex items-center gap-1"><Users className="h-3 w-3 text-teal-400" /> Max Capacity: {selectedFeature.capacity} Pax</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1.5">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1.5">
                    Number of Guests
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={selectedFeature.capacity}
                    value={guestCount}
                    onChange={(e) => setGuestCount(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1.5">
                  Available Time Slots
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {timeSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`p-2 rounded-xl border text-center transition-all text-xs font-medium ${
                        timeSlot === slot
                          ? 'bg-teal-600 border-teal-500 text-white shadow-md'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1.5">
                  Special Notes / Preferences
                </label>
                <textarea
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  rows={2}
                  placeholder="E.g. Dietary preferences, preferred spa pressure, anniversary setup..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500 resize-none"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <Button
                onClick={handleBook}
                disabled={submitting}
                className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-xl py-3 font-semibold text-xs gap-2 shadow-lg shadow-teal-900/20"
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
            <div className="py-12 text-center flex flex-col items-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-teal-400" />
              <p className="text-xs text-slate-400">Loading resort experiences &amp; spa treatments...</p>
            </div>
          ) : (
            /* Experience Catalog Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {features.map((feat) => (
                <div
                  key={feat.id}
                  className="bg-slate-950 border border-slate-800/90 hover:border-teal-500/50 rounded-2xl p-4 flex flex-col justify-between transition-all group hover:shadow-xl hover:shadow-teal-950/20"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-white group-hover:text-teal-400 transition-colors leading-snug">
                        {feat.name}
                      </h3>
                      <Badge variant="outline" className="bg-teal-500/10 text-teal-400 border-teal-500/30 text-[9px] shrink-0">
                        {feat.category}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-800/80 mt-3 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-emerald-400">
                        ₹{feat.price.toLocaleString()}
                      </span>
                      <p className="text-[10px] text-slate-500">{feat.duration || '60 mins'}</p>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => setSelectedFeature(feat)}
                      className="bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs px-3 py-1.5 font-medium"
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
