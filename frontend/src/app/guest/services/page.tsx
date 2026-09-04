'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useRoomParam } from '@/lib/utils/room';
import { 
  Sparkles, 
  Wrench, 
  UtensilsCrossed, 
  PhoneCall, 
  Car, 
  Send, 
  CheckCircle2, 
  AlertCircle,
  Plus,
  Loader2,
  Compass
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import ResortExperiencesModal from '@/components/guest/ResortExperiencesModal';

const SERVICE_CATEGORIES = [
  { id: 'HOUSEKEEPING', label: 'Housekeeping', icon: Sparkles },
  { id: 'ROOM_SERVICE', label: 'Dining', icon: UtensilsCrossed },
  { id: 'SPA', label: 'Spa & Wellness', icon: Sparkles },
  { id: 'MAINTENANCE', label: 'Maintenance', icon: Wrench },
  { id: 'RECEPTION', label: 'Reception', icon: PhoneCall },
  { id: 'TRANSPORT', label: 'Transport', icon: Car },
];

const PRESETS: Record<string, string[]> = {
  HOUSEKEEPING: [
    '2x Extra Luxury Bath Towels',
    'Full Room Cleaning & Bed Linen Change',
    'Extra Pillows and Hypoallergenic Blanket',
    'Restock Complimentary Minibar & Water',
    'Evening Turn-down Service',
  ],
  ROOM_SERVICE: [
    'Grand Paradise Club Sandwich with Truffle Fries',
    'Caesar Salad with Grilled King Prawns',
    'Artisanal Cheese & Wine Platter',
    'Continental Breakfast for Two (8:00 AM)',
    'Tropical Fruit Smoothie & Espresso',
  ],
  SPA: [
    'Ayurvedic Full Body Herbal Massage (60 min)',
    'Aromatherapy Deep Tissue Relaxation (90 min)',
    'Couples Sunset Spa & Jacuzzi Package',
    'Rejuvenating Himalayan Salt Scrub & Facial',
    'Morning Beachside Yoga & Sound Healing',
  ],
  MAINTENANCE: [
    'Air Conditioning adjustment / not cooling',
    'Shower drain is slow',
    'TV Remote / Smart TV streaming setup',
    'Light fixture replacement',
    'WiFi connection assistance',
  ],
  RECEPTION: [
    'Arrange Late Check-Out Inquiry',
    'Wake-Up Call Request (7:00 AM)',
    'Luggage Collection Assistance',
    'Dinner Reservation at The Palm Pavilion',
  ],
  TRANSPORT: [
    'Airport Shuttle Transfer for Departure',
    'Private Beach Club Shuttle',
    'Island Catamaran Tour Booking',
    'Bicycle Rental Request (2x Bikes)',
  ],
};

function ServicesContent() {
  const router = useRouter();
  const roomParam = useRoomParam();
  const [activeCategory, setActiveCategory] = React.useState<string>('HOUSEKEEPING');
  const [isExperiencesModalOpen, setIsExperiencesModalOpen] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('cat');
      if (cat) setActiveCategory(cat);
    }
  }, []);

  const [description, setDescription] = React.useState('');
  const [priority, setPriority] = React.useState<'NORMAL' | 'HIGH' | 'URGENT'>('NORMAL');
  const [submitting, setSubmitting] = React.useState(false);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const handleSubmit = async (descToUse?: string) => {
    const desc = descToUse || description.trim();
    if (!desc || submitting) return;

    setSubmitting(true);
    setSuccessMsg(null);

    try {
      const q = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';
      const res = await fetch(`/api/guest/requests${q}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: activeCategory,
          description: desc,
          priority,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Service request submitted successfully!`);
        setDescription('');
        setTimeout(() => {
          router.push(roomParam ? `/guest/requests?room=${encodeURIComponent(roomParam)}` : '/guest/requests');
        }, 1200);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-display">
            Resort Services
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Select a category or submit a custom request for your room.
          </p>
        </div>
        <Button
          onClick={() => setIsExperiencesModalOpen(true)}
          variant="outline"
          size="sm"
          className="rounded-xl border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 text-xs font-semibold gap-1.5 shrink-0"
        >
          <Compass className="h-4 w-4 text-emerald-500" />
          Experiences (₹)
        </Button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20">
          <CheckCircle2 className="h-4 w-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Featured Experiences Shortcut Banner */}
      <div
        onClick={() => setIsExperiencesModalOpen(true)}
        className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-cyan-950/80 border border-emerald-500/30 text-white flex items-center justify-between gap-3 cursor-pointer hover:border-emerald-400/60 transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
            <Sparkles className="h-4 w-4 text-amber-300" />
          </div>
          <div>
            <p className="text-xs font-bold text-white flex items-center gap-1.5">
              Book Spa &amp; Resort Experiences
              <Badge variant="outline" className="text-[10px] text-emerald-300 border-emerald-500/40 px-1.5 py-0">
                Live Catalog
              </Badge>
            </p>
            <p className="text-[11px] text-slate-400">
              Ayurvedic massages, sunset cabanas, catamaran safari &amp; dining
            </p>
          </div>
        </div>
        <span className="text-xs text-emerald-400 font-semibold group-hover:translate-x-0.5 transition-transform shrink-0">
          Explore &rarr;
        </span>
      </div>

      {/* Categories Bar */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {SERVICE_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all text-center ${
                isActive
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-600/20 font-bold'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="text-[10px] leading-tight line-clamp-1">{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Presets List */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Popular {activeCategory.replace('_', ' ')} Requests
        </h2>

        <div className="space-y-2">
          {PRESETS[activeCategory]?.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => handleSubmit(preset)}
              disabled={submitting}
              className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 text-left transition-all flex items-center justify-between group shadow-sm active:scale-[0.99]"
            >
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                {preset}
              </span>
              <Plus className="h-4 w-4 text-slate-400 group-hover:text-emerald-500 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Custom Request Card */}
      <Card className="border-slate-200/80 dark:border-slate-800 shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-slate-900 dark:text-white">
            Custom Service Request
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder={`Describe anything specific you need for ${activeCategory.toLowerCase()}...`}
            className="w-full rounded-xl p-3 text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-slate-400 mr-1">Priority:</span>
              {(['NORMAL', 'HIGH', 'URGENT'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`text-[10px] px-2 py-1 rounded-lg font-semibold transition-all ${
                    priority === p
                      ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <Button
              onClick={() => handleSubmit()}
              variant="gradient"
              size="sm"
              disabled={!description.trim() || submitting}
              className="rounded-xl gap-1.5 text-xs shadow-md shadow-emerald-600/20"
            >
              <Send className="h-3.5 w-3.5" />
              Submit
            </Button>
          </div>
        </CardContent>
      </Card>

      <ResortExperiencesModal
        isOpen={isExperiencesModalOpen}
        onClose={() => setIsExperiencesModalOpen(false)}
        roomCode={roomParam || undefined}
        onBookingSuccess={() => {
          setIsExperiencesModalOpen(false);
          setSuccessMsg('Experience successfully booked and added to your room folio!');
        }}
      />
    </div>
  );
}

export default function ServicesPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading services...</div>}>
      <ServicesContent />
    </React.Suspense>
  );
}
