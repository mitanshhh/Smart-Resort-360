'use client';

import Link from 'next/link';
import { ShieldAlert, Building2, QrCode, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';

export default function StayEndedPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-slate-900 via-slate-850 to-slate-950 text-white">
      <div className="w-full max-w-md">
        <Card className="border-slate-800 bg-slate-900/90 shadow-2xl text-center backdrop-blur-xl">
          <CardHeader className="pt-8 pb-4">
            <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-400 mx-auto flex items-center justify-center mb-4">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <CardTitle className="text-2xl font-bold text-white font-display">
              Your Stay Has Ended
            </CardTitle>
            <CardDescription className="text-slate-400 text-xs mt-2 leading-relaxed">
              This digital room session has expired or was revoked upon check-out. 
              Thank you for staying with us at Grand Paradise Resort!
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-xs text-slate-400">
            <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 text-left space-y-2">
              <p className="font-semibold text-slate-200">Checked out recently?</p>
              <p>All active services, room keys, and automated ticket dispatching are deactivated for your security.</p>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 pb-8">
            <Link href="/r/101" className="w-full">
              <Button variant="gradient" className="w-full rounded-xl text-xs gap-2">
                <QrCode className="h-4 w-4" />
                Scan New Room QR Code
              </Button>
            </Link>

            <Link href="/" className="w-full">
              <Button variant="outline" className="w-full rounded-xl text-xs gap-2 border-slate-700 text-slate-300">
                <Home className="h-4 w-4" />
                Return to Resort Home
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
