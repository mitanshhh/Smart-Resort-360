'use client';

import { KanbanBoard } from '@/components/staff/KanbanBoard';

export default function StaffPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display">
          Dispatch &amp; Work Orders
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Review, accept, and complete incoming guest service requests across all resort departments.
        </p>
      </div>

      <KanbanBoard />
    </div>
  );
}
