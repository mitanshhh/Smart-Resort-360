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
  Compass,
  Clock,
  ChevronRight
} from 'lucide-react';
import ResortExperiencesModal from '@/components/guest/ResortExperiencesModal';
import type { ResortFeatureItem } from '@/types';
import { cn } from '@/lib/utils/utils';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

const SERVICE_CATEGORIES = [
  { id: 'HOUSEKEEPING', label: 'Housekeeping', icon: Sparkles },
  { id: 'ROOM_SERVICE', label: 'Dining', icon: UtensilsCrossed },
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

  const [isExperiencesModalOpen, setIsExperiencesModalOpen] = React.useState(false);
  const [features, setFeatures] = React.useState<ResortFeatureItem[]>([]);
  const [loadingFeatures, setLoadingFeatures] = React.useState<boolean>(true);
  const [selectedExperience, setSelectedExperience] = React.useState<ResortFeatureItem | null>(null);
  const [showAllActivities, setShowAllActivities] = React.useState<boolean>(false);

  React.useEffect(() => {
    async function fetchFeatures() {
      try {
        const res = await fetch('/api/guest/features');
        const data = await res.json();
        const loadedFeatures = data.data?.features || data.features || [];
        setFeatures(loadedFeatures);
      } catch (err) {
        console.error('Failed to load resort features:', err);
      } finally {
        setLoadingFeatures(false);
      }
    }
    fetchFeatures();
  }, []);

  const activitiesList = React.useMemo(() => {
    return features.filter((f) => f.category !== 'DINING');
  }, [features]);

  const displayedActivities = showAllActivities ? activitiesList : activitiesList.slice(0, 4);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 font-display">
          Resort Guest Services
        </h1>
        <p className="text-sm text-gray-500 mt-1 font-medium">
          Order 1-click room services or reserve curated resort activities &amp; experiences.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-primary text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-primary/20">
          <CheckCircle2 className="h-4 w-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Curated Resort Activities & Experiences */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#14213D] flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-[#C89B3C]" />
              Resort Activities &amp; Experiences
            </h2>
            <p className="text-xs text-gray-500 font-medium mt-0.5">
              Curated spa wellness, marine adventures &amp; private cabanas
            </p>
          </div>
          <Badge variant="outline" className="text-[10px] font-bold text-[#C89B3C] border-[#C89B3C]/30 uppercase">
            {activitiesList.length} Activities
          </Badge>
        </div>

        <div className="bg-white rounded-3xl p-3 shadow-soft flex flex-col gap-2.5">
          {loadingFeatures ? (
            <div className="p-8 text-center text-xs text-gray-500">
              <Sparkles className="h-6 w-6 text-[#C89B3C] mx-auto mb-2 animate-pulse" />
              Loading curated resort activities &amp; experiences...
            </div>
          ) : activitiesList.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-500">
              No resort activities available at this time.
            </div>
          ) : (
            <>
              {displayedActivities.map((feat) => (
                <div
                  key={feat.id}
                  onClick={() => {
                    setSelectedExperience(feat);
                    setIsExperiencesModalOpen(true);
                  }}
                  className="flex items-center gap-4 p-3 rounded-2xl bg-[#FDFBF7] border border-[#E5E1D8]/80 hover:border-[#C89B3C]/50 hover:bg-[#F9F6F0] transition-colors cursor-pointer group active:scale-[0.99]"
                >
                  <img 
                    alt={feat.name} 
                    className="w-16 h-14 rounded-xl object-cover shrink-0 shadow-sm group-hover:scale-105 transition-transform" 
                    src={
                      feat.images?.[0] ||
                      (feat.category === 'SPA'
                        ? 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?q=80&w=300&auto=format&fit=crop'
                        : feat.name.toLowerCase().includes('ski') || feat.name.toLowerCase().includes('water')
                        ? 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=300&auto=format&fit=crop'
                        : feat.name.toLowerCase().includes('cabana')
                        ? 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?q=80&w=300&auto=format&fit=crop'
                        : feat.name.toLowerCase().includes('cruise') || feat.name.toLowerCase().includes('catamaran')
                        ? 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=300&auto=format&fit=crop'
                        : 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=300&auto=format&fit=crop')
                    } 
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-[#14213D] group-hover:text-[#C89B3C] transition-colors truncate">
                        {feat.name}
                      </h4>
                      <Badge variant="outline" className="text-[9px] font-bold text-[#C89B3C] border-[#C89B3C]/30 py-0 h-4 shrink-0 uppercase">
                        {feat.category}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">
                      {feat.description}
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-400 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#C89B3C]" /> {feat.duration || '60 mins'}
                      </span>
                      <span>&bull;</span>
                      <span className="font-bold text-[#14213D]">
                        {feat.price > 0 ? `₹${feat.price.toLocaleString()}` : 'Complimentary'}
                      </span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedExperience(feat);
                      setIsExperiencesModalOpen(true);
                    }}
                    className="bg-[#C89B3C] hover:bg-[#B8860B] text-white text-[11px] font-bold rounded-xl h-8 px-3.5 shrink-0 shadow-sm"
                  >
                    Book Slot
                  </Button>
                </div>
              ))}

              {/* View All option after 4 items */}
              {activitiesList.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllActivities(!showAllActivities)}
                  className="w-full py-2.5 px-4 text-center text-xs font-bold text-primary hover:bg-[#F2EFE9] bg-[#F9F6F0] rounded-2xl transition-all border border-[#E5E1D8]/70 flex items-center justify-center gap-1.5 mt-1 active:scale-[0.99]"
                >
                  <span>
                    {showAllActivities
                      ? 'Show Less Activities'
                      : `View All (${activitiesList.length} Activities)`}
                  </span>
                  <ChevronRight
                    className={cn(
                      'w-3.5 h-3.5 transition-transform duration-200',
                      showAllActivities ? '-rotate-90' : 'rotate-90'
                    )}
                  />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Custom Request Card */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-soft border border-transparent">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#14213D] flex items-center gap-1.5">
            <Send className="h-3.5 w-3.5 text-primary" />
            Custom Guest Service Request
          </h3>
          <span className="text-[10px] font-medium text-gray-400">Direct to Staff</span>
        </div>

        <div className="space-y-3">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Describe anything specific you need for your room or stay..."
            className="w-full rounded-2xl p-3.5 text-sm border-none bg-[#F2EFE9] text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none font-medium"
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1">
              <span className="text-[9px] text-gray-400 mr-1 font-bold uppercase tracking-wider">Priority</span>
              {(['NORMAL', 'HIGH', 'URGENT'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`text-[9px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider transition-colors ${
                    priority === p
                      ? 'bg-primary text-white'
                      : 'bg-[#F2EFE9] text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="flex flex-col items-end gap-1">
              <button
                onClick={() => handleSubmit()}
                disabled={!description.trim() || submitting}
                className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-xs font-bold rounded-full shadow-[0_4px_14px_rgba(212,175,55,0.3)] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
              >
                <Send className="h-3.5 w-3.5" strokeWidth={2.5} />
                Submit
              </button>
              <p className="text-[9px] text-gray-400 font-medium flex items-center gap-1">
                <Clock className="h-3 w-3" />
                We typically reply within 10 mins.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Requests Section with Compact Pill Selector */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#14213D] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Popular 1-Click Requests
          </h3>
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Instant Dispatch</span>
        </div>

        {/* Compact, UX-Friendly Category Pill Selector */}
        <div 
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide hide-scrollbar -mx-1 px-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {SERVICE_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap active:scale-95 shrink-0 shadow-xs",
                  isActive
                    ? "bg-[#14213D] text-white ring-1 ring-[#14213D]"
                    : "bg-white text-gray-600 hover:bg-gray-50 border border-[#E5E1D8]/80"
                )}
              >
                <Icon className={cn("w-3.5 h-3.5", isActive ? "text-[#C89B3C]" : "text-gray-500")} strokeWidth={2} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Presets List */}
        <div className="bg-white rounded-3xl p-2 shadow-soft divide-y divide-[#F2EFE9] border border-transparent">
          {PRESETS[activeCategory]?.map((preset, idx) => {
            const ActiveIcon = SERVICE_CATEGORIES.find(c => c.id === activeCategory)?.icon || Sparkles;
            return (
              <button
                key={idx}
                onClick={() => handleSubmit(preset)}
                disabled={submitting}
                className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-gray-50/80 rounded-2xl transition-all text-left group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <div className="w-8 h-8 rounded-xl bg-[#F2EFE9] flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
                    <ActiveIcon className="w-4 h-4 text-gray-700 group-hover:text-primary transition-colors" strokeWidth={1.5} />
                  </div>
                  <span className="text-xs font-medium text-gray-900 group-hover:text-primary transition-colors leading-snug">
                    {preset}
                  </span>
                </div>
                
                <span className="text-[10px] font-bold text-primary bg-primary/10 group-hover:bg-primary group-hover:text-white px-2.5 py-1 rounded-full shrink-0 flex items-center gap-1 transition-all">
                  <span>Order</span>
                  <Plus className="w-3 h-3" strokeWidth={2.5} />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ResortExperiencesModal
        isOpen={isExperiencesModalOpen}
        onClose={() => {
          setIsExperiencesModalOpen(false);
          setSelectedExperience(null);
        }}
        initialFeature={selectedExperience}
        roomCode={roomParam || undefined}
        onBookingSuccess={() => {
          setIsExperiencesModalOpen(false);
          setSelectedExperience(null);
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
