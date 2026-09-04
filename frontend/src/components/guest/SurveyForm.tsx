'use client';

import * as React from 'react';
import Link from 'next/link';
import { 
  Star, 
  Sparkles, 
  CheckCircle2, 
  Send, 
  Receipt, 
  Heart, 
  ThumbsUp, 
  ThumbsDown, 
  ArrowRight, 
  ArrowLeft,
  Loader2,
  Home,
  MessageSquare,
  ShieldCheck,
  Check,
  Clock,
  Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import type { GuestSurveySubmission, SurveyQuestionItem, UsedServiceItem } from '@/types';

interface SurveyFormProps {
  stayId?: string;
  roomCode?: string;
  onCompleted?: () => void;
}

const DEFAULT_QUESTIONS: SurveyQuestionItem[] = [
  {
    id: 'q_overall',
    categoryKey: 'overall',
    label: 'Overall Resort Experience',
    description: 'How would you rate your entire stay at Celestial Resort?',
    icon: '✨',
    isDynamic: false
  },
  {
    id: 'q_room',
    categoryKey: 'room',
    label: 'Room Comfort & Housekeeping Standard',
    description: 'Suite freshness, housekeeping responsiveness, bed comfort, and suite amenities.',
    icon: '🛏️',
    isDynamic: false
  },
  {
    id: 'q_staff',
    categoryKey: 'staff',
    label: 'Staff Hospitality & Promptness',
    description: 'Courtesy, concierge speed, and attentiveness across all resort teams.',
    icon: '🤝',
    isDynamic: false
  },
  {
    id: 'q_dining',
    categoryKey: 'dining',
    label: 'In-Room Dining & Culinary Flavor',
    description: 'Taste, presentation, temperature, and delivery of meals ordered.',
    icon: '🍽️',
    isDynamic: true,
    requiredService: 'ROOM_SERVICE'
  },
  {
    id: 'q_value',
    categoryKey: 'value',
    label: 'Value for Luxury Experience',
    description: 'Overall value relative to the luxury services and comfort provided.',
    icon: '💎',
    isDynamic: false
  }
];

export default function SurveyForm({ stayId, roomCode, onCompleted }: SurveyFormProps) {
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [hasSubmitted, setHasSubmitted] = React.useState<boolean>(false);
  const [resolvedStayId, setResolvedStayId] = React.useState<string | null>(stayId || null);

  // Dynamic Questions & Services Used from Backend
  const [questions, setQuestions] = React.useState<SurveyQuestionItem[]>(DEFAULT_QUESTIONS);
  const [servicesUsed, setServicesUsed] = React.useState<UsedServiceItem[]>([]);
  
  // Dynamic Ratings Map: categoryKey -> rating (1-5)
  const [ratings, setRatings] = React.useState<Record<string, number>>({
    overall: 5,
    room: 5,
    staff: 5,
    dining: 5,
    transport: 5,
    maintenance: 5,
    spa: 5,
    value: 5
  });

  const [itemFeedback, setItemFeedback] = React.useState<Record<string, 'up' | 'down'>>({});
  const [hoveredRating, setHoveredRating] = React.useState<{ category: string; star: number } | null>(null);
  
  // Written feedback & Gratuity
  const [highlights, setHighlights] = React.useState<string>('');
  const [improvements, setImprovements] = React.useState<string>('');
  const [wouldRecommend, setWouldRecommend] = React.useState<boolean>(true);
  const [tipAmount, setTipAmount] = React.useState<number>(0);
  const [sentimentFeedback, setSentimentFeedback] = React.useState<{ label: string; score: number } | null>(null);

  // Effective room from props or storage
  const effectiveRoom = roomCode || (typeof window !== 'undefined' ? sessionStorage.getItem('active_room') || undefined : undefined);

  // Fetch survey status and dynamic services used
  React.useEffect(() => {
    const checkSurvey = async () => {
      setLoading(true);
      try {
        const q = stayId ? `?stayId=${stayId}` : (effectiveRoom ? `?roomCode=${effectiveRoom}` : '');
        const res = await fetch(`/api/survey/status${q}`);
        const data = await res.json();
        if (data.success && data.data) {
          if (data.data.hasSubmitted) {
            setHasSubmitted(true);
            if (data.data.existingSurvey) {
              const ex = data.data.existingSurvey;
              if (ex.highlights) setHighlights(ex.highlights);
              if (ex.improvements) setImprovements(ex.improvements);
              if (ex.tipAmount) setTipAmount(ex.tipAmount);
              if (ex.categoryRatings && Object.keys(ex.categoryRatings).length > 0) {
                setRatings(prev => ({ ...prev, ...ex.categoryRatings }));
              }
              if (ex.sentimentLabel) {
                setSentimentFeedback({
                  label: ex.sentimentLabel,
                  score: ex.sentimentScore || 0
                });
              }
            }
          }
          if (data.data.stayId) {
            setResolvedStayId(data.data.stayId);
          }
          if (data.data.servicesUsed) {
            setServicesUsed(data.data.servicesUsed);
          }
          if (data.data.questions && data.data.questions.length > 0) {
            setQuestions(data.data.questions);
            // Initialize ratings for all loaded questions
            const initialRatings: Record<string, number> = {};
            data.data.questions.forEach((qu: SurveyQuestionItem) => {
              initialRatings[qu.categoryKey] = 5;
            });
            setRatings((prev) => ({ ...initialRatings, ...prev }));
          }
        }
      } catch (e) {
        console.error('Failed to fetch survey status:', e);
      } finally {
        setLoading(false);
      }
    };
    checkSurvey();
  }, [stayId, effectiveRoom]);

  const handleRatingClick = (categoryKey: string, star: number) => {
    setRatings((prev) => ({ ...prev, [categoryKey]: star }));
  };

  const handleItemFeedback = (itemKey: string, thumb: 'up' | 'down') => {
    setItemFeedback((prev) => ({
      ...prev,
      [itemKey]: prev[itemKey] === thumb ? undefined : (thumb as any)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Check if dining was used
      const diningUsed = servicesUsed.find(s => s.key === 'dining')?.used;

      const payload: GuestSurveySubmission = {
        stayId: resolvedStayId || stayId,
        roomCode: roomCode,
        overallRating: ratings.overall || 5,
        roomCleanliness: ratings.room || 5,
        staffHelpfulness: ratings.staff || 5,
        foodQuality: diningUsed ? (ratings.dining || 5) : null,
        valueForMoney: ratings.value || 5,
        categoryRatings: ratings,
        itemFeedback,
        highlights: highlights.trim() || undefined,
        improvements: improvements.trim() || undefined,
        wouldRecommend,
        tipAmount
      };

      const res = await fetch('/api/survey/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setHasSubmitted(true);
        if (data.data?.survey?.sentimentLabel) {
          setSentimentFeedback({
            label: data.data.survey.sentimentLabel,
            score: data.data.survey.sentimentScore
          });
        }
        setStep(3);
        if (onCompleted) onCompleted();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const getStarLabel = (stars: number) => {
    switch (stars) {
      case 5: return 'Exceptional (5/5)';
      case 4: return 'Very Good (4/5)';
      case 3: return 'Average (3/5)';
      case 2: return 'Below Expectations (2/5)';
      case 1: return 'Needs Improvement (1/5)';
      default: return '';
    }
  };

  if (loading) {
    return (
      <Card className="border-slate-800 bg-slate-900/90 shadow-2xl text-center p-8 backdrop-blur-xl">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400 mx-auto mb-3" />
        <p className="text-xs text-slate-400 font-sans">Compiling your personalized resort departure review...</p>
      </Card>
    );
  }

  const usedServicesList = servicesUsed.filter(s => s.used);
  const unusedServicesList = servicesUsed.filter(s => !s.used);

  return (
    <div className="w-full max-w-lg mx-auto font-sans">
      {/* STEP 3: Thank You & Sentiment Score Card */}
      {step === 3 && (
        <Card className="border-slate-800 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 shadow-2xl overflow-hidden backdrop-blur-xl text-center p-6 space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/20 animate-in zoom-in-50 duration-300">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Departure Review Recorded
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight font-display">
              Thank You For Your Feedback!
            </h2>
            <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
              Your feedback helps us continuously elevate our luxury hospitality standards at Celestial Resort.
            </p>
          </div>

          {/* AI Sentiment Analysis Card */}
          {sentimentFeedback && (
            <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 text-left space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  <span>AI Hospitality Sentiment Score</span>
                </div>
                <Badge 
                  variant="outline"
                  className={
                    sentimentFeedback.label === 'POSITIVE'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                      : sentimentFeedback.label === 'NEGATIVE'
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                  }
                >
                  {sentimentFeedback.label}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {sentimentFeedback.label === 'POSITIVE'
                  ? 'Your warm comments have been shared directly with our General Manager and team leads.'
                  : sentimentFeedback.label === 'NEGATIVE'
                  ? 'Our guest relations management has flagged your points for immediate service audit.'
                  : 'Thank you for your balanced perspective. We look forward to welcoming you again!'}
              </p>
            </div>
          )}

          {/* Action CTAs */}
          <div className="pt-2 flex flex-col gap-2.5">
            <Button 
              type="button"
              onClick={() => setStep(1)}
              variant="outline" 
              size="sm" 
              className="w-full rounded-2xl py-4 text-xs gap-2 border-amber-500/40 text-amber-300 hover:bg-amber-500/10 font-semibold"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              Edit / Resubmit Feedback &amp; Ratings
            </Button>

            <Link 
              href={resolvedStayId ? `/guest/bill?stayId=${resolvedStayId}` : (roomCode ? `/guest/bill?roomCode=${encodeURIComponent(roomCode)}` : '/guest/bill')} 
              className="w-full"
            >
              <Button 
                variant="gradient" 
                size="sm" 
                className="w-full rounded-2xl py-5 text-xs gap-2 shadow-lg shadow-emerald-500/20 font-bold"
              >
                <Receipt className="h-4 w-4" />
                View Itemized Resort Folio / Bill
              </Button>
            </Link>

            <Link href="/" className="w-full">
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full rounded-2xl text-xs gap-2 border-slate-800 text-slate-400 hover:text-white"
              >
                <Home className="h-4 w-4" />
                Return to Resort Home
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {/* STEP 1 & STEP 2: The Interactive Survey Form */}
      {step < 3 && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Card className="border-slate-800 bg-slate-900/90 shadow-2xl backdrop-blur-xl overflow-hidden">
            
            {/* Header with Step Indicator */}
            <CardHeader className="border-b border-slate-800 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm sm:text-base font-bold text-white font-display">
                      Resort Departure Survey
                    </CardTitle>
                    <CardDescription className="text-[11px] text-slate-400">
                      {step === 1 ? 'Step 1: Rate services you experienced' : 'Step 2: Written feedback & gratuity'}
                    </CardDescription>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-slate-800/80 px-2.5 py-1 rounded-xl border border-slate-700">
                  <span className="text-xs font-bold text-amber-400">{step}</span>
                  <span className="text-[10px] text-slate-400">/ 2</span>
                </div>
              </div>

              {/* Previously Recorded Feedback Notice */}
              {hasSubmitted && step === 1 && (
                <div className="mt-3 p-3 rounded-2xl bg-emerald-950/60 border border-emerald-500/30 text-xs flex items-center justify-between gap-2 animate-in slide-in-from-top duration-300">
                  <span className="flex items-center gap-1.5 text-emerald-300 text-[11px] font-medium">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    Previous departure review saved. You can adjust your ratings and resubmit anytime.
                  </span>
                  <button 
                    type="button" 
                    onClick={() => setStep(3)} 
                    className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 underline shrink-0 whitespace-nowrap"
                  >
                    View Recorded &rarr;
                  </button>
                </div>
              )}

              {/* Dynamic Personalization Notice */}
              {step === 1 && (
                <div className="mt-3 p-3 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-800/60 to-emerald-500/10 border border-amber-500/20 text-xs space-y-2">
                  <div className="flex items-center gap-1.5 text-amber-300 font-bold text-[11px]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Personalized Departure Review</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    You are rating only the <strong className="text-white">{questions.length} services</strong> utilized during your stay.
                  </p>

                  {/* Badges of detected services */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    {usedServicesList.map((svc) => (
                      <span 
                        key={svc.key}
                        className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-semibold text-emerald-300 flex items-center gap-1"
                      >
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>{svc.name.split('&')[0].trim()}</span>
                      </span>
                    ))}
                    {unusedServicesList.length > 0 && (
                      <span className="text-[10px] text-slate-500 italic">
                        ({unusedServicesList.map(u => u.name.split('&')[0].trim()).join(', ')} not requested &bull; excluded)
                      </span>
                    )}
                  </div>
                </div>
              )}
            </CardHeader>

            <CardContent className="p-5 sm:p-6 space-y-6">
              {/* STEP 1: Star Ratings for Only Used Services */}
              {step === 1 && (
                <div className="space-y-5">
                  {questions.map((cat) => {
                    const currentStar = ratings[cat.categoryKey] || 5;
                    const isHovered = hoveredRating?.category === cat.categoryKey;
                    const displayStar = isHovered ? (hoveredRating?.star ?? currentStar) : currentStar;

                    return (
                      <div 
                        key={cat.id || cat.categoryKey}
                        className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 hover:border-slate-700/80 transition-all space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-0.5 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-base">{cat.icon}</span>
                              <h3 className="font-bold text-xs text-white">
                                {cat.label}
                              </h3>
                              {cat.isDynamic && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-amber-500/20 text-amber-300 font-bold uppercase">
                                  Used Service
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              {cat.description}
                            </p>

                            {/* Context items (e.g. specific dishes ordered) */}
                            {cat.contextItems && cat.contextItems.length > 0 && (
                              <div className="pt-1.5 flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] text-slate-500">Items:</span>
                                {cat.contextItems.map((item, i) => (
                                  <span 
                                    key={i}
                                    className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700/80 text-[10px] text-slate-300 flex items-center gap-1.5"
                                  >
                                    <span>{item}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleItemFeedback(item, 'up')}
                                      className={`p-0.5 rounded hover:text-emerald-400 ${itemFeedback[item] === 'up' ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}
                                      title="Loved it"
                                    >
                                      <ThumbsUp className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleItemFeedback(item, 'down')}
                                      className={`p-0.5 rounded hover:text-rose-400 ${itemFeedback[item] === 'down' ? 'text-rose-400 font-bold' : 'text-slate-500'}`}
                                      title="Needs Improvement"
                                    >
                                      <ThumbsDown className="h-3 w-3" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <span className="text-[11px] font-bold font-mono text-amber-400 shrink-0">
                            {displayStar}/5
                          </span>
                        </div>

                        {/* Interactive Star Row */}
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1 sm:gap-2">
                            {[1, 2, 3, 4, 5].map((star) => {
                              const active = star <= displayStar;
                              return (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => handleRatingClick(cat.categoryKey, star)}
                                  onMouseEnter={() => setHoveredRating({ category: cat.categoryKey, star })}
                                  onMouseLeave={() => setHoveredRating(null)}
                                  className="p-1 rounded-lg hover:scale-110 active:scale-95 transition-all focus:outline-none"
                                >
                                  <Star 
                                    className={`h-6 w-6 sm:h-7 sm:w-7 transition-colors ${
                                      active 
                                        ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]' 
                                        : 'text-slate-700 hover:text-slate-600'
                                    }`} 
                                  />
                                </button>
                              );
                            })}
                          </div>

                          <span className="text-[10px] text-slate-400 font-medium italic">
                            {getStarLabel(displayStar)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* STEP 2: Written Feedback & Gratuity */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                      What stood out during your stay? (Highlights)
                    </label>
                    <textarea
                      rows={3}
                      value={highlights}
                      onChange={(e) => setHighlights(e.target.value)}
                      placeholder="e.g. Sunset beach cabana service, rapid concierge assistance, delicious butter chicken..."
                      className="w-full rounded-2xl p-3 text-xs bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400 resize-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                      Where can we improve? (Constructive suggestions)
                    </label>
                    <textarea
                      rows={2}
                      value={improvements}
                      onChange={(e) => setImprovements(e.target.value)}
                      placeholder="e.g. Faster shuttle pickup, hotter coffee, more pool towels..."
                      className="w-full rounded-2xl p-3 text-xs bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400 resize-none"
                    />
                  </div>

                  {/* Recommendation Check */}
                  <div className="p-3 rounded-2xl bg-slate-800/40 border border-slate-800 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold text-white">Would you recommend Celestial Resort?</h4>
                      <p className="text-[10px] text-slate-400">To friends, family, and colleagues</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setWouldRecommend(true)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          wouldRecommend
                            ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        Yes, definitely!
                      </button>
                      <button
                        type="button"
                        onClick={() => setWouldRecommend(false)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          !wouldRecommend
                            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        No
                      </button>
                    </div>
                  </div>

                  {/* Gratuity Tip Preset */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-800/60 to-slate-900 border border-amber-500/20 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                      <Heart className="h-3.5 w-3.5 text-amber-400" />
                      <span>Optional Staff Appreciation Gratuity</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Recognizes the chefs, room attendants, and concierge attendants who served you.
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {[
                        { label: 'No Tip', val: 0 },
                        { label: '₹250', val: 250 },
                        { label: '₹500', val: 500 },
                        { label: '₹1,000', val: 1000 },
                      ].map((p) => {
                        const isSel = tipAmount === p.val;
                        return (
                          <button
                            key={p.val}
                            type="button"
                            onClick={() => setTipAmount(p.val)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                              isSel
                                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm shadow-amber-500/20'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>

            {/* Footer Navigation */}
            <CardFooter className="border-t border-slate-800 pt-4 flex items-center justify-between">
              {step === 2 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setStep(1)}
                  className="rounded-xl text-xs gap-1 text-slate-400 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
              ) : (
                <div />
              )}

              {step === 1 ? (
                <Button
                  type="button"
                  variant="gradient"
                  size="sm"
                  onClick={() => setStep(2)}
                  className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20 px-4 ml-auto"
                >
                  <span>Continue to Comments</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={submitting}
                  variant="gradient"
                  size="sm"
                  className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20 px-5"
                >
                  {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Submit Feedback &amp; View Bill
                </Button>
              )}
            </CardFooter>
          </Card>
        </form>
      )}
    </div>
  );
}
