'use client';

import * as React from 'react';
import { History, Shield, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo, formatDateTime } from '@/lib/utils/utils';


export function AdminAuditLogsView({ hideHeader = false }: { hideHeader?: boolean }) {
  // hideHeader is injected directly as a prop when used as a component inside another page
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
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F8F5EE] flex items-center justify-center shrink-0">
              <History className="h-5 w-5 text-[#C89B3C]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#14213D] tracking-tight font-display">
                Security &amp; Operations Audit Trail
              </h1>
              <p className="text-xs text-[#647084] mt-1 max-w-2xl">
                Immutable log of check-ins, check-outs, QR regenerations, session revocations, and system actions.
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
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
              <History className="h-4 w-4 text-[#C89B3C]" /> Audit Log Stream
            </span>
            <span className="text-[11px] text-[#647084]">â€¢ {logs.length} Recorded Events</span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
            disabled={loading}
            className="rounded-xl border-[#E5E1D8] text-[#14213D] hover:bg-[#F8F5EE] gap-1.5 text-xs h-8"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      )}

      <Card className="border-[#E5E1D8] bg-white shadow-sm rounded-3xl overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            {logs.length === 0 && !loading ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="w-16 h-16 rounded-full bg-[#F8F5EE] flex items-center justify-center mb-4">
                  <History className="h-8 w-8 text-[#C89B3C]" />
                </div>
                <h3 className="text-[#14213D] font-bold text-sm mb-1">No audit logs found</h3>
                <p className="text-xs text-[#647084]">System and security actions will appear here in real-time.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs text-[#647084]">
                <thead className="bg-[#FDFBF7] text-[#14213D] uppercase font-semibold border-b border-[#E5E1D8] text-[10px]">
                  <tr>
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">Action</th>
                    <th className="p-4">Resource</th>
                    <th className="p-4">Actor</th>
                    <th className="p-4">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E1D8]">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FDFBF7] transition-colors">
                      <td className="p-4 text-[#647084] font-mono text-[11px]">
                        {formatDateTime(log.timestamp)}
                      </td>

                      <td className="p-4 font-bold text-[#14213D]">
                        {log.action}
                      </td>

                      <td className="p-4 text-[#14213D]">
                        {log.resource} {log.resourceId ? `(${log.resourceId})` : ''}
                      </td>

                      <td className="p-4 font-mono text-[#C89B3C] font-semibold text-[11px]">
                        {log.actorType} &bull; {log.actorId || 'SYSTEM'}
                      </td>

                      <td className="p-4">
                        <Badge
                          variant="outline"
                          className={`text-[10px] uppercase font-bold ${log.result === 'SUCCESS' ? 'border-[#C89B3C] text-[#C89B3C]' : 'border-rose-400 text-rose-500'}`}
                        >
                          {log.result}
                        </Badge>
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