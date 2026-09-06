'use client';

import * as React from 'react';
import Link from 'next/link';
import { 
  Compass, 
  ArrowLeft, 
  Clock, 
  Users, 
  Calendar, 
  CheckCircle2, 
  Sparkles, 
  Loader2, 
  ChevronRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { ResortFeatureItem } from '@/types';

export default function GuestExperiencesPage() {
  const [features, setFeatures] = React.useState<ResortFeatureItem[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = React.useState<string>('ALL');
  const [selectedFeature, setSelectedFeature] = React.useState<ResortFeatureItem | null>(null);

  // Booking Form State
  const [bookingDate, setBookingDate] = React.useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [timeSlot, setTimeSlot] = React.useState<string>('04:30 PM');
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
    fetchFeatures();
  }, [fetchFeatures]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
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
        setSuccessMsg(data.data?.message || `Successfully reserved ${selectedFeature.name}!`);
        setTimeout(() => {
          setSelectedFeature(null);
          setSuccessMsg(null);
        }, 2500);
      } else {
        setError(data.detail || 'Could not process experience booking.');
      }
    } catch (e: any) {
      console.error(e);
      setError('An error occurred while booking this experience.');
    } finally {
      setSubmitting(false);
    }
  };

  const timeSlots = [
    '09:00 AM', '11:30 AM', '02:00 PM', '04:30 PM', '06:00 PM', '08:00 PM'
  ];

  const categories = ['ALL', 'EXPERIENCE', 'SPA', 'DINING', 'WATERSPORTS'];

  const filteredFeatures = features.filter((f) => {
    if (selectedCategory === 'ALL') return true;
    return f.category?.toUpperCase() === selectedCategory;
  });

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-[#1C1C1E] p-4 sm:p-8 flex flex-col items-center font-sans">
      <div className="w-full max-w-4xl space-y-6">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link href="/guest">
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-600 hover:text-[#1C1C1E] hover:bg-[#F2EFE9] -ml-2 rounded-xl text-xs gap-1.5 font-bold"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Room
            </Button>
          </Link>
        </div>

        {/* Hero Banner */}
        <div className="rounded-3xl bg-[#14213D] text-white p-6 sm:p-8 relative overflow-hidden shadow-lg border border-white/10">
          <div className="relative z-10 space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 bg-[#C89B3C]/20 border border-[#C89B3C]/40 text-[#D4AF37] px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase">
              <Compass className="h-3.5 w-3.5" />
              Curated Guest Experiences
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-serif">
              Resort Activities &amp; Wellness Bookings
            </h1>
            <p className="text-xs text-gray-300 leading-relaxed">
              Reserve holistic spa therapies, sunset sailing charters, watersports, and exclusive cabanas. Charges are billed directly to your room folio.
            </p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none translate-x-8 translate-y-8">
            <Compass className="w-64 h-64 text-white" />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div 
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide hide-scrollbar"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-[#C89B3C] text-white shadow-sm'
                  : 'bg-white border border-[#E5E1D8] text-[#647084] hover:text-[#14213D]'
              }`}
            >
              {cat === 'ALL' ? 'All Offerings' : cat}
            </button>
          ))}
        </div>

        {/* Features Content */}
        {loading ? (
          <div className="p-16 text-center flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
            <p className="text-sm font-medium text-gray-500">Loading experiences &amp; time slots...</p>
          </div>
        ) : filteredFeatures.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-white border border-[#E5E1D8] space-y-3 shadow-soft">
            <Compass className="h-10 w-10 text-[#C89B3C] mx-auto opacity-80" />
            <h3 className="text-base font-bold text-[#14213D]">No experiences available</h3>
            <p className="text-xs text-[#647084]">Please check back shortly or consult your concierge.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredFeatures.map((feat) => {
              const firstImage = feat.images && feat.images.length > 0 ? feat.images[0] : null;
              return (
                <div
                  key={feat.id}
                  className="bg-white rounded-3xl border border-[#E5E1D8] overflow-hidden shadow-soft hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Image Header */}
                    <div className="h-48 w-full bg-[#F5F2EC] relative overflow-hidden">
                      {firstImage ? (
                        <img
                          src={firstImage}
                          alt={feat.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#C89B3C]/40">
                          <Compass className="h-12 w-12" />
                        </div>
                      )}

                      <div className="absolute top-3 left-3">
                        <Badge className="bg-[#14213D] text-white text-[10px] font-bold border-none">
                          {feat.category || 'EXPERIENCE'}
                        </Badge>
                      </div>

                      <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full shadow-sm text-[#14213D] font-bold text-xs">
                        {feat.price > 0 ? (
                          <>₹{feat.price.toLocaleString('en-IN')}</>
                        ) : (
                          <span className="text-emerald-600">Complimentary</span>
                        )}
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 space-y-3">
                      <div>
                        <h3 className="text-base font-bold text-[#14213D] tracking-tight">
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
                          <span>Max {feat.capacity} Guests</span>
                        </div>
                      </div>

                      <div className="text-[10px] text-[#7E8B9E] font-medium">
                        Schedule: {feat.availabilitySchedule || 'Daily availability'}
                      </div>
                    </div>
                  </div>

                  {/* Booking Action */}
                  <div className="p-5 pt-0">
                    <Button
                      onClick={() => {
                        setSelectedFeature(feat);
                        setGuestCount(Math.min(2, feat.capacity));
                        setError(null);
                        setSuccessMsg(null);
                      }}
                      className="w-full rounded-2xl bg-[#C89B3C] hover:bg-[#B08732] text-white text-xs font-bold h-11 gap-1.5 shadow-sm"
                    >
                      <Calendar className="h-4 w-4" />
                      Reserve Time Slot
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Booking Modal / Dialog */}
        {selectedFeature && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans animate-in fade-in duration-200">
            <div className="bg-white border border-[#E5E1D8] w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl p-6 space-y-5 text-[#14213D] max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between border-b border-[#E5E1D8] pb-4">
                <div>
                  <Badge className="bg-[#14213D] text-white text-[10px] font-bold border-none mb-1">
                    {selectedFeature.category}
                  </Badge>
                  <h2 className="text-lg font-bold tracking-tight text-[#14213D]">
                    {selectedFeature.name}
                  </h2>
                  <p className="text-xs text-[#647084] mt-0.5">
                    {selectedFeature.price > 0
                      ? `₹${selectedFeature.price.toLocaleString('en-IN')} per session • Direct room charge`
                      : 'Complimentary resort amenity'}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedFeature(null)}
                  className="text-gray-400 hover:text-black text-xl font-bold p-1 leading-none"
                >
                  &times;
                </button>
              </div>

              {successMsg ? (
                <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                  <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
                  <h3 className="text-base font-bold text-emerald-800">Booking Confirmed!</h3>
                  <p className="text-xs text-emerald-700">{successMsg}</p>
                </div>
              ) : (
                <form onSubmit={handleBook} className="space-y-4 text-xs">
                  {error && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-[#647084] block mb-1">
                        Preferred Date
                      </label>
                      <Input
                        type="date"
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="bg-white border-[#E5E1D8] text-[#14213D] text-xs h-10 rounded-xl"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-bold text-[#647084] block mb-1">
                        Guest Count (Max {selectedFeature.capacity})
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={selectedFeature.capacity}
                        value={guestCount}
                        onChange={(e) => setGuestCount(Number(e.target.value))}
                        className="bg-white border-[#E5E1D8] text-[#14213D] text-xs h-10 rounded-xl font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-[#647084] block mb-1.5">
                      Select Available Time Slot
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {timeSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTimeSlot(slot)}
                          className={`p-2 rounded-xl border text-center transition-all text-xs font-bold ${
                            timeSlot === slot
                              ? 'bg-[#C89B3C] border-[#C89B3C] text-white shadow-sm'
                              : 'bg-[#FAF9F5] border-[#E5E1D8] text-[#647084] hover:border-[#C89B3C]/50 hover:text-[#14213D]'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-[#647084] block mb-1">
                      Special Requests / Dietary / Preferences
                    </label>
                    <textarea
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      rows={2}
                      placeholder="e.g. Anniversary celebration, preferred massage pressure..."
                      className="w-full p-3 rounded-xl bg-white border border-[#E5E1D8] text-[#14213D] text-xs focus:outline-none focus:ring-1 focus:ring-[#C89B3C]"
                    />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-[#E5E1D8] space-y-1 text-[11px] text-[#647084]">
                    <div className="flex justify-between font-medium">
                      <span>Experience Rate</span>
                      <span className="font-mono text-[#14213D] font-bold">
                        {selectedFeature.price > 0 ? `₹${selectedFeature.price.toLocaleString('en-IN')}` : 'Complimentary'}
                      </span>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Billing Terms</span>
                      <span className="text-[#14213D]">Charged to Room Folio upon booking</span>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedFeature(null)}
                      className="rounded-xl text-xs border-[#E5E1D8] text-[#14213D]"
                    >
                      Cancel
                    </Button>

                    <Button
                      type="submit"
                      disabled={submitting}
                      className="rounded-xl text-xs font-bold bg-[#C89B3C] hover:bg-[#B08732] text-white px-5"
                    >
                      {submitting ? 'Confirming...' : 'Confirm & Reserve Slot'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
