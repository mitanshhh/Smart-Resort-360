'use client';

import * as React from 'react';
import Link from 'next/link';
import { 
  Star, 
  MessageSquare, 
  ThumbsUp, 
  TrendingUp, 
  Heart, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ExternalLink, 
  Receipt,
  Loader2,
  RefreshCw,
  Award,
  Users
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { SurveyAnalyticsData } from '@/types';

export default function SurveyAnalytics() {
  const [data, setData] = React.useState<SurveyAnalyticsData | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/survey/admin/analytics');
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch (e) {
      console.error('Failed to fetch survey analytics:', e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="p-16 text-center space-y-4 rounded-3xl bg-slate-900/60 border border-slate-800">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400 mx-auto" />
        <p className="text-xs text-slate-400">Aggregating guest surveys and computing AI sentiment scores...</p>
      </div>
    );
  }

  if (!data || data.totalSurveys === 0) {
    return (
      <Card className="border-slate-800 bg-slate-900/90 p-12 text-center space-y-4 rounded-3xl">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
          <MessageSquare className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-bold text-white font-display">No Guest Surveys Yet</h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
          Post-stay surveys are presented to guests upon checkout and stay-ended events. As guests submit their reviews, aggregate sentiment and NPS scores will be live here.
        </p>
        <div className="pt-2">
          <Button onClick={fetchAnalytics} variant="outline" size="sm" className="rounded-xl text-xs gap-2">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Analytics
          </Button>
        </div>
      </Card>
    );
  }

  const totalSentiment = (data.sentimentDistribution.positive + data.sentimentDistribution.neutral + data.sentimentDistribution.negative) || 1;
  const positivePct = Math.round((data.sentimentDistribution.positive / totalSentiment) * 100);
  const neutralPct = Math.round((data.sentimentDistribution.neutral / totalSentiment) * 100);
  const negativePct = Math.round((data.sentimentDistribution.negative / totalSentiment) * 100);

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight font-display flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            Guest Sentiment &amp; Experience Analytics
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time aggregate feedback across {data.totalSurveys} departure surveys evaluated by AI sentiment models.
          </p>
        </div>

        <Button 
          onClick={fetchAnalytics} 
          variant="outline" 
          size="sm" 
          className="rounded-xl text-xs gap-2 border-slate-700 text-slate-300 self-start sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Feed
        </Button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* NPS Card */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Net Promoter Score (NPS)</span>
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white font-mono">{data.npsScore > 0 ? `+${data.npsScore}` : data.npsScore}</span>
            <span className="text-[11px] text-emerald-400 font-medium">
              {data.npsScore >= 50 ? 'World-Class' : data.npsScore >= 20 ? 'Strong' : 'Needs Focus'}
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Promoters: {data.promotersCount}</span>
            <span>Passives: {data.passivesCount}</span>
            <span>Detractors: {data.detractorsCount}</span>
          </div>
        </Card>

        {/* Overall Rating Card */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Average Rating</span>
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Star className="h-4 w-4 fill-amber-400" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white font-mono">{data.averageOverall}</span>
            <span className="text-xs text-slate-400 font-mono">/ 5.0</span>
          </div>
          <div className="flex items-center gap-1 mt-2 text-amber-400">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star 
                key={s} 
                className={`h-3.5 w-3.5 ${s <= Math.round(data.averageOverall) ? 'fill-amber-400' : 'text-slate-700'}`} 
              />
            ))}
          </div>
        </Card>

        {/* Recommendation Rate */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Recommendation Rate</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <ThumbsUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white font-mono">{data.recommendationRate}%</span>
            <span className="text-[11px] text-emerald-400 font-medium">Would Return</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Guests expressing positive willingness to recommend to peers.
          </p>
        </Card>

        {/* AI Sentiment Overview */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">AI Sentiment Index</span>
            <span className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400 font-mono">{positivePct}%</span>
            <span className="text-[11px] text-slate-400">Positive Tone</span>
          </div>
          <div className="mt-2 w-full h-2 rounded-full bg-slate-800 flex overflow-hidden">
            <div style={{ width: `${positivePct}%` }} className="bg-emerald-500 h-full" title={`Positive: ${positivePct}%`} />
            <div style={{ width: `${neutralPct}%` }} className="bg-amber-500 h-full" title={`Neutral: ${neutralPct}%`} />
            <div style={{ width: `${negativePct}%` }} className="bg-rose-500 h-full" title={`Negative: ${negativePct}%`} />
          </div>
        </Card>
      </div>

      {/* Category Breakdown & Sentiment Bar Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
          <CardHeader className="pb-3 border-b border-slate-800">
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-400" />
              Category Experience Scores
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            {data.categoryBreakdown.map((cat) => {
              const pct = (cat.score / cat.max) * 100;
              return (
                <div key={cat.name} className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center text-slate-300">
                    <span className="font-medium">{cat.name}</span>
                    <span className="font-mono font-bold text-amber-400">{cat.score} / 5.0</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* AI Sentiment Analysis Breakdown */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
          <CardHeader className="pb-3 border-b border-slate-800">
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              AI Natural Language Sentiment Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6 text-xs">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
                <span className="text-2xl font-bold font-mono text-emerald-400">{positivePct}%</span>
                <p className="text-[11px] font-semibold text-emerald-300 uppercase">Positive</p>
                <p className="text-[10px] text-slate-400">{data.sentimentDistribution.positive} guests</p>
              </div>

              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-1">
                <span className="text-2xl font-bold font-mono text-amber-400">{neutralPct}%</span>
                <p className="text-[11px] font-semibold text-amber-300 uppercase">Neutral</p>
                <p className="text-[10px] text-slate-400">{data.sentimentDistribution.neutral} guests</p>
              </div>

              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 space-y-1">
                <span className="text-2xl font-bold font-mono text-rose-400">{negativePct}%</span>
                <p className="text-[11px] font-semibold text-rose-300 uppercase">Negative</p>
                <p className="text-[10px] text-slate-400">{data.sentimentDistribution.negative} guests</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/60 space-y-2 text-slate-300">
              <p className="font-semibold text-white">Sentiment Engine Intelligence:</p>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Guest comments are evaluated by the Groq Llama 3.3 70B versatile model to isolate service bottlenecks, identify commended staff members, and alert management of potential service failures before reviews reach public OTAs.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Guest Feedback Table / Cards */}
      <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
        <CardHeader className="pb-3 border-b border-slate-800 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-400" />
            Recent Guest Feedback &amp; Folio Folios
          </CardTitle>
          <span className="text-xs text-slate-400 font-mono">Showing {data.recentFeedback.length} latest</span>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            {data.recentFeedback.map((fb) => (
              <div 
                key={fb.id}
                className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 hover:border-slate-600/80 transition-all space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-700/60 flex items-center justify-center text-white font-bold text-xs">
                      {fb.guestName.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-xs">{fb.guestName}</span>
                        <Badge variant="outline" className="text-slate-400 border-slate-700 text-[10px] px-1.5 py-0">
                          Room {fb.roomNumber}
                        </Badge>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {fb.createdAt ? new Date(fb.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star 
                          key={s} 
                          className={`h-3.5 w-3.5 ${s <= fb.overallRating ? 'fill-amber-400' : 'text-slate-700'}`} 
                        />
                      ))}
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      fb.sentimentLabel === 'POSITIVE'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : fb.sentimentLabel === 'NEGATIVE'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                    }`}>
                      {fb.sentimentLabel}
                    </span>
                  </div>
                </div>

                {/* Highlights and Improvements */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {fb.highlights && (
                    <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-slate-300 space-y-1">
                      <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                        <Sparkles className="h-3 w-3" /> Highlights
                      </span>
                      <p className="text-[11px] leading-relaxed italic">&ldquo;{fb.highlights}&rdquo;</p>
                    </div>
                  )}

                  {fb.improvements && (
                    <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-slate-300 space-y-1">
                      <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> Improvement Note
                      </span>
                      <p className="text-[11px] leading-relaxed italic">&ldquo;{fb.improvements}&rdquo;</p>
                    </div>
                  )}
                </div>

                {/* Footer details: tip, recommendation, direct link */}
                <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-1">
                  <div className="flex items-center gap-4">
                    <span>
                      Would Recommend: <strong className={fb.wouldRecommend ? 'text-emerald-400' : 'text-rose-400'}>{fb.wouldRecommend ? 'Yes' : 'No'}</strong>
                    </span>
                    {fb.tipAmount > 0 && (
                      <span className="text-amber-400 font-semibold flex items-center gap-1">
                        <Heart className="h-3 w-3" /> Staff Tip: ₹{Number(fb.tipAmount).toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
