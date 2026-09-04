'use client';

import { KanbanBoard } from '@/components/staff/KanbanBoard';

export default function StaffPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#14213D] font-display tracking-tight">
          Dispatch &amp; Work Orders
        </h1>
        <p className="text-sm text-[#737E93] mt-2 font-medium">
          Review, accept, and complete incoming guest service requests across all resort departments.
        </p>
      </div>

      <KanbanBoard />
    </div>
  );
}
