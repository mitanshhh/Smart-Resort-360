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
      // Fetch room registration details & auto-trigger OTP
      const res = await fetch(`/api/auth/room-info?roomCode=${encodeURIComponent(roomCode)}&autoSendOtp=true`);
      const data = await res.json();

      let targetRoomNum = roomCode;
      if (data.success && data.data) {
        setRoomData(data.data.room);
        setHasActiveStay(data.data.hasActiveStay);
        targetRoomNum = data.data.room?.number || roomCode;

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

      // Check existing guest session - only show if matches THIS scanned room
      const sessRes = await fetch(`/api/auth/session?type=guest&roomCode=${encodeURIComponent(roomCode)}`).catch(() => null);
      if (sessRes && sessRes.ok) {
        const sessData = await sessRes.json();
        if (sessData.success && sessData.data?.stay) {
          const sessRoomNum = String(sessData.data.stay?.roomNumber || '');
          const scannedNum = String(targetRoomNum || '');
          if (sessRoomNum && scannedNum && sessRoomNum === scannedNum) {
            setExistingSession(sessData.data);
          } else {
            setExistingSession(null);
          }
        }
      }

    } catch (err: any) {
      setError(err.message || 'Connection error. Please try again.');
    } fontdeskFinally: {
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
      <main className="min-h-screen flex items-center justify-center p-4 bg-[#F2EFE9] text-gray-900">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-gray-500">Verifying in-room credentials...</p>
        </div>
      </main>
    );
  }

  const isSessionForCurrentRoom = existingSession && existingSession.stay?.roomNumber === roomData?.number;

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-[#F2EFE9] text-gray-900 relative overflow-hidden font-sans">
      <div className="w-full max-w-md relative z-10 space-y-8">
        
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#111111] to-[#2a241c] text-primary shadow-lg mb-2">
            <Building2 className="h-8 w-8" strokeWidth={1.5} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight font-display text-gray-900">
            Grand Paradise Resort
          </h1>
          {roomData && (
            <div className="flex items-center justify-center gap-2 mt-2">
              <Badge variant="outline" className="text-xs px-3 py-1 bg-white border-transparent shadow-sm text-primary font-bold tracking-widest">
                <Key className="h-3 w-3 mr-1.5 inline" strokeWidth={2.5} /> ROOM {roomData.number} &bull; {roomData.type}
              </Badge>
            </div>
          )}
        </div>

        {isSessionForCurrentRoom ? (
          <Card className="border-transparent bg-white shadow-soft rounded-3xl overflow-hidden">
            <CardHeader className="text-center pb-4 border-b border-gray-100">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F2EFE9] text-primary flex items-center justify-center mb-3">
                <CheckCircle2 className="h-6 w-6" strokeWidth={2.5} />
              </div>
              <CardTitle className="text-xl text-gray-900 font-display font-bold">
                Active In-Room Session
              </CardTitle>
              <CardDescription className="text-gray-500 font-medium text-sm mt-2">
                You are currently authenticated in Room {roomData?.number} as <strong className="text-gray-900 font-bold">{existingSession.guest?.name || guestName}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-6 pt-5 bg-gray-50/50">
              <Button
                onClick={() => router.push(`/guest?room=${encodeURIComponent(roomData?.number || roomCode)}`)}
                className="w-full rounded-full bg-primary hover:bg-primary/90 text-white text-xs font-bold gap-2 h-12 shadow-[0_4px_14px_rgba(212,175,55,0.3)] transition-transform active:scale-95"
              >
                <span>Enter Room {roomData?.number} Experience</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="outline"
                onClick={async () => {
                  await fetch('/api/auth/guest-logout', { method: 'POST' });
                  await fetch('/api/auth/logout', { method: 'POST' });
                  sessionStorage.removeItem('resort_guest_token');
                  setExistingSession(null);
                  await loadRoomInfo();
                }}
                className="w-full rounded-full text-xs border-gray-200 text-gray-600 hover:bg-gray-100 h-12 gap-2 font-bold"
              >
                <LogOut className="h-4 w-4 text-red-500" strokeWidth={2.5} />
                <span>Log Out Session</span>
              </Button>
            </CardContent>
          </Card>
        ) : hasActiveStay ? (
          <Card className="border-none bg-white shadow-soft rounded-3xl overflow-hidden">
            <CardHeader className="text-center pb-4 border-b border-gray-100 bg-gray-50/50">
              <CardTitle className="text-xl text-gray-900 font-display font-bold">
                In-Room Activation
              </CardTitle>
              <CardDescription className="text-gray-500 text-sm font-medium mt-2">
                Welcome, <strong className="text-gray-900 font-bold">{guestName}</strong>! We sent a 6-digit verification code to your registered mobile number:
              </CardDescription>
              <div className="mt-3 py-2 px-4 rounded-full bg-[#F2EFE9] inline-block mx-auto font-mono text-gray-900 text-sm font-bold tracking-widest shadow-inner">
                {maskedPhone}
              </div>
            </CardHeader>

            <CardContent className="space-y-5 p-6 pt-5">
              {error && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm font-medium flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={2} />
                  <span>{error}</span>
                </div>
              )}

              {resendMsg && (
                <div className="p-4 rounded-2xl bg-green-50 border border-green-100 text-green-700 text-sm font-medium flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 shrink-0" strokeWidth={2} />
                  <span>{resendMsg}</span>
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-gray-900 pl-1">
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
                    className="text-center font-mono text-3xl tracking-[0.4em] rounded-2xl bg-[#F2EFE9] border-none text-gray-900 placeholder:text-gray-400 focus-visible:ring-primary/50 h-16 shadow-inner"
                    required
                    autoFocus
                  />
                  <div className="flex items-center justify-between text-[11px] text-gray-500 font-medium pt-1 px-1">
                    <span>Enter SMS code received</span>
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={resendCooldown > 0}
                      className={`font-bold transition-colors ${
                        resendCooldown > 0
                          ? 'text-gray-400 cursor-not-allowed'
                          : 'text-primary hover:text-primary/80'
                      }`}
                    >
                      {resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend Code'}
                    </button>
                  </div>
                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => setOtp('123456')}
                      className="text-[10px] font-medium text-gray-500 hover:text-primary transition-colors"
                    >
                      Testing locally without Twilio SMS? <span className="underline font-bold text-primary">Auto-fill Demo Code (123456)</span>
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={submitting || otp.length < 6}
                  className="w-full h-14 text-sm font-bold rounded-full bg-primary hover:bg-primary/90 text-white gap-2 shadow-[0_4px_14px_rgba(212,175,55,0.3)] transition-transform active:scale-95"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2.5} />
                      Verifying &amp; Unlocking...
                    </>
                  ) : (
                    <>
                      Unlock Room Concierge
                      <CheckCircle2 className="h-5 w-5" strokeWidth={2.5} />
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleVerifyOtp(undefined, '123456')}
                  disabled={submitting}
                  className="w-full h-12 text-xs font-bold rounded-full border-gray-200 text-gray-700 hover:bg-gray-50 gap-2 transition-transform active:scale-95"
                >
                  <span>⚡ 1-Click Fast Activate (Demo OTP)</span>
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-none bg-white shadow-soft rounded-3xl overflow-hidden text-center p-8 space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-[#FFE8CC] border-none text-[#D97706] flex items-center justify-center mx-auto shadow-inner">
              <AlertCircle className="h-8 w-8" strokeWidth={2.5} />
            </div>
            <CardTitle className="text-xl text-gray-900 font-display font-bold">Room Awaiting Check-In</CardTitle>
            <CardDescription className="text-gray-500 text-sm font-medium leading-relaxed max-w-xs mx-auto">
              No active guest reservation is currently registered for Room {roomData?.number || roomCode}. If you have just arrived, please complete your check-in at the Front Desk reception to activate your in-room key.
            </CardDescription>

            <div className="pt-4 flex flex-col gap-3">
              <Button
                variant="outline"
                onClick={loadRoomInfo}
                className="w-full border-gray-200 text-gray-700 hover:bg-gray-50 rounded-full h-12 text-sm font-bold gap-2"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={2.5} /> Refresh Check-In Status
              </Button>
              <a
                href="tel:+18007272347"
                className="inline-flex items-center justify-center gap-2 text-xs font-bold text-primary hover:text-primary/80 py-2 transition-colors border-b border-primary/30 pb-0.5 mx-auto w-max"
              >
                <PhoneCall className="h-4 w-4" strokeWidth={2.5} /> Call Front Desk
              </a>
            </div>
          </Card>
        )}
      </div>
    </main>
  );
}
