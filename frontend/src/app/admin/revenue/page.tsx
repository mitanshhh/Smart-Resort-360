'use client';

import * as React from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  Sparkles, 
  RefreshCw, 
  ArrowUpRight, 
  Calendar, 
  Zap, 
  CheckCircle2, 
  ShieldCheck, 
  AlertCircle,
  Building,
  Layers,
  ArrowRight,
  ChevronRight,
  ClipboardList,
  BedDouble,
  Users
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { RevenueMetrics, DailyRateProjection } from '@/types/intelligence';
import type { RoomType } from '@/types/index';

export default function AdminRevenuePage(_props?: any) {
  const hideHeader = false;
  const [metrics, setMetrics] = React.useState<RevenueMetrics | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [applying, setApplying] = React.useState(false);
  const [retraining, setRetraining] = React.useState(false);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [selectedDayIndex, setSelectedDayIndex] = React.useState<number>(0);

  const fetchRevenueData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/revenue');
      const data = await res.json();
      if (data.success && data.data) {
        setMetrics(data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchRevenueData();
  }, []);

  const handleRetrainModel = async () => {
    setRetraining(true);
    setSuccessMessage(null);
    try {
      const res = await fetch('/api/admin/revenue/retrain', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(data.data?.message || 'Model weights updated with active occupancy history!');
        await fetchRevenueData();
        setTimeout(() => setSuccessMessage(null), 6000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRetraining(false);
    }
  };

  const handleApplyRates = async () => {
    if (!metrics || !metrics.dailyProjections[selectedDayIndex]) return;
    setApplying(true);
    setSuccessMessage(null);

    const targetDay = metrics.dailyProjections[selectedDayIndex];
    const rateMap: Record<string, number> = {};
    targetDay.roomRates.forEach(r => {
      rateMap[r.roomType] = r.recommendedPrice;
    });

    try {
      const res = await fetch('/api/admin/revenue/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rates: rateMap }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Dynamic rates for ${targetDay.date} (${targetDay.dayOfWeek}) successfully applied across all inventory!`);
        await fetchRevenueData();
        setTimeout(() => setSuccessMessage(null), 5000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setApplying(false);
    }
  };

  const selectedDay = metrics?.dailyProjections[selectedDayIndex];

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header or Embedded Action Bar */}
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                AI Decision-Support System
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Zap className="h-3 w-3 text-amber-400" /> Real-time Elasticity Engine
              </span>
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight font-display mt-1">
              Revenue Intelligence &amp; Dynamic Pricing
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Algorithmic demand scoring, RevPAR optimization, and 1-click dynamic rate deployment across room inventory.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetrainModel}
              disabled={retraining || loading}
              className="rounded-xl border-purple-500/40 text-purple-300 hover:bg-purple-950/40 gap-2 text-xs"
            >
              <Sparkles className={`h-3.5 w-3.5 text-purple-400 ${retraining ? 'animate-spin' : ''}`} />
              <span>{retraining ? 'Retraining...' : 'Re-Train Model'}</span>
            </Button>
            <Button
              variant="gradient"
              size="sm"
              onClick={handleApplyRates}
              disabled={loading || applying}
              className="rounded-xl text-xs gap-1.5 shadow-lg shadow-emerald-600/20 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>{applying ? 'Applying Rates...' : 'Apply Dynamic Pricing'}</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-3 -mt-6 sm:-mt-12 mb-6 relative z-20 pointer-events-none">
          <div className="flex items-center gap-2.5 pointer-events-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetrainModel}
              disabled={retraining || loading}
              className="rounded-full border-gray-200 bg-white text-[#1A1D20] hover:bg-gray-50 gap-2 text-sm font-bold h-10 px-6 shadow-sm"
            >
              <Sparkles className={`h-4 w-4 ${retraining ? 'animate-spin' : ''}`} strokeWidth={2} />
              <span>{retraining ? 'Retraining...' : 'Re-Train Model'}</span>
            </Button>
            <Button
              size="sm"
              onClick={handleApplyRates}
              disabled={loading || applying}
              className="rounded-full bg-[#D4AF37] hover:bg-[#B8860B] text-white border-none gap-2 text-sm font-bold h-10 px-6 shadow-sm"
            >
              <Zap className="h-4 w-4" strokeWidth={2} />
              <span>{applying ? 'Applying...' : 'Apply Dynamic Pricing'}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Model Self-Training Telemetry Banner */}
      {metrics?.modelTelemetry && (
        <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-3xl overflow-hidden">
          <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-[#FDF8E7] text-[#D4AF37] flex items-center justify-center shrink-0">
                <Sparkles className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[15px] font-bold text-[#1A1D20]">
                    Self-Training Engine: {metrics.modelTelemetry.version}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F4EA] text-[#137333] border border-[#A5D8A9]">
                    {metrics.modelTelemetry.accuracyScore}% Accuracy
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-600 border border-purple-100">
                    Auto-Weekly Cycle
                  </span>
                </div>
                <p className="text-[12px] text-gray-500 font-medium">
                  Trained on {metrics.modelTelemetry.sampleSize} guest stay conversion samples. Weights: Occ ({(metrics.modelTelemetry.weights.occupancy * 100).toFixed(0)}%), Vel ({(metrics.modelTelemetry.weights.velocity * 100).toFixed(0)}%), Wkd ({(metrics.modelTelemetry.weights.weekend * 100).toFixed(0)}%), Szn ({(metrics.modelTelemetry.weights.seasonality * 100).toFixed(0)}%).
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-[11px] text-gray-500 font-medium">
                Last Trained: <span className="text-[#1A1D20] font-bold">{metrics.modelTelemetry.lastTrainedAt.slice(0, 10)}</span>
              </div>
              <div className="text-[11px] text-[#1A1D20] font-bold mt-1">
                Next Auto-Retrain: {metrics.modelTelemetry.nextRetrainDate.slice(0, 10)}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Success Notification */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between animate-in fade-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setSuccessMessage(null)} className="h-6 text-xs text-emerald-400 hover:bg-emerald-500/20">
            Dismiss
          </Button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: RevPAR */}
        <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-3xl overflow-hidden">
          <CardContent className="p-5 flex flex-col justify-between h-full relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#E6F4EA] text-[#137333] flex items-center justify-center">
                  <BedDouble className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <span className="text-[11px] font-bold text-[#1A1D20] uppercase tracking-wider">REVPAR (REV PER AVAIL ROOM)</span>
              </div>
            </div>
            <div className="flex justify-between items-end">
              <div className="z-10">
                <div className="text-3xl font-bold text-[#1A1D20] font-display flex items-baseline">
                  <span className="text-xl mr-0.5">₹</span>{metrics?.projectedRevPAR?.toLocaleString('en-IN') || '—'}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[11px] text-gray-500 font-medium">
                    Base: ₹{metrics?.currentRevPAR?.toLocaleString('en-IN') || '—'}
                  </p>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#E6F4EA] text-[#137333] flex items-center gap-0.5 border border-[#A5D8A9]">
                    <ArrowUpRight className="h-3 w-3" strokeWidth={2.5} /> +{metrics?.estimatedLiftPercent || 0}%
                  </span>
                </div>
              </div>
              {/* Decorative Sparkline */}
              <div className="absolute bottom-0 right-0 w-24 h-16 pointer-events-none opacity-80">
                <svg viewBox="0 0 100 40" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                  <path d="M0,40 L0,30 Q15,20 25,25 T50,15 T75,20 T100,5 L100,40 Z" fill="url(#gradient-revpar)" opacity="0.4" />
                  <path d="M0,30 Q15,20 25,25 T50,15 T75,20 T100,5" fill="none" stroke="#137333" strokeWidth="2" strokeLinecap="round" />
                  <defs>
                    <linearGradient id="gradient-revpar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#137333" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="transparent" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPI 2: ADR */}
        <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-3xl overflow-hidden">
          <CardContent className="p-5 flex flex-col justify-between h-full relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                  <DollarSign className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <span className="text-[11px] font-bold text-[#1A1D20] uppercase tracking-wider">AVERAGE DAILY RATE (ADR)</span>
              </div>
            </div>
            <div className="flex justify-between items-end">
              <div className="z-10">
                <div className="text-3xl font-bold text-[#1A1D20] font-display flex items-baseline">
                  <span className="text-xl mr-0.5">₹</span>{metrics?.projectedADR?.toLocaleString('en-IN') || '—'}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[11px] text-gray-500 font-medium">
                    Base ADR: ₹{metrics?.currentADR?.toLocaleString('en-IN') || '—'}
                  </p>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-100">
                    Optimized
                  </span>
                </div>
              </div>
              {/* Decorative Sparkline */}
              <div className="absolute bottom-0 right-0 w-24 h-16 pointer-events-none opacity-80">
                <svg viewBox="0 0 100 40" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                  <path d="M0,40 L0,35 Q20,25 35,30 T60,20 T80,25 T100,10 L100,40 Z" fill="url(#gradient-adr)" opacity="0.4" />
                  <path d="M0,35 Q20,25 35,30 T60,20 T80,25 T100,10" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" />
                  <defs>
                    <linearGradient id="gradient-adr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="transparent" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPI 3: Occupancy */}
        <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-3xl overflow-hidden">
          <CardContent className="p-5 flex flex-col justify-between h-full relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#FDF8E7] text-[#D4AF37] flex items-center justify-center">
                  <Users className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <span className="text-[11px] font-bold text-[#1A1D20] uppercase tracking-wider">PROJECTED OCCUPANCY</span>
              </div>
              <div className="w-6 h-6 rounded-full bg-[#FDF8E7] text-[#D4AF37] flex items-center justify-center">
                <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
              </div>
            </div>
            <div className="flex justify-between items-end">
              <div className="z-10">
                <div className="text-3xl font-bold text-[#1A1D20] font-display">
                  {metrics?.projectedOccupancy || 0}%
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[11px] text-gray-500 font-medium">
                    Current: {metrics?.currentOccupancy || 0}%
                  </p>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FDF8E7] text-[#D4AF37] border border-[#F2EFE9]">
                    High Pacing
                  </span>
                </div>
              </div>
              {/* Decorative Sparkline */}
              <div className="absolute bottom-0 right-0 w-24 h-16 pointer-events-none opacity-80">
                <svg viewBox="0 0 100 40" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                  <path d="M0,40 L0,25 Q10,15 25,25 T55,10 T80,20 T100,5 L100,40 Z" fill="url(#gradient-occ)" opacity="0.4" />
                  <path d="M0,25 Q10,15 25,25 T55,10 T80,20 T100,5" fill="none" stroke="#D4AF37" strokeWidth="2" strokeLinecap="round" />
                  <defs>
                    <linearGradient id="gradient-occ" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="transparent" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPI 4: Lift */}
        <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-3xl overflow-hidden">
          <CardContent className="p-5 flex flex-col justify-between h-full relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <span className="text-[11px] font-bold text-[#1A1D20] uppercase tracking-wider">EST. MONTHLY REV LIFT</span>
              </div>
              <div className="w-6 h-6 rounded-full bg-[#1A1D20] text-white flex items-center justify-center">
                <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
              </div>
            </div>
            <div className="flex justify-between items-end">
              <div className="z-10">
                <div className="text-3xl font-bold text-[#1A1D20] font-display flex items-baseline">
                  <span className="text-xl mr-0.5 text-gray-400">+₹</span>{metrics?.estimatedMonthlyLiftAmount?.toLocaleString('en-IN') || '0'}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[11px] text-gray-500 font-medium">
                    Total Projected: ₹{metrics?.projectedMonthlyRevenue?.toLocaleString('en-IN') || '—'}
                  </p>
                </div>
              </div>
              {/* Decorative Sparkline */}
              <div className="absolute bottom-0 right-0 w-24 h-16 pointer-events-none opacity-80">
                <svg viewBox="0 0 100 40" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                  <path d="M0,40 L0,30 Q20,35 40,20 T70,25 T100,5 L100,40 Z" fill="url(#gradient-lift)" opacity="0.4" />
                  <path d="M0,30 Q20,35 40,20 T70,25 T100,5" fill="none" stroke="#9333ea" strokeWidth="2" strokeLinecap="round" />
                  <defs>
                    <linearGradient id="gradient-lift" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#9333ea" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="transparent" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI General Manager Executive Memo */}
      <Card className="border border-[#E5E2DC] bg-[#FDFBF7] shadow-sm rounded-3xl relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute top-0 right-0 w-64 h-full pointer-events-none opacity-[0.03]">
          <svg viewBox="0 0 100 100" className="w-full h-full object-cover">
            <path d="M50 0 C70 30, 90 20, 100 50 C90 80, 70 70, 50 100 C30 70, 10 80, 0 50 C10 20, 30 30, 50 0" fill="#D4AF37" />
          </svg>
        </div>
        <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-[#FDF8E7] text-[#D4AF37] flex items-center justify-center shrink-0">
              <ClipboardList className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37] mb-1">
                AI Executive Memo for General Manager
              </div>
              <p className="text-sm text-[#1A1D20] font-medium leading-relaxed max-w-4xl">
                {metrics?.executiveSummary || 'Analyzing current resort booking pace and demand curve elasticity...'}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={handleApplyRates}
            disabled={loading || applying}
            className="shrink-0 text-sm font-bold bg-[#B8860B] hover:bg-[#996515] text-white rounded-full shadow-sm gap-2 h-10 px-6"
          >
            Deploy Recommended Rates <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Button>
        </CardContent>
      </Card>

      {/* 7-Day Demand Curve & Pricing Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#1A1D20] font-display">
              7-Day Demand Forecast & Room Pricing Matrix
            </h2>
            <p className="text-[13px] text-gray-500 font-medium mt-1">
              Select a date to view category-specific rate recommendations and pricing elasticity.
            </p>
          </div>
          <div className="text-[11px] text-gray-500 font-bold flex items-center gap-3 bg-white px-3 py-1.5 rounded-full border border-gray-200">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Surge</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" /> High</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-gray-400" /> Normal</span>
          </div>
        </div>

        {/* Date Selector Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
          {metrics?.dailyProjections.map((p, idx) => {
            const isSelected = idx === selectedDayIndex;
            return (
              <button
                key={p.date}
                onClick={() => setSelectedDayIndex(idx)}
                className={`p-3.5 rounded-2xl border text-left transition-all duration-200 relative ${
                  isSelected
                    ? 'bg-[#FDF8E7] border-[#D4AF37] shadow-sm'
                    : 'bg-white border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[12px] font-bold ${isSelected ? 'text-[#1A1D20]' : 'text-gray-500'}`}>
                    {p.dayOfWeek}
                  </span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                    p.demandLevel === 'SURGE'
                      ? 'bg-red-50 text-red-600 border border-red-100'
                      : p.demandLevel === 'HIGH'
                      ? 'bg-blue-50 text-blue-600 border border-blue-100'
                      : 'bg-gray-100 text-gray-500'
                  }`}>
                    {p.demandLevel}
                  </span>
                </div>
                <div className={`text-[14px] font-bold mb-2 ${isSelected ? 'text-[#1A1D20]' : 'text-[#1A1D20]'}`}>
                  {p.date.slice(5)}
                </div>
                <div className="text-[11px] font-medium flex items-center justify-between">
                  <span className="text-gray-500">Occ: {p.occupancyRate}%</span>
                  <span className="text-emerald-600 font-bold">{Math.round(p.demandScore * 100)} score</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Detailed Room Rates Table for Selected Day */}
        {selectedDay && (
          <Card className="border border-[#E5E2DC] bg-white shadow-sm overflow-hidden rounded-3xl mt-6">
            <CardHeader className="p-5 sm:p-6 border-b border-gray-100 bg-[#FDFBF7] flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-[15px] font-bold text-[#1A1D20] flex items-center gap-3">
                  <span>Dynamic Rate Breakdown for {selectedDay.dayOfWeek}, {selectedDay.date}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F4EA] text-[#137333] border border-[#A5D8A9]">
                    Demand Score: {selectedDay.demandScore}
                  </span>
                </CardTitle>
                <p className="text-[13px] text-gray-500 font-medium mt-1">
                  Projected occupancy: {selectedDay.occupancyRate}% | Pacing elasticity active
                </p>
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={handleApplyRates}
                disabled={applying}
                className="h-9 text-sm font-bold rounded-full gap-2 px-5 bg-white border-gray-200 hover:bg-gray-50 text-[#1A1D20]"
              >
                <Sparkles className="h-4 w-4 text-[#D4AF37]" strokeWidth={2} />
                {applying ? 'Applying...' : `Apply Rates for ${selectedDay.dayOfWeek}`}
              </Button>
            </CardHeader>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-white text-gray-400 uppercase tracking-wider text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="py-4 px-6 font-bold">Room Category</th>
                    <th className="py-4 px-6 font-bold">Current Base Rate</th>
                    <th className="py-4 px-6 font-bold">AI Recommended Rate</th>
                    <th className="py-4 px-6 font-bold">RevPAR Lift Delta</th>
                    <th className="py-4 px-6 font-bold">Elasticity Tier</th>
                    <th className="py-4 px-6 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {selectedDay.roomRates.map(rate => (
                    <tr key={rate.roomType} className="hover:bg-[#FDFBF7] transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-bold text-[#1A1D20] flex items-center gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {rate.roomType}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-gray-500 font-medium">
                        ₹{rate.basePrice.toLocaleString('en-IN')}
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-[#B8860B] font-bold text-sm bg-[#FDF8E7] px-3 py-1 rounded-lg border border-[#F2EFE9]">
                          ₹{rate.recommendedPrice.toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center gap-1 font-bold ${
                          rate.delta >= 0 ? 'text-[#137333]' : 'text-amber-600'
                        }`}>
                          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                          {rate.delta >= 0 ? '₹' : '-₹'}{Math.abs(rate.delta).toLocaleString('en-IN')} ({rate.deltaPercent >= 0 ? '+' : ''}{rate.deltaPercent}%)
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-[12px] font-medium text-gray-500">
                          {rate.roomType === 'STANDARD' ? 'Moderate Elasticity (0.30)' :
                           rate.roomType === 'DELUXE' ? 'Balanced Elasticity (0.38)' :
                           rate.roomType === 'SUITE' ? 'High Margin Elasticity (0.48)' : 'Premium Inelastic (0.60+)'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <ChevronRight className="h-4 w-4 text-gray-300" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
