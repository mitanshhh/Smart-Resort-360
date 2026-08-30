'use client';

import * as React from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Trash2, 
  Smartphone, 
  Clock, 
  CheckCircle2, 
  RefreshCw,
  Key
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo, formatDate } from '@/lib/utils/utils';

interface AdminSessionsPageProps {
  hideHeader?: boolean;
}

export default function AdminSessionsPage({ hideHeader = false }: AdminSessionsPageProps) {
  const [sessions, setSessions] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [notice, setNotice] = React.useState<string | null>(null);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/sessions');
      const data = await res.json();
      if (data.success && data.data?.sessions) {
        setSessions(data.data.sessions);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchSessions();
  }, []);

  const handleRevoke = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/admin/sessions/${sessionId}/revoke`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'ADMIN_MANUAL_REVOKE' }),
      });
      if (res.ok) {
        setNotice('Session successfully revoked');
        setTimeout(() => setNotice(null), 3000);
        fetchSessions();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRevokeAllStay = async (stayId: string) => {
    try {
      const res = await fetch(`/api/admin/sessions/stay/${stayId}/revoke-all`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'ADMIN_REVOKE_ALL_STAY' }),
      });
      if (res.ok) {
        setNotice('All stay sessions revoked');
        setTimeout(() => setNotice(null), 3000);
        fetchSessions();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-8">
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight font-display">
              Active Guest Sessions
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Real-time security inspector for authenticated guest tokens and instant revocation controls.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchSessions}
            disabled={loading}
            className="rounded-xl border-slate-700 text-slate-200 gap-2 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-300 font-bold flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Authenticated Tokens
            </span>
            <span className="text-[11px] text-slate-500">• {sessions.length} Active Sessions</span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchSessions}
            disabled={loading}
            className="rounded-xl border-slate-700 text-slate-200 gap-1.5 text-xs h-8 hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      <Card className="border-slate-800 bg-slate-900/90 shadow-lg overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="p-4">Guest &amp; Room</th>
                  <th className="p-4">Token Hash (SHA-256)</th>
                  <th className="p-4">Last Active</th>
                  <th className="p-4">Expires</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Security Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-850/50 transition-colors">
                    <td className="p-4">
                      <span className="font-bold text-white text-sm">Room {s.roomNumber}</span>
                      <p className="text-[11px] text-slate-400">{s.guestName}</p>
                    </td>

                    <td className="p-4 font-mono text-[11px] text-slate-400 max-w-xs truncate">
                      {s.tokenHash}
                    </td>

                    <td className="p-4 text-[11px] text-slate-300">
                      {timeAgo(s.lastActiveAt)}
                    </td>

                    <td className="p-4 text-[11px] text-slate-400">
                      {formatDate(s.expiresAt)}
                    </td>

                    <td className="p-4">
                      <Badge
                        variant={s.status === 'ACTIVE' ? 'success' : 'destructive'}
                        className="text-[10px] uppercase font-bold"
                      >
                        {s.status}
                      </Badge>
                    </td>

                    <td className="p-4 text-right space-x-2">
                      {s.status === 'ACTIVE' ? (
                        <>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleRevoke(s.id)}
                            className="h-8 rounded-xl text-xs"
                          >
                            Revoke Device
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRevokeAllStay(s.stayId)}
                            className="h-8 rounded-xl text-xs border-slate-700 text-rose-400 hover:bg-rose-950/40"
                          >
                            Revoke Stay
                          </Button>
                        </>
                      ) : (
                        <span className="text-[11px] text-slate-500 font-medium">Revoked / Inactive</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
