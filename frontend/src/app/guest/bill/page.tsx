'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function GuestBillPage() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace('/guest');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1C1E] flex flex-col items-center justify-center gap-3">
      <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
      <p className="text-xs text-gray-500 font-medium">Redirecting to Guest Portal...</p>
    </div>
  );
}
