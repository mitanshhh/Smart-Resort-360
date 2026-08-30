'use client';

import * as React from 'react';
import { History, Shield, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo, formatDateTime } from '@/lib/utils/utils';

interface AdminAuditLogsPageProps {
  hideHeader?: boolean;
}

export default function AdminAuditLogsPage({ hideHeader = false }: AdminAuditLogsPageProps) {
  const [logs, setLogs] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/audit-logs');
      const data = await res.json();
      if (data.success && data.data?.logs) {
        setLogs(data.data.logs);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="space-y-8">
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight font-display">
              Security &amp; Operations Audit Trail
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Immutable log of check-ins, check-outs, QR regenerations, session revocations, and system actions.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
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
              <History className="h-3.5 w-3.5 text-emerald-400" /> Audit Log Stream
            </span>
            <span className="text-[11px] text-slate-500">• {logs.length} Recorded Events</span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
            disabled={loading}
            className="rounded-xl border-slate-700 text-slate-200 gap-1.5 text-xs h-8 hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      )}

      <Card className="border-slate-800 bg-slate-900/90 shadow-lg overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Action</th>
                  <th className="p-4">Resource</th>
                  <th className="p-4">Actor</th>
                  <th className="p-4">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-850/50 transition-colors">
                    <td className="p-4 text-slate-400 font-mono text-[11px]">
                      {formatDateTime(log.timestamp)}
                    </td>

                    <td className="p-4 font-bold text-white">
                      {log.action}
                    </td>

                    <td className="p-4 text-slate-300">
                      {log.resource} {log.resourceId ? `(${log.resourceId})` : ''}
                    </td>

                    <td className="p-4 font-mono text-emerald-400 text-[11px]">
                      {log.actorType} &bull; {log.actorId || 'SYSTEM'}
                    </td>

                    <td className="p-4">
                      <Badge
                        variant={log.result === 'SUCCESS' ? 'success' : 'destructive'}
                        className="text-[10px] uppercase font-bold"
                      >
                        {log.result}
                      </Badge>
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
