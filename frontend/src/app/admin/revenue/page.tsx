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
  ArrowRight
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
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-300 font-bold flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-amber-400" /> Real-time Elasticity Engine
            </span>
            <span className="text-[11px] text-slate-500">• RevPAR Optimization Active</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetrainModel}
              disabled={retraining || loading}
              className="rounded-xl border-slate-700 text-slate-200 gap-1.5 text-xs h-8 hover:bg-slate-800"
            >
              <Sparkles className={`h-3 w-3 text-purple-400 ${retraining ? 'animate-spin' : ''}`} />
              <span>{retraining ? 'Retraining...' : 'Re-Train Model'}</span>
            </Button>
            <Button
              variant="gradient"
              size="sm"
              onClick={handleApplyRates}
              disabled={loading || applying}
              className="rounded-xl font-bold gap-1.5 text-xs h-8 shadow-md shadow-emerald-500/20"
            >
              <Zap className="h-3 w-3" />
              <span>{applying ? 'Applying...' : 'Deploy Rates'}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Model Self-Training Telemetry Banner */}
      {metrics?.modelTelemetry && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-slate-900 border border-purple-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white font-display">
                  Self-Training Engine: {metrics.modelTelemetry?.version || 'v2.5'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {metrics.modelTelemetry?.accuracyScore || 94.8}% Accuracy
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Auto-Weekly Cycle
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Trained on {metrics.modelTelemetry?.sampleSize || 1450} guest stay conversion samples. Weights: Occ ({((metrics.modelTelemetry?.weights?.occupancy || 0.35) * 100).toFixed(0)}%), Vel ({((metrics.modelTelemetry?.weights?.velocity || 0.12) * 100).toFixed(0)}%), Wkd ({((metrics.modelTelemetry?.weights?.weekend || 0.25) * 100).toFixed(0)}%), Szn ({((metrics.modelTelemetry?.weights?.seasonality || 0.20) * 100).toFixed(0)}%).
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[11px] text-slate-400">
              Last Trained: <span className="text-slate-200 font-mono">{metrics.modelTelemetry?.lastTrainedAt?.slice(0, 10) || 'Today'}</span>
            </div>
            <div className="text-[10px] text-purple-300 font-medium mt-0.5">
              Next Auto-Retrain: {metrics.modelTelemetry?.nextRetrainDate?.slice(0, 10) || 'In 7 Days'}
            </div>
          </div>
        </div>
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
        {/* RevPAR Card */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-xl relative overflow-hidden backdrop-blur-sm">
          <div className="absolute top-0 right-0 w-28 h-28 bg-emerald-500/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                RevPAR (Rev Per Avail Room)
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <div className="text-2xl font-bold text-white font-display">
                  ₹{metrics?.projectedRevPAR?.toLocaleString('en-IN') || '—'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Base: ₹{metrics?.currentRevPAR?.toLocaleString('en-IN') || '—'}
                </div>
              </div>
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] gap-0.5">
                <ArrowUpRight className="h-3 w-3" /> +{metrics?.estimatedLiftPercent || 0}%
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* ADR Card */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-xl relative overflow-hidden backdrop-blur-sm">
          <div className="absolute top-0 right-0 w-28 h-28 bg-blue-500/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Average Daily Rate (ADR)
              </span>
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <Layers className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <div className="text-2xl font-bold text-white font-display">
                  ₹{metrics?.projectedADR?.toLocaleString('en-IN') || '—'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Base ADR: ₹{metrics?.currentADR?.toLocaleString('en-IN') || '—'}
                </div>
              </div>
              <span className="text-xs font-semibold text-blue-400">
                Optimized
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Occupancy Card */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-xl relative overflow-hidden backdrop-blur-sm">
          <div className="absolute top-0 right-0 w-28 h-28 bg-purple-500/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Projected Occupancy
              </span>
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <Building className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <div className="text-2xl font-bold text-white font-display">
                  {metrics?.projectedOccupancy || 0}%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Current: {metrics?.currentOccupancy || 0}%
                </div>
              </div>
              <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-[10px]">
                High Pacing
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Est. Revenue Lift Card */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-xl relative overflow-hidden backdrop-blur-sm">
          <div className="absolute top-0 right-0 w-28 h-28 bg-amber-500/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Est. Monthly Rev Lift
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-amber-400 font-display">
                +₹{metrics?.estimatedMonthlyLiftAmount?.toLocaleString('en-IN') || '0'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Total Projected: ₹{metrics?.projectedMonthlyRevenue?.toLocaleString('en-IN') || '—'}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI General Manager Executive Memo */}
      <Card className="border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900/95 to-emerald-950/30 shadow-xl backdrop-blur-md">
        <CardContent className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 border border-emerald-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                AI Executive Memo for General Manager
              </div>
              <p className="text-sm text-slate-200 mt-1 leading-relaxed">
                {metrics?.executiveSummary || 'Analyzing current resort booking pace and demand curve elasticity...'}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={handleApplyRates}
            disabled={loading || applying}
            className="shrink-0 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-md shadow-emerald-600/30 gap-1.5 px-4 h-9"
          >
            Deploy Recommended Rates <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardContent>
      </Card>

      {/* 7-Day Demand Curve & Pricing Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white font-display">
              7-Day Demand Forecast & Room Pricing Matrix
            </h2>
            <p className="text-xs text-slate-400">
              Select a date to view category-specific rate recommendations and pricing elasticity.
            </p>
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Surge</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> High</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-500" /> Normal</span>
          </div>
        </div>

        {/* Date Selector Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
          {metrics?.dailyProjections.map((p, idx) => {
            const isSelected = idx === selectedDayIndex;
            return (
              <button
                key={p.date}
                onClick={() => setSelectedDayIndex(idx)}
                className={`p-3 rounded-2xl border text-left transition-all duration-200 relative ${
                  isSelected
                    ? 'bg-slate-800/90 border-emerald-500 shadow-lg shadow-emerald-500/10'
                    : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/50 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400">{p.dayOfWeek}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                    p.demandLevel === 'SURGE'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : p.demandLevel === 'HIGH'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {p.demandLevel}
                  </span>
                </div>
                <div className="text-xs font-semibold text-white mt-1">
                  {p.date.slice(5)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
                  <span>Occ: {p.occupancyRate}%</span>
                  <span className="text-emerald-400 font-medium">{Math.round(p.demandScore * 100)} score</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Detailed Room Rates Table for Selected Day */}
        {selectedDay && (
          <Card className="border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
            <CardHeader className="p-4 sm:p-5 border-b border-slate-800/80 bg-slate-950/40 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
                  <span>Dynamic Rate Breakdown for {selectedDay.dayOfWeek}, {selectedDay.date}</span>
                  <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400 bg-emerald-500/10">
                    Demand Score: {selectedDay.demandScore}
                  </Badge>
                </CardTitle>
                <p className="text-xs text-slate-400 mt-0.5">
                  Projected occupancy: {selectedDay.occupancyRate}% | Pacing elasticity active
                </p>
              </div>

              <Button
                size="sm"
                variant="gradient"
                onClick={handleApplyRates}
                disabled={applying}
                className="h-8 text-xs rounded-xl gap-1.5"
              >
                <Sparkles className="h-3 w-3" />
                {applying ? 'Applying...' : `Apply Rates for ${selectedDay.dayOfWeek}`}
              </Button>
            </CardHeader>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Room Category</th>
                    <th className="py-3 px-4 font-semibold">Current Base Rate</th>
                    <th className="py-3 px-4 font-semibold">AI Recommended Rate</th>
                    <th className="py-3 px-4 font-semibold">RevPAR Lift Delta</th>
                    <th className="py-3 px-4 font-semibold">Elasticity Tier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {selectedDay.roomRates.map(rate => (
                    <tr key={rate.roomType} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          {rate.roomType}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 font-mono">
                        ₹{rate.basePrice.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <span className="text-white font-bold text-sm bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                          ₹{rate.recommendedPrice.toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 font-semibold ${
                          rate.delta >= 0 ? 'text-emerald-400' : 'text-amber-400'
                        }`}>
                          {rate.delta >= 0 ? '+' : ''}₹{rate.delta.toLocaleString('en-IN')} ({rate.deltaPercent >= 0 ? '+' : ''}{rate.deltaPercent}%)
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-[11px] text-slate-400">
                          {rate.roomType === 'STANDARD' ? 'Moderate Elasticity (0.30)' :
                           rate.roomType === 'DELUXE' ? 'Balanced Elasticity (0.38)' :
                           rate.roomType === 'SUITE' ? 'High Margin Elasticity (0.48)' : 'Premium Inelastic (0.60+)'}
                        </span>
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
