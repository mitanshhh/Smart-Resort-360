'use client';

import Link from 'next/link';
import { ShieldCheck, Lock, QrCode, Home, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';

export default function StayEndedPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-[#FDFBF7] text-[#14213D] relative overflow-hidden font-sans">
      
      {/* Decorative Branding / Atmosphere (Very Subtle) */}
      <div className="absolute top-8 left-8 hidden md:block">
        <div className="flex items-center gap-3 opacity-80">
          <img src="/grand-paradise-logo.png" alt="Grand Paradise Resort Logo" className="w-10 h-10 object-contain drop-shadow-sm" />
          <div className="flex flex-col">
            <span className="text-[14px] font-display tracking-widest text-[#14213D] uppercase">Grand Paradise</span>
            <span className="text-[8px] tracking-[0.3em] text-gray-500 uppercase">Resort & Spa</span>
          </div>
        </div>
      </div>
      
      <div className="absolute top-8 right-8 hidden md:block text-right opacity-60">
        <span className="block text-[9px] tracking-[0.2em] text-gray-500 uppercase">More than a stay</span>
        <span className="block text-[9px] tracking-[0.2em] text-[#C89B3C] uppercase">A state of mind</span>
      </div>

      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-[#C89B3C]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-[#C89B3C]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-[460px] z-10 relative">
        <Card className="border border-[#E5E1D8] bg-white shadow-2xl shadow-black/[0.04] text-center rounded-[24px] overflow-hidden">
          <CardHeader className="pt-10 pb-4 px-6 md:px-10">
            <div className="w-16 h-16 rounded-full bg-[#FDF7E8] border border-[#F2EFE9] text-[#C89B3C] mx-auto flex items-center justify-center mb-6 relative">
               <ShieldCheck className="h-8 w-8 relative z-10" />
               {/* Decorative rays */}
               <div className="absolute -left-4 top-1/2 w-2 h-px bg-[#C89B3C]/40" />
               <div className="absolute -right-4 top-1/2 w-2 h-px bg-[#C89B3C]/40" />
               <div className="absolute left-0 -top-3 w-px h-2 bg-[#C89B3C]/40 rotate-45" />
               <div className="absolute right-0 -top-3 w-px h-2 bg-[#C89B3C]/40 -rotate-45" />
            </div>
            <CardTitle className="text-3xl font-bold text-[#14213D] font-display">
              Your Stay Has Ended
            </CardTitle>
            <CardDescription className="text-gray-500 text-[14px] mt-4 leading-relaxed max-w-[340px] mx-auto">
              This digital room session has expired or was revoked upon check-out.<br/>
              Thank you for staying with us at Grand Paradise Resort!
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 md:px-10 space-y-4">
            <div className="p-5 rounded-2xl bg-[#F8F5EE] border border-transparent text-left flex gap-4 mt-2">
              <div className="shrink-0 mt-0.5">
                <div className="w-10 h-10 rounded-full bg-[#E5E1D8]/50 flex items-center justify-center">
                  <Lock className="w-4 h-4 text-[#C89B3C]" />
                </div>
              </div>
              <div>
                <p className="font-bold text-[#14213D] text-[13px]">Checked out recently?</p>
                <p className="text-[12px] text-gray-500 mt-1.5 leading-relaxed">
                  All active services, room keys, and automated ticket dispatching are deactivated for your security.
                </p>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 px-6 md:px-10 pb-10">
            <Link href="/r/101" className="w-full">
              <Button className="w-full h-14 rounded-2xl text-[13px] font-bold bg-[#C89B3C] hover:bg-[#B8860B] text-white shadow-lg shadow-[#C89B3C]/20 transition-all flex items-center px-6">
                <QrCode className="h-4 w-4 mr-3" />
                <span className="flex-1 text-center">Scan New Room QR Code</span>
                <ArrowRight className="h-4 w-4 ml-3 opacity-70" />
              </Button>
            </Link>

            <Link href="/" className="w-full">
              <Button variant="outline" className="w-full h-14 rounded-2xl text-[13px] font-bold bg-white border border-[#E5E1D8] text-[#14213D] hover:bg-[#FDFBF7] hover:border-[#C89B3C] transition-all flex items-center px-6 group">
                <Home className="h-4 w-4 mr-3 text-gray-400 group-hover:text-[#C89B3C] transition-colors" />
                <span className="flex-1 text-center">Return to Resort Home</span>
                <ArrowRight className="h-4 w-4 ml-3 opacity-40 group-hover:opacity-70 transition-opacity" />
              </Button>
            </Link>
            
            <div className="flex items-center gap-4 mt-8 w-full max-w-[280px] mx-auto">
              <div className="flex-1 h-px bg-[#E5E1D8]" />
              <span className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">We hope to welcome you again</span>
              <div className="flex-1 h-px bg-[#E5E1D8]" />
            </div>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
