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
  { room: '101', name: 'Alex Rivera', phone: '+919876543226', type: 'Ocean View Suite' },
  { room: '102', name: 'Priya Sharma', phone: '+919876543227', type: 'Ocean View Suite' },
  { room: '103', name: 'John Doe', phone: '+919876543210', type: 'Deluxe Suite' },
  { room: '202', name: 'Marie Dubois', phone: '+919876543212', type: 'Presidential Suite' },
  { room: '301', name: 'Carlos Rodriguez', phone: '+919876543213', type: 'Grand Ocean Villa' },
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
  const [guestPhone, setGuestPhone] = React.useState('+919876543226');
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
      await fetch('/api/auth/guest-logout', { method: 'POST' });
      await fetch('/api/auth/logout', { method: 'POST' });
      sessionStorage.removeItem('resort_guest_token');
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
      sessionStorage.setItem('active_room', cleanRoom);

      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          roomCode: cleanRoom,
          otp: '123456',
        }),
      });

      const data = await res.json();
      if (data.success) {
        if (data.data?.token) {
          sessionStorage.setItem('resort_guest_token', data.data.token);
        }
        router.push(`/guest?room=${encodeURIComponent(cleanRoom)}`);
      } else {
        router.push(`/r/${cleanRoom}`);
      }
    } catch (err: any) {
      const cleanRoom = roomNumber.trim().replace(/^room\s*/i, '');
      router.push(`/r/${cleanRoom}`);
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
    <main className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-[#FAF8F5] text-[#1C1C1E] relative overflow-hidden font-sans">
      <div className="w-full max-w-lg relative z-10 space-y-8">
        
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-24 h-24 mb-2 shrink-0">
            <img src="/grand-paradise-logo.png" alt="Grand Paradise Resort Logo" className="w-full h-full object-contain drop-shadow-md" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight font-display text-gray-900">
            Grand Paradise Resort
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 max-w-sm mx-auto font-medium">
            Smart Resort 360 &bull; Luxury In-Room Guest Concierge &amp; Enterprise Operations OS
          </p>
        </div>

        {/* Notice if an active session is detected in cookies */}
        {checkingSession ? (
          <div className="p-4 rounded-2xl bg-white border border-gray-100 flex items-center justify-center gap-2.5 text-xs text-gray-500 shadow-sm font-medium">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Checking existing active session...</span>
          </div>
        ) : existingGuestSession ? (
          <Card className="border-transparent bg-white shadow-soft rounded-3xl overflow-hidden">
            <CardHeader className="p-6 border-b border-gray-100 pb-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" strokeWidth={2.5} />
                  Active Guest Stay Detected
                </span>
                <Badge className="bg-[#F2EFE9] text-gray-900 border-none font-bold text-[10px] px-3 py-1">
                  Room {existingGuestSession.stay?.roomNumber || '101'}
                </Badge>
              </div>
              <CardTitle className="text-lg font-bold text-gray-900 mt-2 font-display">
                Welcome back, {existingGuestSession.guest?.firstName} {existingGuestSession.guest?.lastName}!
              </CardTitle>
              <CardDescription className="text-sm text-gray-500 font-medium mt-1">
                You are currently signed into Room {existingGuestSession.stay?.roomNumber}. Would you like to continue or log in as a different guest?
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-3 bg-gray-50/50">
              <Button
                onClick={() => {
                  const r = existingGuestSession.stay?.roomNumber || '101';
                  sessionStorage.setItem('active_room', r);
                  router.push(`/guest?room=${encodeURIComponent(r)}`);
                }}
                className="w-full sm:flex-1 rounded-full bg-primary hover:bg-primary/90 text-white text-xs font-bold gap-2 h-11 shadow-[0_4px_14px_rgba(212,175,55,0.3)] transition-transform active:scale-95"
              >
                <span>Continue to Dashboard</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="w-full sm:w-auto rounded-full text-xs border-gray-200 text-gray-600 hover:bg-gray-100 h-11 gap-2 font-bold"
              >
                <LogOut className="h-4 w-4 text-red-500" strokeWidth={2.5} />
                <span>Sign Out</span>
              </Button>
            </CardContent>
          </Card>
        ) : existingStaffSession ? (
          <Card className="border-transparent bg-white shadow-soft rounded-3xl overflow-hidden">
            <CardHeader className="p-6 border-b border-gray-100 pb-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary flex items-center gap-1.5">
                  <Shield className="h-4 w-4" strokeWidth={2.5} />
                  Active Staff Session Detected
                </span>
                <Badge className="bg-gray-900 text-white border-none font-bold text-[10px] px-3 py-1">
                  {existingStaffSession.role}
                </Badge>
              </div>
              <CardTitle className="text-lg font-bold text-gray-900 mt-2 font-display">
                Welcome back, {existingStaffSession.name}!
              </CardTitle>
              <CardDescription className="text-sm text-gray-500 font-medium mt-1">
                Logged in as {existingStaffSession.email} ({existingStaffSession.role}).
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-3 bg-gray-50/50">
              <Button
                onClick={() => router.push(existingStaffSession.role === 'ADMIN' || existingStaffSession.role === 'SUPER_ADMIN' ? '/admin' : '/staff')}
                className="w-full sm:flex-1 rounded-full bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold gap-2 h-11 shadow-sm transition-transform active:scale-95"
              >
                <span>Enter Workspace</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </Button>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="w-full sm:w-auto rounded-full text-xs border-gray-200 text-gray-600 hover:bg-gray-100 h-11 gap-2 font-bold"
              >
                <LogOut className="h-4 w-4 text-red-500" strokeWidth={2.5} />
                <span>Sign Out</span>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {/* Main Authentication Card with Role Selector */}
        <Card className="border-none bg-white shadow-soft rounded-3xl overflow-hidden">
          
          {/* Portal Switcher Tabs */}
          <div className="flex p-2 gap-2 bg-gray-50 border-b border-gray-100">
            <button
              type="button"
              onClick={() => setActivePortalTab('GUEST')}
              className={`flex-1 py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                activePortalTab === 'GUEST'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200/50'
              }`}
            >
              <BedDouble className="h-4 w-4" strokeWidth={2} />
              <span>Guest Login</span>
            </button>

            <button
              type="button"
              onClick={() => setActivePortalTab('STAFF')}
              className={`flex-1 py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                activePortalTab === 'STAFF'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200/50'
              }`}
            >
              <Shield className="h-4 w-4" strokeWidth={2} />
              <span>Staff Login</span>
            </button>
          </div>

          {/* TAB 1: GUEST IN-ROOM LOGIN */}
          {activePortalTab === 'GUEST' && (
            <div className="p-6 sm:p-8 space-y-6 animate-in fade-in duration-300">
              <div className="space-y-1.5 text-center">
                <h2 className="text-xl font-bold text-gray-900 font-display">
                  In-Room Guest Access
                </h2>
                <p className="text-sm text-gray-500 font-medium">
                  Enter your assigned room number to access AI dining concierge, spa bookings, and room controls.
                </p>
              </div>

              {guestError && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm font-medium flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={2} />
                  <span>{guestError}</span>
                </div>
              )}

              {/* In-House Demo Stay Quick Selectors */}
              <div className="p-4 rounded-3xl bg-[#F2EFE9]/50 border border-[#F2EFE9] space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 block px-1">
                  Active Checked-In Stays (1-Click Fill)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {IN_HOUSE_GUEST_PRESETS.map((p) => (
                    <button
                      key={p.room}
                      type="button"
                      onClick={() => {
                        setRoomNumber(p.room);
                        setGuestPhone(p.phone);
                      }}
                      className={`p-3 rounded-2xl text-left text-xs transition-all border ${
                        roomNumber === p.room
                          ? 'bg-primary/10 border-primary/20 text-gray-900 shadow-sm'
                          : 'bg-white border-transparent text-gray-600 hover:border-gray-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-gray-900">Room {p.room}</span>
                        <span className="text-[10px] text-gray-400 font-mono font-medium">{p.phone.slice(-4)}</span>
                      </div>
                      <p className="text-[11px] text-gray-500 font-medium truncate">{p.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleGuestLogin} className="space-y-5 pt-2">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-900 uppercase tracking-widest pl-1">Room Number</label>
                  <div className="relative">
                    <BedDouble className="h-5 w-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" strokeWidth={1.5} />
                    <Input
                      type="text"
                      placeholder="e.g. 101, 102, 201"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="pl-12 bg-[#F2EFE9] border-none text-gray-900 rounded-2xl h-14 font-bold text-sm focus-visible:ring-primary/50"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-900 uppercase tracking-widest pl-1">Registered Phone Number</label>
                  <div className="relative">
                    <Phone className="h-5 w-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" strokeWidth={1.5} />
                    <Input
                      type="text"
                      placeholder="+91 98765 43210"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="pl-12 bg-[#F2EFE9] border-none text-gray-900 rounded-2xl h-14 font-mono font-semibold text-sm focus-visible:ring-primary/50"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={guestSubmitting}
                  className="w-full rounded-full bg-primary hover:bg-primary/90 text-white text-sm font-bold gap-2 h-14 shadow-[0_4px_14px_rgba(212,175,55,0.3)] transition-transform active:scale-95"
                >
                  {guestSubmitting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <span>Proceed to Verification</span>
                      <ArrowRight className="h-5 w-5" strokeWidth={2} />
                    </>
                  )}
                </Button>
              </form>

              <div className="pt-2 text-center">
                <Link href="/r/scan" className="inline-flex items-center gap-2 text-xs text-primary hover:text-primary/80 font-bold transition-colors border-b border-primary/30 pb-0.5">
                  <QrCode className="h-4 w-4" strokeWidth={2} />
                  <span>Scan Physical Room QR Code</span>
                </Link>
              </div>
            </div>
          )}

          {/* TAB 2: STAFF & ADMIN LOGIN */}
          {activePortalTab === 'STAFF' && (
            <div className="p-6 sm:p-8 space-y-6 animate-in fade-in duration-300">
              <div className="space-y-1.5 text-center">
                <h2 className="text-xl font-bold text-gray-900 font-display">
                  Staff Sign-In
                </h2>
                <p className="text-sm text-gray-500 font-medium">
                  Access Department Work Orders or Executive Command Center.
                </p>
              </div>

              {staffError && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm font-medium flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={2} />
                  <span>{staffError}</span>
                </div>
              )}

              {/* Demo Staff Accounts */}
              <div className="p-4 rounded-3xl bg-[#F2EFE9]/50 border border-[#F2EFE9] space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 block px-1">
                  1-Click Demo Staff Logins
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {STAFF_DEMO_PRESETS.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setStaffEmail(p.email);
                        setStaffPassword(p.pass);
                      }}
                      className={`p-3 rounded-2xl text-left text-xs transition-all border ${
                        staffEmail === p.email
                          ? 'bg-gray-900 border-gray-900 text-white shadow-sm'
                          : 'bg-white border-transparent text-gray-600 hover:border-gray-200'
                      }`}
                    >
                      <p className={`font-bold truncate ${staffEmail === p.email ? 'text-white' : 'text-gray-900'}`}>{p.label}</p>
                      <p className={`text-[10px] truncate mt-0.5 font-medium ${staffEmail === p.email ? 'text-gray-400' : 'text-gray-500'}`}>{p.role}</p>
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleStaffLogin} className="space-y-5 pt-2">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-900 uppercase tracking-widest pl-1">Staff Email Address</label>
                  <div className="relative">
                    <User className="h-5 w-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" strokeWidth={1.5} />
                    <Input
                      type="email"
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="e.g. admin@resort.demo"
                      className="pl-12 bg-[#F2EFE9] border-none text-gray-900 rounded-2xl h-14 font-medium text-sm focus-visible:ring-gray-300"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-900 uppercase tracking-widest pl-1">Password</label>
                  <div className="relative">
                    <Lock className="h-5 w-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" strokeWidth={1.5} />
                    <Input
                      type="password"
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="demo123"
                      className="pl-12 bg-[#F2EFE9] border-none text-gray-900 rounded-2xl h-14 font-medium text-sm focus-visible:ring-gray-300"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={staffLoading}
                  className="w-full rounded-full bg-gray-900 hover:bg-gray-800 text-white text-sm font-bold gap-2 h-14 shadow-md transition-transform active:scale-95"
                >
                  {staffLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <span>Sign In to Staff Workspace</span>
                      <ArrowRight className="h-5 w-5" strokeWidth={2} />
                    </>
                  )}
                </Button>
              </form>

              <div className="pt-4 flex flex-col items-center justify-center text-xs text-gray-500 font-medium">
                <span>Default Demo Password: <code className="text-gray-900 bg-gray-100 px-1.5 py-0.5 rounded-md font-mono font-bold">demo123</code></span>
              </div>
            </div>
          )}

        </Card>

        {/* Footer */}
        <div className="text-center mt-6 space-y-2">
          <p className="text-[11px] text-gray-400 font-medium uppercase tracking-widest">
            Grand Paradise Resort &bull; Powered by Smart Resort 360 AI Operating System
          </p>
          <div className="flex items-center justify-center gap-4 text-xs font-medium text-gray-400">
            <Link href="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
            <span>&bull;</span>
            <span className="cursor-default">Terms of Service</span>
          </div>
        </div>
      </div>
    </main>
  );
}
