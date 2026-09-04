'use client';

import * as React from 'react';
import { 
  Sparkles, 
  Plus, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  X, 
  AlertCircle,
  Loader2,
  HelpCircle,
  ToggleLeft,
  ToggleRight,
  Layers,
  ArrowUpDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { SurveyQuestionItem } from '@/types';

const COMMON_ICONS = ['✨', '🛏️', '🤝', '🍽️', '🚗', '🔧', '💆', '💎', '🏊', '☕', '🌅', '🍹'];

const SERVICE_TRIGGERS = [
  { id: 'ROOM_SERVICE', label: 'In-Room Dining (ROOM_SERVICE)' },
  { id: 'TRANSPORT', label: 'Transportation & Travel Desk (TRANSPORT)' },
  { id: 'MAINTENANCE', label: 'Technical Maintenance (MAINTENANCE)' },
  { id: 'SPA', label: 'Spa, Wellness & Paid Features (SPA)' },
];

export default function SurveyQuestionsManager() {
  const [questions, setQuestions] = React.useState<SurveyQuestionItem[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = React.useState<boolean>(false);
  const [editingQuestion, setEditingQuestion] = React.useState<SurveyQuestionItem | null>(null);
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [notification, setNotification] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form State
  const [categoryKey, setCategoryKey] = React.useState<string>('');
  const [label, setLabel] = React.useState<string>('');
  const [description, setDescription] = React.useState<string>('');
  const [icon, setIcon] = React.useState<string>('✨');
  const [isDynamic, setIsDynamic] = React.useState<boolean>(false);
  const [requiredService, setRequiredService] = React.useState<string>('ROOM_SERVICE');
  const [sortOrder, setSortOrder] = React.useState<number>(1);
  const [isActive, setIsActive] = React.useState<boolean>(true);

  const fetchQuestions = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/survey/admin/questions');
      const data = await res.json();
      if (data.success && data.data?.questions) {
        setQuestions(data.data.questions);
      }
    } catch (e) {
      console.error('Failed to load questions:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleOpenCreateModal = () => {
    setEditingQuestion(null);
    setCategoryKey('');
    setLabel('');
    setDescription('');
    setIcon('✨');
    setIsDynamic(false);
    setRequiredService('ROOM_SERVICE');
    setSortOrder(questions.length + 1);
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (q: SurveyQuestionItem) => {
    setEditingQuestion(q);
    setCategoryKey(q.categoryKey);
    setLabel(q.label);
    setDescription(q.description);
    setIcon(q.icon || '✨');
    setIsDynamic(q.isDynamic || false);
    setRequiredService(q.requiredService || 'ROOM_SERVICE');
    setSortOrder(q.sortOrder || 1);
    setIsActive(q.isActive !== false);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (q: SurveyQuestionItem) => {
    try {
      const res = await fetch(`/api/survey/admin/questions/${q.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...q,
          isActive: !q.isActive
        })
      });
      if (res.ok) {
        showNotice('success', `Question "${q.label}" ${!q.isActive ? 'activated' : 'deactivated'}.`);
        fetchQuestions();
      }
    } catch (e) {
      showNotice('error', 'Failed to toggle question status.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !description.trim() || !categoryKey.trim()) {
      showNotice('error', 'Please fill in all required question fields.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        categoryKey: categoryKey.trim().toLowerCase(),
        label: label.trim(),
        description: description.trim(),
        icon: icon || '✨',
        isDynamic,
        requiredService: isDynamic ? requiredService : null,
        sortOrder: Number(sortOrder),
        isActive
      };

      const url = editingQuestion 
        ? `/api/survey/admin/questions/${editingQuestion.id}`
        : '/api/survey/admin/questions';
      const method = editingQuestion ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        showNotice('success', editingQuestion ? 'Question updated successfully!' : 'Created new survey question!');
        setIsModalOpen(false);
        fetchQuestions();
      } else {
        showNotice('error', data.detail || 'Could not save question.');
      }
    } catch (e: any) {
      showNotice('error', e.message || 'Error saving question.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, questionLabel: string) => {
    if (!confirm(`Are you sure you want to delete the question: "${questionLabel}"?`)) return;
    try {
      const res = await fetch(`/api/survey/admin/questions/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        showNotice('success', `Deleted question "${questionLabel}".`);
        fetchQuestions();
      } else {
        showNotice('error', data.detail || 'Failed to delete question.');
      }
    } catch (e) {
      showNotice('error', 'Failed to delete question.');
    }
  };

  return (
    <div className="space-y-6 text-slate-100">
      {/* Top Banner & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 p-5 rounded-3xl border border-slate-800 backdrop-blur-xl">
        <div>
          <h2 className="text-xl font-bold font-display text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" />
            Survey Questions &amp; Dynamic Feedback Logic
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure departure questions. Mark questions as <span className="text-amber-400 font-semibold">Dynamic</span> to automatically display them ONLY when the guest utilizes that specific service.
          </p>
        </div>

        <Button
          onClick={handleOpenCreateModal}
          variant="gradient"
          size="sm"
          className="rounded-xl gap-2 text-xs shadow-lg shadow-emerald-500/20 self-start sm:self-auto h-9"
        >
          <Plus className="h-4 w-4" />
          Add Feedback Question
        </Button>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200 ${
          notification.type === 'success' 
            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
            : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
        }`}>
          {notification.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Questions List */}
      {loading ? (
        <div className="p-16 text-center space-y-3 bg-slate-900/50 rounded-3xl border border-slate-800">
          <Loader2 className="h-8 w-8 animate-spin text-amber-400 mx-auto" />
          <p className="text-xs text-slate-400">Loading configured survey questions...</p>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                q.isActive !== false
                  ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700 shadow-sm'
                  : 'bg-slate-900/40 border-slate-800/60 opacity-60'
              }`}
            >
              <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-slate-800 border border-slate-700/80 flex items-center justify-center text-lg shrink-0">
                  {q.icon || '✨'}
                </div>

                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-sm text-white font-display">
                      {q.label}
                    </h3>

                    {q.isDynamic ? (
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        ⚡ Dynamic: Tied to {q.requiredService || 'SERVICE'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
                        Universal (All Guests)
                      </span>
                    )}

                    <span className="text-[10px] text-slate-500 font-mono">
                      #{q.categoryKey}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-1">
                    {q.description}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto border-t sm:border-t-0 border-slate-800 pt-2 sm:pt-0 w-full sm:w-auto justify-between sm:justify-end">
                <button
                  onClick={() => handleToggleActive(q)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                    q.isActive !== false
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {q.isActive !== false ? <ToggleRight className="h-3.5 w-3.5 text-emerald-400" /> : <ToggleLeft className="h-3.5 w-3.5" />}
                  {q.isActive !== false ? 'Active' : 'Inactive'}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEditModal(q)}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
                    title="Edit Question"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(q.id, q.label)}
                    className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition-colors"
                    title="Delete Question"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 animate-in fade-in">
          <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden font-sans">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">
                    {editingQuestion ? 'Edit Survey Question' : 'Add Survey Question'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Customize prompts and dynamic service triggers
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Category Key *</label>
                  <input
                    type="text"
                    required
                    value={categoryKey}
                    onChange={(e) => setCategoryKey(e.target.value.toLowerCase())}
                    placeholder="e.g. dining, pool, transport"
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Icon / Emoji</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={icon}
                      onChange={(e) => setIcon(e.target.value)}
                      className="w-16 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-center text-lg text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <div className="flex items-center gap-1 overflow-x-auto scrollbar-none flex-1">
                      {COMMON_ICONS.map((ic) => (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setIcon(ic)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
                        >
                          {ic}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-300">Question Title / Label *</label>
                  <input
                    type="text"
                    required
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g. In-Room Dining & Culinary Flavor"
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-300">Question Description / Prompt *</label>
                  <textarea
                    rows={2}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Taste, presentation, food temperature, and in-room delivery speed."
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none"
                  />
                </div>

                {/* Dynamic Logic Switch */}
                <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                        Dynamic Question (Only For Stuff Used)
                      </h4>
                      <p className="text-[10px] text-slate-400">
                        When enabled, guests who did not use this service will never see this question.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      id="isDynamicCheck"
                      checked={isDynamic}
                      onChange={(e) => setIsDynamic(e.target.checked)}
                      className="rounded text-amber-500 focus:ring-amber-400 h-4 w-4 bg-slate-800 border-slate-700"
                    />
                  </div>

                  {isDynamic && (
                    <div className="space-y-1 pt-2 border-t border-slate-700">
                      <label className="text-[11px] font-semibold text-amber-300">
                        Required Service Usage Trigger:
                      </label>
                      <select
                        value={requiredService}
                        onChange={(e) => setRequiredService(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-amber-500/40 text-white text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                      >
                        {SERVICE_TRIGGERS.map((st) => (
                          <option key={st.id} value={st.id}>{st.label}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Sort Order</label>
                  <input
                    type="number"
                    min="1"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="isActiveQ"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4 bg-slate-800 border-slate-700"
                  />
                  <label htmlFor="isActiveQ" className="text-xs text-slate-300 font-semibold cursor-pointer">
                    Active in Survey
                  </label>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-800">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  variant="gradient"
                  size="sm"
                  className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20 px-4"
                >
                  {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  {editingQuestion ? 'Update Question' : 'Save Question'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
