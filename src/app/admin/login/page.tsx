'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Building2, Lock, Mail, ArrowRight, Loader2, Sparkles, Shield, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const DEMO_PRESETS = [
  { label: 'Super Admin', email: 'admin@resort.demo', pass: 'demo123', role: 'Full System' },
  { label: 'Front Desk', email: 'frontdesk@resort.demo', pass: 'demo123', role: 'Check-in/out & Stays' },
  { label: 'Housekeeping', email: 'housekeeping@resort.demo', pass: 'demo123', role: 'Cleaning Tasks' },
  { label: 'Maintenance', email: 'maintenance@resort.demo', pass: 'demo123', role: 'Repairs & Tickets' },
  { label: 'Restaurant', email: 'restaurant@resort.demo', pass: 'demo123', role: 'Room Service' },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState('admin@resort.demo');
  const [password, setPassword] = React.useState('demo123');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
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
        setError(data.error?.message || 'Invalid credentials');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  const selectPreset = (presetEmail: string, presetPass: string) => {
    setEmail(presetEmail);
    setPassword(presetPass);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-slate-900 via-slate-850 to-slate-950 text-white relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-1/4 -right-32 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -left-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-xl shadow-emerald-500/20 mb-4 ring-8 ring-slate-800/60">
            <Building2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight font-display">
            Staff &amp; Admin Portal
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Grand Paradise Resort Operating System
          </p>
        </div>

        <Card className="border-slate-800 bg-slate-900/90 shadow-2xl backdrop-blur-xl">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-lg text-white">Sign In to Workspace</CardTitle>
            <CardDescription className="text-slate-400 text-xs">
              Access the administrative operations dashboard or departmental dispatch board.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs leading-relaxed">
                {error}
              </div>
            )}

            {/* Demo Credential Quick Selector */}
            <div className="p-3 rounded-2xl bg-slate-800/70 border border-slate-700/60 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                1-Click Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {DEMO_PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectPreset(p.email, p.pass)}
                    className={`p-2 rounded-xl text-left text-xs transition-all border ${
                      email === p.email
                        ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300 font-bold'
                        : 'bg-slate-900/60 border-slate-700/60 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <p className="font-semibold truncate">{p.label}</p>
                    <p className="text-[10px] text-slate-400 truncate">{p.role}</p>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 pt-1">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@resort.demo"
                    className="pl-10 rounded-xl bg-slate-800/80 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-emerald-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10 rounded-xl bg-slate-800/80 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-emerald-500"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="gradient"
                disabled={loading}
                className="w-full h-11 text-sm font-semibold rounded-xl gap-2 shadow-lg shadow-emerald-500/20"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Authenticate
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="pt-0 text-center justify-center">
            <Link href="/" className="text-xs text-slate-400 hover:text-white transition-colors">
              &larr; Back to Public Resort Landing
            </Link>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
