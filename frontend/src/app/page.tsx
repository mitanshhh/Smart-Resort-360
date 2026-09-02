'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Building2, 
  Key, 
  QrCode, 
  Shield, 
  User, 
  Sparkles, 
  ArrowRight, 
  Phone, 
  LogOut, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  BedDouble, 
  Lock,
  Compass,
  Utensils
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// Pre-seeded checked-in in-house guest stays for easy 1-click login testing
const IN_HOUSE_GUEST_PRESETS = [
  { room: '101', name: 'John Doe', phone: '+91 98765 43210', type: 'Deluxe Suite' },
  { room: '102', name: 'Jane Smith', phone: '+91 98765 43211', type: 'Heritage Beach Villa' },
  { room: '201', name: 'Marie Dubois', phone: '+91 98765 43212', type: 'Sunset Pool Villa' },
  { room: '301', name: 'Carlos Rodriguez', phone: '+91 98765 43213', type: 'Presidential Ocean Villa' },
  { room: '302', name: 'Priya Patel', phone: '+91 98345 67890', type: 'Royal Horizon Penthouse' },
];

const STAFF_DEMO_PRESETS = [
  { label: 'Super Admin', email: 'admin@resort.demo', pass: 'demo123', role: 'Full Executive Console' },
  { label: 'Front Desk', email: 'frontdesk@resort.demo', pass: 'demo123', role: 'Check-in & Reservations' },
  { label: 'Housekeeping', email: 'housekeeping@resort.demo', pass: 'demo123', role: 'Room Turnarounds' },
  { label: 'Maintenance', email: 'maintenance@resort.demo', pass: 'demo123', role: 'Repairs & Inspections' },
  { label: 'Executive Chef', email: 'restaurant@resort.demo', pass: 'demo123', role: 'Dining & Kitchen Restock' },
];

