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


export function AdminRevenueView({ hideHeader = false }: { hideHeader?: boolean }) {
  // hideHeader is injected directly as a prop when used as a component inside another page
  const [metrics, setMetrics] = React.useState<RevenueMetrics | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [applying, setApplying] = React.useState(false);
  const [retraining, setRetraining] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [selectedDayIndex, setSelectedDayIndex] = React.useState<number>(0);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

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

  const handleDownloadTemplate = async () => {
    try {
      const res = await fetch('/api/admin/revenue/template');
      if (!res.ok) {
        const fallbackRes = await fetch('/api/revenue/template');
        const text = await fallbackRes.text();
        const blob = new Blob([text], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'pms_historical_revenue_template.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        return;
      }
      const text = await res.text();
      const blob = new Blob([text], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pms_historical_revenue_template.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Download template error:', e);
      alert('Could not download CSV template.');
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setSuccessMessage(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/admin/revenue/import-historical', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(data.message || 'Historical PMS records imported and model retrained!');
        await fetchRevenueData();
        setTimeout(() => setSuccessMessage(null), 6000);
      } else {
        alert(data.message || 'Failed to import historical data');
      }
    } catch (e) {
      console.error(e);
      alert('Error uploading file');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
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
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".csv,.json"
        className="hidden"
      />

      {/* Top Header or Embedded Action Bar */}
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                AI Decision-Support System
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Zap className="h-3 w-3 text-amber-400" /> Scikit-Learn ML Engine
              </span>
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight font-display mt-1">
              Revenue Intelligence &amp; Dynamic Pricing
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Algorithmic demand scoring, RevPAR optimization, historical PMS dataset retraining, and dynamic rate deployment across room inventory.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              className="rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800 gap-2 text-xs"
            >
              <ClipboardList className="h-3.5 w-3.5 text-blue-400" />
              <span>Download CSV Template</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="rounded-xl border-amber-500/40 text-amber-300 hover:bg-amber-950/40 gap-2 text-xs"
            >
              <Layers className="h-3.5 w-3.5 text-amber-400" />
              <span>{uploading ? 'Importing...' : 'Import PMS Data (CSV/JSON)'}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleRetrainModel}
              disabled={retraining || loading}
              className="rounded-xl border-purple-500/40 text-purple-300 hover:bg-purple-950/40 gap-2 text-xs"
            >
              <Sparkles className={`h-3.5 w-3.5 text-purple-400 ${retraining ? 'animate-spin' : ''}`} />
              <span>{retraining ? 'Retraining...' : 'Re-Train ML Model'}</span>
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
          <div className="flex flex-wrap items-center gap-2.5 pointer-events-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              className="rounded-full border-gray-200 bg-white text-[#1A1D20] hover:bg-gray-50 gap-2 text-sm font-bold h-10 px-5 shadow-sm"
            >
              <ClipboardList className="h-4 w-4 text-blue-600" strokeWidth={2} />
              <span>CSV Template</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="rounded-full border-gray-200 bg-white text-[#1A1D20] hover:bg-gray-50 gap-2 text-sm font-bold h-10 px-5 shadow-sm"
            >
              <Layers className="h-4 w-4 text-amber-600" strokeWidth={2} />
              <span>{uploading ? 'Importing...' : 'Import PMS Data'}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleRetrainModel}
              disabled={retraining || loading}
              className="rounded-full border-gray-200 bg-white text-[#1A1D20] hover:bg-gray-50 gap-2 text-sm font-bold h-10 px-5 shadow-sm"
            >
              <Sparkles className={`h-4 w-4 ${retraining ? 'animate-spin' : ''}`} strokeWidth={2} />
              <span>{retraining ? 'Retraining...' : 'Re-Train ML Model'}</span>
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



      {/* 12-Month Visual Analytics Graph */}
      {metrics?.monthlyProjections && metrics.monthlyProjections.length > 0 && (
        <Card className="border border-[#E5E2DC] bg-white shadow-sm overflow-hidden rounded-3xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#1A1D20] font-display flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-[#D4AF37]" strokeWidth={2} />
                <span>12-Month Revenue &amp; RevPAR Analytics Forecast</span>
              </h2>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Real-time 12-month monthly RevPAR lift and occupancy demand curve across room inventory.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-emerald-600">
                <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> RevPAR (₹)
              </span>
              <span className="flex items-center gap-1.5 text-blue-600">
                <span className="w-3 h-3 rounded bg-blue-500 inline-block" /> ADR (₹)
              </span>
              <span className="flex items-center gap-1.5 text-[#D4AF37]">
                <span className="w-3 h-3 rounded-full bg-[#D4AF37] inline-block" /> Occupancy %
              </span>
            </div>
          </div>

          {/* SVG Multi-Bar & Line Graph */}
          <div className="w-full h-56 pt-4 relative">
            <svg viewBox="0 0 1000 220" className="w-full h-full preserve-3d">
              {/* Grid Lines */}
              <line x1="40" y1="20" x2="980" y2="20" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
              <line x1="40" y1="70" x2="980" y2="70" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
              <line x1="40" y1="120" x2="980" y2="120" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
              <line x1="40" y1="170" x2="980" y2="170" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />

              {/* 12 Months Bars */}
              {metrics.monthlyProjections.map((m: any, i: number) => {
                const x = 55 + i * 77;
                const revparHeight = Math.min(Math.max((m.avgRevPAR / 55000) * 140, 15), 140);
                const adrHeight = Math.min(Math.max((m.avgADR / 120000) * 140, 10), 140);
                const isSel = i === selectedDayIndex;

                return (
                  <g key={i} onClick={() => setSelectedDayIndex(i)} className="cursor-pointer group">
                    {/* Background Selection Hover Pill */}
                    <rect
                      x={x - 22}
                      y="10"
                      width="54"
                      height="180"
                      rx="8"
                      fill={isSel ? "#FDF8E7" : "transparent"}
                      className="group-hover:fill-[#FBFBF9] transition-all"
                    />

                    {/* ADR Bar */}
                    <rect
                      x={x - 14}
                      y={180 - adrHeight}
                      width="12"
                      height={adrHeight}
                      rx="3"
                      fill="#3b82f6"
                      opacity={isSel ? 0.95 : 0.6}
                    />

                    {/* RevPAR Bar */}
                    <rect
                      x={x + 2}
                      y={180 - revparHeight}
                      width="12"
                      height={revparHeight}
                      rx="3"
                      fill="#10b981"
                      opacity={isSel ? 0.95 : 0.75}
                    />

                    {/* Month Label */}
                    <text
                      x={x}
                      y="202"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSel ? "bold" : "500"}
                      fill={isSel ? "#1A1D20" : "#64748b"}
                    >
                      {m.monthShort}
                    </text>
                  </g>
                );
              })}

              {/* Occupancy Line Overlay */}
              <path
                d={metrics.monthlyProjections.map((m: any, i: number) => {
                  const x = 55 + i * 77;
                  const y = 180 - (m.occupancyRate / 100) * 130;
                  return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                }).join(' ')}
                fill="none"
                stroke="#D4AF37"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Occupancy Dots */}
              {metrics.monthlyProjections.map((m: any, i: number) => {
                const x = 55 + i * 77;
                const y = 180 - (m.occupancyRate / 100) * 130;
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="4"
                    fill="#ffffff"
                    stroke="#D4AF37"
                    strokeWidth="2.5"
                  />
                );
              })}
            </svg>
          </div>
        </Card>
      )}

      {/* 12-Month Demand Forecast & Room Pricing Matrix */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1A1D20] font-display">
              12-Month Dynamic Demand &amp; Room Pricing Matrix
            </h2>
            <p className="text-xs text-gray-500 font-medium mt-0.5">
              Select a month to view category-specific dynamic pricing recommendations based on real seeded demand data.
            </p>
          </div>
          <div className="text-[10px] text-gray-500 font-bold flex items-center gap-3 bg-white px-3 py-1.5 rounded-full border border-gray-200 shadow-sm">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Surge</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> High</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-400" /> Normal</span>
          </div>
        </div>

        {/* 12 Month Selector Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2.5">
          {(metrics?.monthlyProjections || metrics?.dailyProjections || []).map((p: any, idx: number) => {
            const isSelected = idx === selectedDayIndex;
            return (
              <button
                key={p.month || p.date || idx}
                onClick={() => setSelectedDayIndex(idx)}
                className={`p-3 rounded-2xl border text-left transition-all duration-200 relative ${
                  isSelected
                    ? 'bg-[#FDF8E7] border-[#D4AF37] shadow-sm ring-1 ring-[#D4AF37]'
                    : 'bg-white border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[11px] font-bold ${isSelected ? 'text-[#1A1D20]' : 'text-gray-500'}`}>
                    {p.monthShort || p.dayOfWeek || `M${idx+1}`}
                  </span>
                  <span className={`text-[8px] px-1 py-0.2 rounded-full font-bold uppercase ${
                    p.demandLevel === 'SURGE'
                      ? 'bg-red-50 text-red-600 border border-red-100'
                      : p.demandLevel === 'HIGH'
                      ? 'bg-blue-50 text-blue-600 border border-blue-100'
                      : 'bg-gray-100 text-gray-500'
                  }`}>
                    {p.demandLevel || 'NORM'}
                  </span>
                </div>
                <div className="text-[12px] font-bold mb-1 text-[#1A1D20] truncate">
                  {p.month || p.date?.slice(5)}
                </div>
                <div className="text-[10px] font-medium flex items-center justify-between">
                  <span className="text-gray-500">Occ: {p.occupancyRate}%</span>
                  <span className="text-emerald-600 font-bold">{Math.round((p.demandScore || 0.6) * 100)}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Detailed Room Rates Table for Selected Month */}
        {selectedDay && (
          <Card className="border border-[#E5E2DC] bg-white shadow-sm overflow-hidden rounded-3xl mt-6">
            <CardHeader className="p-5 sm:p-6 border-b border-gray-100 bg-[#FDFBF7] flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-[15px] font-bold text-[#1A1D20] flex items-center gap-3">
                  <span>Dynamic Rate Breakdown for {(selectedDay as any).month || selectedDay.date}</span>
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
                {applying ? 'Applying...' : `Apply Rates for ${(selectedDay as any).month || selectedDay.date}`}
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
                  {selectedDay.roomRates.map((rate: any) => (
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