import { Loader2 } from 'lucide-react';

export default function GuestLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
        <p className="text-sm font-bold uppercase tracking-widest text-gray-500">Loading Experience...</p>
      </div>
    </div>
  );
}