export default function RootHomePage() {
  const router = useRouter();
  const [activePortalTab, setActivePortalTab] = React.useState<'GUEST' | 'STAFF'>('GUEST');

  // Existing session state
  const [checkingSession, setCheckingSession] = React.useState(true);
  const [existingGuestSession, setExistingGuestSession] = React.useState<any | null>(null);
  const [existingStaffSession, setExistingStaffSession] = React.useState<any | null>(null);

  // Guest login form state
  const [roomNumber, setRoomNumber] = React.useState('101');
  const [guestPhone, setGuestPhone] = React.useState('+91 98765 43210');
  const [guestSubmitting, setGuestSubmitting] = React.useState(false);
  const [guestError, setGuestError] = React.useState<string | null>(null);

  // Staff login form state
  const [staffEmail, setStaffEmail] = React.useState('admin@resort.demo');
  const [staffPassword, setStaffPassword] = React.useState('demo123');
  const [staffLoading, setStaffLoading] = React.useState(false);
  const [staffError, setStaffError] = React.useState<string | null>(null);

  // Check if browser already has active session
  const checkActiveSessions = React.useCallback(async () => {
    setCheckingSession(true);
    try {
      const [guestRes, staffRes] = await Promise.all([
        fetch('/api/auth/session?type=guest').catch(() => null),
        fetch('/api/auth/session?type=staff').catch(() => null),
      ]);

      if (guestRes && guestRes.ok) {
        const gData = await guestRes.json();
        if (gData.success && gData.data?.stay) {
          setExistingGuestSession(gData.data);
        }
      }

      if (staffRes && staffRes.ok) {
        const sData = await staffRes.json();
        if (sData.success && sData.data?.user) {
          setExistingStaffSession(sData.data.user);
        }
      }
    } catch {
      // Ignore session check failures
    } finally {
      setCheckingSession(false);
    }
  }, []);

  React.useEffect(() => {
    checkActiveSessions();
  }, [checkActiveSessions]);

  // Handle explicit logout
  const handleLogout = async () => {
    setCheckingSession(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setExistingGuestSession(null);
      setExistingStaffSession(null);
    } catch (e) {
      console.error('Logout error', e);
    } finally {
      setCheckingSession(false);
    }
  };

  // Handle Guest Room Login
  const handleGuestLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomNumber.trim()) {
      setGuestError('Please enter your room number.');
      return;
    }
    setGuestError(null);
    setGuestSubmitting(true);

    try {
      const cleanRoom = roomNumber.trim().replace(/^room\s*/i, '');
      // Navigate to the room verification page to trigger OTP verification
      router.push(`/r/${cleanRoom}`);
    } catch (err: any) {
      setGuestError(err.message || 'Failed to initialize room activation.');
      setGuestSubmitting(false);
    }
  };

  // Handle Staff Login
  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError(null);
    setStaffLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: staffEmail, password: staffPassword }),
      });

      const data = await res.json();
      if (data.success && data.data?.user) {
        const user = data.data.user;
        if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
          router.push('/admin');
        } else {
          router.push('/staff');
        }
      } else {
        setStaffError(data.error?.message || 'Invalid credentials');
      }
    } catch (err: any) {
      setStaffError(err.message || 'Failed to login');
    } finally {
      setStaffLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-slate-950 text-white relative overflow-hidden font-sans">
      {/* Background luxury ambient glow */}
      <div className="absolute top-10 -left-20 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 -right-20 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-2xl shadow-emerald-500/20 mb-2 ring-8 ring-slate-900/60">
            <Building2 className="h-8 w-8" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight font-display text-white">
            Grand Paradise Resort
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
            Smart Resort 360 &bull; Luxury In-Room Guest Concierge &amp; Enterprise Operations OS
          </p>
        </div>

        {/* Notice if an active session is detected in cookies */}
        {checkingSession ? (
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-center gap-2.5 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            <span>Checking existing active session...</span>
          </div>
        ) : existingGuestSession ? (
          <Card className="border-emerald-500/30 bg-gradient-to-b from-emerald-950/40 via-slate-900 to-slate-900 shadow-2xl backdrop-blur-xl">
            <CardHeader className="p-5 border-b border-slate-800 pb-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Active Guest Stay Detected
                </span>
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                  Room {existingGuestSession.stay?.roomNumber || '101'}
                </Badge>
              </div>
              <CardTitle className="text-base font-bold text-white mt-1">
                Welcome back, {existingGuestSession.guest?.firstName} {existingGuestSession.guest?.lastName}!
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                You are currently signed into Room {existingGuestSession.stay?.roomNumber}. Would you like to continue or log in as a different guest?
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-3">
              <Button
                variant="gradient"
                onClick={() => {
                  const r = existingGuestSession.stay?.roomNumber || '101';
                  sessionStorage.setItem('active_room', r);
                  router.push(`/guest?room=${encodeURIComponent(r)}`);
                }}
                className="w-full sm:flex-1 rounded-xl text-xs font-bold gap-2 h-10 shadow-md shadow-emerald-500/20"
              >
                <span>Continue to Guest Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="w-full sm:w-auto rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 h-10 gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5 text-rose-400" />
                <span>Sign Out &amp; Switch</span>
              </Button>
            </CardContent>
          </Card>
        ) : existingStaffSession ? (
          <Card className="border-cyan-500/30 bg-gradient-to-b from-cyan-950/40 via-slate-900 to-slate-900 shadow-2xl backdrop-blur-xl">
            <CardHeader className="p-5 border-b border-slate-800 pb-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5" />
                  Active Staff Session Detected
                </span>
                <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30 text-[10px]">
                  {existingStaffSession.role}
                </Badge>
              </div>
              <CardTitle className="text-base font-bold text-white mt-1">
                Welcome back, {existingStaffSession.name}!
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Logged in as {existingStaffSession.email} ({existingStaffSession.role}).
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-3">
              <Button
                variant="gradient"
                onClick={() => router.push(existingStaffSession.role === 'ADMIN' || existingStaffSession.role === 'SUPER_ADMIN' ? '/admin' : '/staff')}
                className="w-full sm:flex-1 rounded-xl text-xs font-bold gap-2 h-10 shadow-md shadow-cyan-500/20"
              >
                <span>Enter Work Console</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="w-full sm:w-auto rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 h-10 gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5 text-rose-400" />
                <span>Sign Out</span>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {/* Main Authentication Card with Role Selector */}
        <Card className="border-slate-800 bg-slate-900/90 shadow-2xl backdrop-blur-xl overflow-hidden">
          
          {/* Portal Switcher Tabs */}
          <div className="grid grid-cols-2 p-1.5 bg-slate-950 border-b border-slate-800">
            <button
              type="button"
              onClick={() => setActivePortalTab('GUEST')}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                activePortalTab === 'GUEST'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <BedDouble className="h-4 w-4" />
              <span>Guest In-Room Access</span>
            </button>

            <button
              type="button"
              onClick={() => setActivePortalTab('STAFF')}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                activePortalTab === 'STAFF'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Shield className="h-4 w-4" />
              <span>Staff &amp; Operations</span>
            </button>
          </div>

          {/* TAB 1: GUEST IN-ROOM LOGIN */}
          {activePortalTab === 'GUEST' && (
            <div className="p-5 sm:p-6 space-y-5 animate-in fade-in duration-300">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-white font-display flex items-center gap-2">
                  <Key className="h-4 w-4 text-emerald-400" />
                  <span>In-Room Guest Sign-In</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Enter your assigned room number to access AI dining concierge, spa bookings, and room controls.
                </p>
              </div>

              {guestError && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{guestError}</span>
                </div>
              )}

              {/* In-House Demo Stay Quick Selectors */}
              <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Active Checked-In Stays (1-Click Fill)
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {IN_HOUSE_GUEST_PRESETS.map((p) => (
                    <button
                      key={p.room}
                      type="button"
                      onClick={() => {
                        setRoomNumber(p.room);
                        setGuestPhone(p.phone);
                      }}
                      className={`p-2 rounded-xl text-left text-xs transition-all border ${
                        roomNumber === p.room
                          ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300 font-bold'
                          : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">Room {p.room}</span>
                        <span className="text-[9px] text-slate-500 font-mono">{p.phone.slice(-4)}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">{p.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleGuestLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Room Number</label>
                  <div className="relative">
                    <BedDouble className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="e.g. 101, 102, 201"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="pl-9 bg-slate-950 border-slate-800 text-white rounded-xl text-xs h-10 font-bold"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Registered Phone Number</label>
                  <div className="relative">
                    <Phone className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="+91 98765 43210"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="pl-9 bg-slate-950 border-slate-800 text-white rounded-xl text-xs h-10 font-mono"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="gradient"
                  disabled={guestSubmitting}
                  className="w-full rounded-xl text-xs font-bold gap-2 h-11 shadow-lg shadow-emerald-500/20"
                >
                  {guestSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>Proceed to In-Room Verification</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              <div className="pt-2 border-t border-slate-800 text-center">
                <Link href="/r/scan" className="inline-flex items-center gap-2 text-xs text-emerald-400 hover:text-emerald-300 font-semibold transition-colors">
                  <QrCode className="h-4 w-4" />
                  <span>Scan Physical Room QR Code Placard</span>
                </Link>
              </div>
            </div>
          )}

          {/* TAB 2: STAFF & ADMIN LOGIN */}
          {activePortalTab === 'STAFF' && (
            <div className="p-5 sm:p-6 space-y-5 animate-in fade-in duration-300">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-white font-display flex items-center gap-2">
                  <Shield className="h-4 w-4 text-emerald-400" />
                  <span>Staff &amp; Operations Sign-In</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Access Department Work Orders (Kanban) or Executive Command Center.
                </p>
              </div>

              {staffError && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{staffError}</span>
                </div>
              )}

              {/* Demo Staff Accounts */}
              <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  1-Click Demo Staff Logins
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {STAFF_DEMO_PRESETS.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setStaffEmail(p.email);
                        setStaffPassword(p.pass);
                      }}
                      className={`p-2 rounded-xl text-left text-xs transition-all border ${
                        staffEmail === p.email
                          ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300 font-bold'
                          : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <p className="font-semibold truncate">{p.label}</p>
                      <p className="text-[9px] text-slate-400 truncate">{p.role}</p>
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleStaffLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Staff Email Address</label>
                  <div className="relative">
                    <User className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="email"
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="e.g. admin@resort.demo"
                      className="pl-9 bg-slate-950 border-slate-800 text-white rounded-xl text-xs h-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Password</label>
                  <div className="relative">
                    <Lock className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="password"
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="demo123"
                      className="pl-9 bg-slate-950 border-slate-800 text-white rounded-xl text-xs h-10"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="gradient"
                  disabled={staffLoading}
                  className="w-full rounded-xl text-xs font-bold gap-2 h-11 shadow-lg shadow-emerald-500/20"
                >
                  {staffLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>Sign In to Staff Workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                <span>Default Demo Password: <code className="text-slate-300 font-mono">demo123</code></span>
                <Link href="/admin/login" className="text-emerald-400 hover:text-emerald-300">
                  Direct Admin &rarr;
                </Link>
              </div>
            </div>
          )}

        </Card>

        {/* Footer */}
        <p className="text-center text-[11px] text-slate-500">
          Grand Paradise Resort &bull; Powered by Smart Resort 360 AI Operating System
        </p>

      </div>
    </main>
  );
}
