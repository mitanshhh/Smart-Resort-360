'use client';

import * as React from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Key, ShieldCheck, ArrowRight, Loader2, Building2, CheckCircle2, RefreshCw, AlertCircle, PhoneCall, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function RoomActivationPage() {
  const router = useRouter();
  const params = useParams();
  const roomCode = (params?.roomCode as string) || '101';

  const [loadingInfo, setLoadingInfo] = React.useState(true);
  const [roomData, setRoomData] = React.useState<any>(null);
  const [hasActiveStay, setHasActiveStay] = React.useState(false);
  const [maskedPhone, setMaskedPhone] = React.useState<string>('');
  const [guestName, setGuestName] = React.useState<string>('');

  const [otp, setOtp] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = React.useState(0);
  const [existingSession, setExistingSession] = React.useState<any | null>(null);
  const [resendMsg, setResendMsg] = React.useState<string | null>(null);

  // 1. Check existing session and fetch room info
  const loadRoomInfo = React.useCallback(async () => {
    setLoadingInfo(true);
    setError(null);

    try {
      // Check existing guest session for this specific room
      const sessRes = await fetch(`/api/auth/session?type=guest&roomCode=${encodeURIComponent(roomCode)}`).catch(() => null);
      if (sessRes && sessRes.ok) {
        const sessData = await sessRes.json();
        if (sessData.success && sessData.data?.stay) {
          setExistingSession(sessData.data);
        }
      }

      // Fetch room registration details & auto-trigger OTP
      const res = await fetch(`/api/auth/room-info?roomCode=${encodeURIComponent(roomCode)}&autoSendOtp=true`);
      const data = await res.json();

      if (data.success && data.data) {
        setRoomData(data.data.room);
        setHasActiveStay(data.data.hasActiveStay);
        if (data.data.room?.qrIdentifier && roomCode !== data.data.room.qrIdentifier && typeof window !== 'undefined') {
          window.history.replaceState(null, '', `/r/${data.data.room.qrIdentifier}`);
        }
        if (data.data.hasActiveStay) {
          setMaskedPhone(data.data.maskedPhone || '••••••••');
          setGuestName(data.data.guestName || 'Valued Guest');
          if (data.data.otpSent) {
            setResendMsg('Verification code sent to your phone!');
            setTimeout(() => setResendMsg(null), 5000);
            setResendCooldown(10);
          } else {
            setResendCooldown(0);
          }
        }
      } else {
        setError(data.error?.message || 'Unable to load room details.');
      }
    } catch (err: any) {
      setError(err.message || 'Connection error. Please try again.');
    } finally {
      setLoadingInfo(false);
    }
  }, [roomCode, router]);

  React.useEffect(() => {
    loadRoomInfo();
  }, [loadRoomInfo]);

  // Resend countdown timer
  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setError(null);
    setResendMsg(null);

    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          roomCode: roomData?.qrIdentifier || roomData?.number || roomCode,
          roomId: roomData?.id || `room_${roomData?.number || roomCode}`,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setResendCooldown(30);
        setResendMsg('New verification code sent via SMS!');
        setTimeout(() => setResendMsg(null), 4000);
      } else {
        setError(data.error?.message || 'Failed to resend code');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to resend code');
    }
  };

  const handleVerifyOtp = async (e?: React.FormEvent, customOtp?: string) => {
    if (e) e.preventDefault();
    const codeToVerify = customOtp || otp;
    if (!codeToVerify || codeToVerify.length < 6) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          roomCode: roomData?.qrIdentifier || roomData?.number || roomCode,
          roomId: roomData?.id || `room_${roomData?.number || roomCode}`,
          otp: codeToVerify,
        }),
      });

      const data = await res.json();
      if (data.success) {
        const targetRoom = data.data?.roomNumber || roomData?.number || roomCode;
        sessionStorage.setItem('active_room', targetRoom);
        if (data.data?.token) {
          sessionStorage.setItem('resort_guest_token', data.data.token);
        }
        router.push(`/guest?room=${encodeURIComponent(targetRoom)}`);
      } else {
        setError(data.error?.message || 'Invalid verification code');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to verify code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInfo) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          <p className="text-sm font-medium text-slate-400">Verifying in-room credentials...</p>
        </div>
      </main>
    );
  }

  const isSessionForCurrentRoom = existingSession && existingSession.stay?.roomNumber === roomData?.number;

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-slate-900 via-slate-850 to-slate-950 text-white relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-xl shadow-emerald-500/20 mb-4 ring-8 ring-slate-800/60">
            <Building2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight font-display">
            Grand Paradise Resort
          </h1>
          {roomData && (
            <div className="flex items-center justify-center gap-2 mt-2">
              <Badge variant="outline" className="text-xs px-3 py-1 bg-slate-800/80 border-slate-700 text-emerald-400 font-mono font-semibold">
                <Key className="h-3 w-3 mr-1.5 inline" /> Room {roomData.number} &bull; {roomData.type}
              </Badge>
            </div>
          )}
        </div>

        {isSessionForCurrentRoom ? (
          <Card className="border-emerald-500/30 bg-gradient-to-b from-emerald-950/40 via-slate-900 to-slate-900 shadow-2xl backdrop-blur-xl">
            <CardHeader className="text-center pb-3">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-2">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <CardTitle className="text-lg text-white">
                Active In-Room Session
              </CardTitle>
              <CardDescription className="text-slate-300 text-xs mt-1">
                You are currently authenticated in Room {roomData?.number} as <strong className="text-white">{existingSession.guest?.name || guestName}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-5 pt-0">
              <Button
                variant="gradient"
                onClick={() => router.push(`/guest?room=${encodeURIComponent(roomData?.number || roomCode)}`)}
                className="w-full rounded-xl text-xs font-bold gap-2 h-10 shadow-md shadow-emerald-500/20"
              >
                <span>Enter Room {roomData?.number} Experience</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                onClick={async () => {
                  await fetch('/api/auth/logout', { method: 'POST' });
                  setExistingSession(null);
                  await loadRoomInfo();
                }}
                className="w-full rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 h-10 gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5 text-rose-400" />
                <span>Log Out Session</span>
              </Button>
            </CardContent>
          </Card>
        ) : hasActiveStay ? (
          <Card className="border-slate-800 bg-slate-900/90 shadow-2xl backdrop-blur-xl">
            <CardHeader className="text-center pb-3">
              <CardTitle className="text-lg text-white">
                In-Room Concierge Activation
              </CardTitle>
              <CardDescription className="text-slate-300 text-xs mt-1">
                Welcome, <strong className="text-white font-semibold">{guestName}</strong>! We sent a 6-digit verification code to your registered mobile number:
              </CardDescription>
              <div className="mt-2 py-1.5 px-3 rounded-xl bg-slate-800/80 border border-slate-700 inline-block mx-auto font-mono text-emerald-400 text-sm font-semibold tracking-wider">
                {maskedPhone}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs leading-relaxed flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {resendMsg && (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-xs leading-relaxed flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{resendMsg}</span>
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    6-Digit Verification Code
                  </label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="text-center font-mono text-2xl tracking-[0.3em] rounded-xl bg-slate-800/80 border-slate-700 text-white placeholder:text-slate-600 focus-visible:ring-emerald-500 h-14"
                    required
                    autoFocus
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span>Enter SMS code received on your phone</span>
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={resendCooldown > 0}
                      className={`text-xs ${
                        resendCooldown > 0
                          ? 'text-slate-500 cursor-not-allowed'
                          : 'text-emerald-400 hover:underline font-semibold'
                      }`}
                    >
                      {resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend Code'}
                    </button>
                  </div>
                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setOtp('123456')}
                      className="text-[10px] text-slate-500 hover:text-emerald-400 transition-colors"
                    >
                      Testing locally without Twilio SMS? <span className="underline font-semibold text-emerald-400/90">Auto-fill Demo Code (123456)</span>
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="gradient"
                  disabled={submitting || otp.length < 6}
                  className="w-full h-12 text-sm font-semibold rounded-xl gap-2 shadow-lg shadow-emerald-500/20"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verifying &amp; Unlocking Room...
                    </>
                  ) : (
                    <>
                      Unlock Room Concierge
                      <CheckCircle2 className="h-4 w-4" />
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleVerifyOtp(undefined, '123456')}
                  disabled={submitting}
                  className="w-full h-10 text-xs font-semibold rounded-xl border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 gap-1.5"
                >
                  <span>⚡ 1-Click Fast Activate (Demo OTP 123456)</span>
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-slate-800 bg-slate-900/90 shadow-2xl backdrop-blur-xl text-center p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-950/60 border border-amber-800/60 text-amber-400 flex items-center justify-center mx-auto">
              <AlertCircle className="h-6 w-6" />
            </div>
            <CardTitle className="text-lg text-white">Room Awaiting Check-In</CardTitle>
            <CardDescription className="text-slate-400 text-xs leading-relaxed">
              No active guest reservation is currently registered for Room {roomData?.number || roomCode}. If you have just arrived, please complete your check-in at the Front Desk reception to activate your in-room key.
            </CardDescription>

            <div className="pt-4 flex flex-col gap-2">
              <Button
                variant="outline"
                onClick={loadRoomInfo}
                className="w-full border-slate-700 text-slate-200 rounded-xl text-xs gap-2"
              >
                <RefreshCw className="h-4 w-4" /> Refresh Check-In Status
              </Button>
              <a
                href="tel:+18007272347"
                className="inline-flex items-center justify-center gap-2 text-xs text-slate-400 hover:text-emerald-400 py-2 transition-colors"
              >
                <PhoneCall className="h-3.5 w-3.5" /> Call Front Desk Reception
              </a>
            </div>
          </Card>
        )}
      </div>
    </main>
  );
}
