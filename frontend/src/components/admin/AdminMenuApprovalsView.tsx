'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Utensils, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Scale, 
  AlertCircle, 
  Search, 
  Loader2, 
  Check, 
  X, 
  ChevronRight,
  ArrowRight,
  Sparkles,
  Info,
  ShieldCheck
} from 'lucide-react';

interface MenuChangeRequest {
  id: string;
  action: 'ADD' | 'UPDATE' | 'DELETE';
  menuItemId?: string;
  originalItem?: {
    id: string;
    name: string;
    categoryKey: string;
    categoryLabel: string;
    price: number;
    portionWeight?: string;
    dietaryType?: string;
    allergens?: string[];
    ingredients?: string[];
  };
  proposedData: any;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  submittedByName?: string;
  submittedNotes?: string;
  adminNotes?: string;
  createdAt?: string;
  reviewedAt?: string;
}

export function AdminMenuApprovalsView() {
  const [requests, setRequests] = useState<MenuChangeRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Processing modal / state
  const [activeReq, setActiveReq] = useState<MenuChangeRequest | null>(null);
  const [actionType, setActionType] = useState<'APPROVE' | 'REJECT'>('APPROVE');
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/menu/requests');
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.requests)) {
        setRequests(data.requests);
      }
    } catch (err) {
      console.error('Error fetching admin menu requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleOpenAction = (req: MenuChangeRequest, type: 'APPROVE' | 'REJECT') => {
    setActiveReq(req);
    setActionType(type);
    setAdminNotes(type === 'APPROVE' ? 'Approved for luxury dining menu.' : 'Does not meet seasonal guidelines.');
    setFeedback(null);
  };

  const handleConfirmDecision = async () => {
    if (!activeReq) return;
    setSubmitting(true);
    setFeedback(null);

    const endpoint = `/api/admin/menu/requests/${activeReq.id}/${actionType.toLowerCase()}`;
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminNotes })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setFeedback({
          type: 'success',
          msg: actionType === 'APPROVE'
            ? `Proposal approved! Changes are now live on guest dining menus.`
            : `Proposal rejected successfully.`
        });
        setTimeout(() => {
          setActiveReq(null);
          fetchRequests();
        }, 1200);
      } else {
        setFeedback({
          type: 'error',
          msg: data.detail || 'Could not process menu request.'
        });
      }
    } catch (err: any) {
      console.error(err);
      setFeedback({ type: 'error', msg: 'Network error executing menu review.' });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const matchStatus = filterStatus === 'ALL' || r.status === filterStatus;
      const pData = r.proposedData || {};
      const dishName = pData.name || r.originalItem?.name || '';
      const matchQuery = !searchQuery.trim() || 
        dishName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.submittedByName && r.submittedByName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (r.submittedNotes && r.submittedNotes.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchStatus && matchQuery;
    });
  }, [requests, filterStatus, searchQuery]);

  const pendingCount = useMemo(() => {
    return requests.filter(r => r.status === 'PENDING').length;
  }, [requests]);

  return (
    <div className="space-y-6 font-sans">
      {/* Top Banner */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E5E1D8] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#FDF7E8] text-[#C89B3C] border border-[#F2EFE9]">
              <ShieldCheck className="h-6 w-6" strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#14213D] font-display">
                Chef Menu Proposals &amp; Approvals
              </h2>
              <p className="text-xs text-[#737E93] font-medium">
                Review proposed dish additions, recipes, weights, and allergen disclosures before publishing to guests.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                filterStatus === st
                  ? 'bg-[#14213D] text-[#C89B3C] shadow-sm'
                  : 'bg-[#FAF8F5] text-gray-600 hover:bg-gray-100 border border-[#E5E1D8]'
              }`}
            >
              {st === 'ALL' ? 'All Proposals' : st}
              {st === 'PENDING' && pendingCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px]">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Requests List */}
      {loading ? (
        <div className="py-20 text-center flex flex-col items-center justify-center gap-3 bg-white rounded-3xl border border-[#E5E1D8]">
          <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
          <p className="text-sm font-medium text-gray-500">Loading chef menu change proposals...</p>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-[#E5E1D8] text-gray-400">
          <Utensils className="h-10 w-10 mx-auto text-gray-300 mb-2" />
          <p className="font-bold text-gray-700 text-sm">No proposals matching filter</p>
          <p className="text-xs text-gray-400 mt-1">Pending culinary modifications submitted by the kitchen will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => {
            const p = req.proposedData || {};
            const orig = req.originalItem;
            const isPending = req.status === 'PENDING';
            const isApproved = req.status === 'APPROVED';
            const isRejected = req.status === 'REJECTED';

            return (
              <div
                key={req.id}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E5E1D8] shadow-sm hover:shadow-md transition-all space-y-4"
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold uppercase tracking-wider ${
                        req.action === 'ADD'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.action === 'UPDATE'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {req.action} DISH
                    </span>

                    <h3 className="text-base sm:text-lg font-bold text-[#14213D] font-display">
                      {p.name || orig?.name || 'Menu Dish'}
                    </h3>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isApproved
                          ? 'bg-green-100 text-green-800'
                          : isRejected
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800 animate-pulse'
                      }`}
                    >
                      {isApproved ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Published &amp; Live
                        </>
                      ) : isRejected ? (
                        <>
                          <XCircle className="h-3 w-3" /> Rejected
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3" /> Pending Admin Decision
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-xs text-gray-500 font-medium">
                    Submitted by <strong>{req.submittedByName || 'Executive Chef'}</strong> • {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : ''}
                  </div>
                </div>

                {/* Proposal Comparison & Culinary Specs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Left: Proposal Details */}
                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E5E1D8] space-y-2">
                    <h4 className="font-bold text-[#14213D] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[#C89B3C]" />
                      Proposed Culinary Specifications
                    </h4>

                    <div className="grid grid-cols-2 gap-2 text-gray-700">
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold">Category</span>
                        <span className="font-semibold">{p.categoryLabel || p.categoryKey || orig?.categoryLabel || 'Main Course'}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold">Portion Weight / Size</span>
                        <span className="font-semibold text-gray-900 flex items-center gap-1">
                          <Scale className="h-3 w-3 text-[#C89B3C]" />
                          {p.portionWeight || orig?.portionWeight || 'Standard'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold">Price</span>
                        <span className="font-extrabold text-[#C89B3C] text-sm">
                          ₹{Number(p.price || orig?.price || 0).toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold">Dietary Classification</span>
                        <span className="font-semibold">{p.dietaryType || orig?.dietaryType || 'VEG'}</span>
                      </div>
                    </div>

                    {p.description && (
                      <p className="text-gray-600 italic pt-1">
                        &quot;{p.description}&quot;
                      </p>
                    )}

                    {p.ingredients && p.ingredients.length > 0 && (
                      <div>
                        <span className="text-gray-500 font-bold">Key Ingredients: </span>
                        <span className="text-gray-800">{p.ingredients.join(', ')}</span>
                      </div>
                    )}

                    {p.allergens && p.allergens.length > 0 && (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>Allergens Disclosed: <strong>{p.allergens.join(', ')}</strong></span>
                      </div>
                    )}
                  </div>

                  {/* Right: Original Specs or Chef Notes */}
                  <div className="p-4 rounded-2xl bg-white border border-[#E5E1D8] space-y-2 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-[#14213D] uppercase tracking-wider text-[11px] flex items-center gap-1.5 mb-2">
                        <Info className="h-3.5 w-3.5 text-blue-600" />
                        Chef Notes &amp; Justification
                      </h4>

                      {req.submittedNotes ? (
                        <p className="text-gray-700 bg-[#FAF8F5] p-3 rounded-xl border border-gray-200/60 leading-relaxed">
                          &quot;{req.submittedNotes}&quot;
                        </p>
                      ) : (
                        <p className="text-gray-400 italic">No notes provided with proposal.</p>
                      )}

                      {/* If UPDATE, show original comparison */}
                      {req.action === 'UPDATE' && orig && (
                        <div className="mt-3 pt-3 border-t border-gray-100 text-[11px] space-y-1 text-gray-500">
                          <span className="font-bold text-gray-700 block">Previous Version:</span>
                          <div className="flex justify-between">
                            <span>Old Price:</span>
                            <span className="line-through">₹{orig.price}</span>
                          </div>
                          {orig.portionWeight && (
                            <div className="flex justify-between">
                              <span>Old Weight:</span>
                              <span>{orig.portionWeight}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Admin Notes if reviewed */}
                      {req.adminNotes && (
                        <div className="mt-3 p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs">
                          <strong>Admin Review Note:</strong> {req.adminNotes}
                        </div>
                      )}
                    </div>

                    {/* Action Controls for Pending */}
                    {isPending && (
                      <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2.5">
                        <button
                          onClick={() => handleOpenAction(req, 'REJECT')}
                          className="px-4 py-2 rounded-full bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject Proposal
                        </button>
                        <button
                          onClick={() => handleOpenAction(req, 'APPROVE')}
                          className="px-5 py-2 rounded-full bg-[#14213D] hover:bg-[#1f315a] text-[#C89B3C] font-bold text-xs flex items-center gap-1.5 shadow-md transition-all active:scale-95"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve &amp; Publish to Guests
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Decision Modal */}
      {activeReq && (
        <div className="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#E5E1D8] max-w-md w-full p-6 space-y-4 text-center font-sans">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto ${
              actionType === 'APPROVE' ? 'bg-green-50 text-green-600 border border-green-200' : 'bg-red-50 text-red-600 border border-red-200'
            }`}>
              {actionType === 'APPROVE' ? <Check className="h-7 w-7" /> : <X className="h-7 w-7" />}
            </div>

            <div>
              <h3 className="text-xl font-bold text-[#14213D] font-display">
                {actionType === 'APPROVE' ? 'Approve & Publish to Guests' : 'Reject Menu Proposal'}
              </h3>
              <p className="text-xs text-[#737E93] mt-1">
                {actionType === 'APPROVE'
                  ? `Confirm approving "${activeReq.proposedData?.name || activeReq.originalItem?.name}". It will immediately appear on the guest dining ordering portal.`
                  : `Reject proposal for "${activeReq.proposedData?.name || activeReq.originalItem?.name}". The chef will see this feedback in their studio.`}
              </p>
            </div>

            <div className="text-left">
              <label className="block text-xs font-bold text-[#14213D] mb-1">
                Admin Feedback / Reason (Optional)
              </label>
              <textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                rows={2}
                className="w-full p-3 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] text-xs focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
              />
            </div>

            {feedback && (
              <div className={`p-3 rounded-xl text-xs font-bold ${
                feedback.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              }`}>
                {feedback.msg}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActiveReq(null)}
                className="px-4 py-2 rounded-full border border-gray-300 text-xs font-bold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDecision}
                disabled={submitting}
                className={`px-6 py-2 rounded-full text-xs font-bold text-white shadow-md flex items-center gap-1.5 ${
                  actionType === 'APPROVE' 
                    ? 'bg-[#14213D] text-[#C89B3C] hover:bg-[#1f315a]' 
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>Confirm {actionType === 'APPROVE' ? 'Approval' : 'Rejection'}</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
