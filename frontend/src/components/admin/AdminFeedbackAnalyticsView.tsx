'use client';

import * as React from 'react';
import {
  MessageSquareHeart,
  Sparkles,
  RefreshCw,
  Star,
  Users,
  TrendingUp,
  Smile,
  Meh,
  Frown,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Code2,
  Copy,
  Zap,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Building2,
  Eye,
  Send
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo } from '@/lib/utils/utils';

export function AdminFeedbackAnalyticsView() {
  const [data, setData] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [simulating, setSimulating] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [selectedRawPayload, setSelectedRawPayload] = React.useState<any>(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/feedback/analytics');
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
    } catch (e) {
      console.error('Failed to fetch feedback analytics:', e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(() => {
      fetch('/api/admin/feedback/analytics')
        .then((res) => res.json())
        .then((json) => {
          if (json.success) setData(json.data);
        })
        .catch(console.error);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const triggerSimulatedWebhook = async () => {
    setSimulating(true);
    try {
      const res = await fetch('/api/webhooks/tally/test-sample', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        await fetchAnalytics();
      }
    } catch (e) {
      console.error('Failed to trigger simulated webhook:', e);
    } finally {
      setSimulating(false);
    }
  };

  const copyWebhookUrl = () => {
    const webhookUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/tally` : 'http://localhost:3000/api/webhooks/tally';
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const stats = data?.stats || {
    totalSubmissions: 0,
    csatScore: 0,
    npsScore: 0,
    promotersCount: 0,
    passivesCount: 0,
    detractorsCount: 0,
    promotersPct: 0,
    staffScoreAvg: 0,
    roomScoreAvg: 0,
    foodScoreAvg: 0,
    overallRatingAvg: 0,
    positiveCount: 0,
    neutralCount: 0,
    negativeCount: 0,
  };

  const feedbacks = data?.feedbacks || [];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 font-sans">
      {/* Top Banner & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#1A1D20] via-[#2D3136] to-[#1A1D20] p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-[#D4AF37]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-bold tracking-widest uppercase">
            <Zap className="h-4 w-4" /> Live Webhook & Sentiment Engine
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight font-display">
            Guest Satisfaction & Tally Analytics
          </h2>
          <p className="text-sm text-gray-300 font-medium max-w-xl">
            Real-time POST payloads parsed into Neon DB PostgreSQL with automated AI NLP sentiment analysis & staff hospitality ratings.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 self-start md:self-auto">
          <a href="https://tally.so/r/rj4oXM" target="_blank" rel="noopener noreferrer">
            <Button className="rounded-full bg-[#D4AF37] hover:bg-[#B8860B] text-white font-bold gap-2 shadow-lg h-11 px-5 text-sm">
              <ExternalLink className="h-4 w-4" /> Open Tally Form
            </Button>
          </a>

          <Button
            variant="outline"
            onClick={fetchAnalytics}
            disabled={loading}
            className="rounded-full border-white/20 bg-white/10 text-white hover:bg-white/20 font-bold gap-2 h-11 px-4 text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Live CSAT Score */}
        <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl overflow-hidden">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Live CSAT Score</span>
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Smile className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-[#1A1D20] font-display">{stats.csatScore}%</span>
              <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-none font-bold text-[10px]">
                Customer-Friendly
              </Badge>
            </div>
            <p className="text-xs text-gray-500 mt-2 font-medium">
              Based on {stats.totalSubmissions} live webhook submissions
            </p>
          </CardContent>
        </Card>

        {/* KPI 2: Net Promoter Score (NPS) */}
        <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl overflow-hidden">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Net Promoter Score (NPS)</span>
              <div className="w-8 h-8 rounded-full bg-amber-50 text-[#D4AF37] flex items-center justify-center font-bold">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-[#1A1D20] font-display">+{stats.npsScore}</span>
              <span className="text-xs font-semibold text-gray-500">({stats.promotersPct}% Promoters)</span>
            </div>
            <div className="w-full bg-gray-100 h-2 rounded-full mt-3 overflow-hidden flex">
              <div style={{ width: `${stats.promotersPct}%` }} className="bg-emerald-500 h-full" />
              <div style={{ width: `${100 - stats.promotersPct}%` }} className="bg-amber-400 h-full" />
            </div>
          </CardContent>
        </Card>

        {/* KPI 3: Staff Hospitality Score */}
        <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl overflow-hidden">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Staff Hospitality</span>
              <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                <Star className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-[#1A1D20] font-display">{stats.staffScoreAvg}</span>
              <span className="text-xs text-gray-400 font-bold">/ 5.0</span>
            </div>
            <div className="flex items-center gap-1 text-amber-400 mt-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`h-3.5 w-3.5 ${s <= Math.round(stats.staffScoreAvg) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`}
                />
              ))}
              <span className="text-[11px] text-gray-500 font-bold ml-1">Exceeding Expectations</span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 4: Sentiment Breakdown */}
        <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl overflow-hidden">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Sentiment Pulse</span>
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <MessageSquareHeart className="h-4 w-4" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center mt-1">
              <div className="bg-emerald-50 p-2 rounded-xl">
                <div className="text-lg font-bold text-emerald-700 font-display">{stats.positiveCount}</div>
                <div className="text-[10px] font-bold text-emerald-600 uppercase">Positive</div>
              </div>
              <div className="bg-gray-100 p-2 rounded-xl">
                <div className="text-lg font-bold text-gray-700 font-display">{stats.neutralCount}</div>
                <div className="text-[10px] font-bold text-gray-600 uppercase">Neutral</div>
              </div>
              <div className="bg-rose-50 p-2 rounded-xl">
                <div className="text-lg font-bold text-rose-700 font-display">{stats.negativeCount}</div>
                <div className="text-[10px] font-bold text-rose-600 uppercase">Negative</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Full Width Matrix Scores */}
      <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl">
        <CardHeader className="pb-3 border-b border-gray-100">
          <CardTitle className="text-base font-bold text-[#1A1D20] flex items-center justify-between">
            <span>Resort Service Matrix Ratings</span>
            <Badge variant="outline" className="text-xs font-semibold">Live Tally Ratings</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          {/* Metric 1: Staff Hospitality */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-[#1A1D20]">
              <span>Staff Hospitality & Concierge</span>
              <span>{stats.staffScoreAvg} / 5.0 ({Math.round((stats.staffScoreAvg / 5) * 100)}%)</span>
            </div>
            <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
              <div style={{ width: `${(stats.staffScoreAvg / 5) * 100}%` }} className="bg-[#D4AF37] h-full rounded-full transition-all duration-500" />
            </div>
          </div>

          {/* Metric 2: Room Quality & Comfort */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-[#1A1D20]">
              <span>Room Comfort & Cleanliness</span>
              <span>{stats.roomScoreAvg} / 5.0 ({Math.round((stats.roomScoreAvg / 5) * 100)}%)</span>
            </div>
            <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
              <div style={{ width: `${(stats.roomScoreAvg / 5) * 100}%` }} className="bg-emerald-500 h-full rounded-full transition-all duration-500" />
            </div>
          </div>

          {/* Metric 3: Food & Beverage */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-[#1A1D20]">
              <span>Dining & Restaurant Experience</span>
              <span>{stats.foodScoreAvg} / 5.0 ({Math.round((stats.foodScoreAvg / 5) * 100)}%)</span>
            </div>
            <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
              <div style={{ width: `${(stats.foodScoreAvg / 5) * 100}%` }} className="bg-purple-500 h-full rounded-full transition-all duration-500" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Live Webhook Submissions Feed */}
      <Card className="border border-[#E5E2DC] bg-white shadow-sm rounded-2xl overflow-hidden">
        <CardHeader className="p-6 border-b border-gray-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg font-bold text-[#1A1D20] font-display flex items-center gap-2">
              <MessageSquareHeart className="h-5 w-5 text-[#D4AF37]" />
              <span>Live Guest Feedback Submissions</span>
            </CardTitle>
            <p className="text-xs text-gray-500 font-medium mt-1">
              Submissions inserted into Neon DB PostgreSQL directly via Tally Webhooks.
            </p>
          </div>
          <Badge className="bg-[#1A1D20] text-white font-bold">{feedbacks.length} Records</Badge>
        </CardHeader>

        <CardContent className="p-0">
          {feedbacks.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-50 text-[#D4AF37] flex items-center justify-center mx-auto">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-gray-700">No Webhook Submissions Yet</p>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Click "Simulate Tally Webhook" above to generate sample submissions, or submit your live Tally form!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {feedbacks.map((item: any) => (
                <div key={item.id} className="p-5 hover:bg-[#FAF9F5] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#1A1D20] text-sm">{item.guestName || 'Guest'}</span>
                      {item.roomNumber && (
                        <Badge variant="outline" className="text-[11px] font-bold border-gray-300 bg-white">
                          {item.roomNumber}
                        </Badge>
                      )}
                      <span className="text-xs text-gray-400 font-medium">&bull; {timeAgo(item.createdAt)}</span>

                      {/* Sentiment Badge */}
                      <Badge
                        className={`text-[10px] font-bold border-none px-2 py-0.5 ${
                          item.sentimentLabel === 'POSITIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.sentimentLabel === 'NEGATIVE'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {item.sentimentLabel} ({item.sentimentScore} CSAT)
                      </Badge>
                    </div>

                    {/* Matrix Scores Summary */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 font-semibold">
                      <span className="flex items-center gap-1 text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> Staff: {item.staffScore}/5
                      </span>
                      <span>Room: {item.roomScore}/5</span>
                      <span>Food: {item.foodScore}/5</span>
                      <span className="text-[#1A1D20]">NPS: {item.npsScore}/10</span>
                    </div>

                    {/* Open Text Review */}
                    {item.comments && (
                      <p className="text-xs text-gray-700 italic bg-white p-2.5 rounded-xl border border-gray-200">
                        "{item.comments}"
                      </p>
                    )}

                    {/* Intent Tags */}
                    {item.intentTags && item.intentTags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {item.intentTags.map((tag: string, idx: number) => (
                          <span key={idx} className="text-[10px] font-bold px-2 py-0.5 bg-gray-100 text-gray-700 rounded-md">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedRawPayload(item.rawPayload || item)}
                      className="rounded-full text-xs font-bold gap-1.5 border-gray-300 text-gray-700 hover:bg-white shadow-xs"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      View JSON
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Raw Payload Inspector Dialog */}
      {selectedRawPayload && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-[#1A1D20] flex items-center gap-2">
                <Code2 className="h-5 w-5 text-[#D4AF37]" />
                Tally Webhook JSON Payload
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setSelectedRawPayload(null)} className="rounded-full font-bold">
                Close
              </Button>
            </div>
            <div className="bg-gray-900 text-emerald-400 p-4 rounded-2xl overflow-x-auto max-h-96 font-mono text-xs shadow-inner">
              <pre>{JSON.stringify(selectedRawPayload, null, 2)}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
