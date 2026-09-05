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


export function AdminSessionsView({ hideHeader = false }: { hideHeader?: boolean }) {
  // hideHeader is injected directly as a prop when used as a component inside another page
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
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F8F5EE] flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5 text-[#C89B3C]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#14213D] tracking-tight font-display">
                Active Guest Sessions &amp; Security Tokens
              </h1>
              <p className="text-xs text-[#647084] mt-1 max-w-2xl">
                Real-time security inspector for authenticated guest tokens and instant revocation controls.
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchSessions}
            disabled={loading}
            className="rounded-xl border-[#E5E1D8] text-[#14213D] hover:bg-[#F8F5EE] gap-2 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FDFBF7] p-3 rounded-2xl border border-[#E5E1D8]">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#14213D] font-bold flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#C89B3C]" /> Authenticated Tokens
            </span>
            <span className="text-[11px] text-[#647084]">â€¢ {sessions.length} Active Sessions</span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchSessions}
            disabled={loading}
            className="rounded-xl border-[#E5E1D8] text-[#14213D] hover:bg-[#F8F5EE] gap-1.5 text-xs h-8"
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

      <Card className="border-[#E5E1D8] bg-white shadow-sm rounded-3xl overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            {sessions.length === 0 && !loading ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="w-16 h-16 rounded-full bg-[#F8F5EE] flex items-center justify-center mb-4">
                  <ShieldCheck className="h-8 w-8 text-[#C89B3C]" />
                </div>
                <h3 className="text-[#14213D] font-bold text-sm mb-1">No active guest sessions</h3>
                <p className="text-xs text-[#647084]">Authenticated guest tokens will appear here in real-time.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs text-[#647084]">
                <thead className="bg-[#FDFBF7] text-[#14213D] uppercase font-semibold border-b border-[#E5E1D8] text-[10px]">
                  <tr>
                    <th className="p-4">Guest &amp; Room</th>
                    <th className="p-4">Token Hash (SHA-256)</th>
                    <th className="p-4">Last Active</th>
                    <th className="p-4">Expires</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Security Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E1D8]">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FDFBF7] transition-colors">
                      <td className="p-4">
                        <span className="font-bold text-[#14213D] text-sm">Room {s.roomNumber}</span>
                        <p className="text-[11px] text-[#647084]">{s.guestName}</p>
                      </td>

                      <td className="p-4 font-mono text-[11px] text-[#647084] max-w-xs truncate">
                        {s.tokenHash}
                      </td>

                      <td className="p-4 text-[11px] text-[#14213D]">
                        {timeAgo(s.lastActiveAt)}
                      </td>

                      <td className="p-4 text-[11px] text-[#647084]">
                        {formatDate(s.expiresAt)}
                      </td>

                      <td className="p-4">
                        <Badge
                          variant="outline"
                          className={`text-[10px] uppercase font-bold ${s.status === 'ACTIVE' ? 'border-[#C89B3C] text-[#C89B3C]' : 'border-rose-400 text-rose-500'}`}
                        >
                          {s.status}
                        </Badge>
                      </td>

                      <td className="p-4 text-right space-x-2">
                        {s.status === 'ACTIVE' ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRevoke(s.id)}
                              className="h-8 rounded-xl text-xs border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            >
                              Revoke Device
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRevokeAllStay(s.stayId)}
                              className="h-8 rounded-xl text-xs border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            >
                              Revoke Stay
                            </Button>
                          </>
                        ) : (
                          <span className="text-[11px] text-[#647084] font-medium">Revoked / Inactive</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}