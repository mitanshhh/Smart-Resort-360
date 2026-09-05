'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { 
  ClipboardList, 
  Sparkles, 
  Wrench, 
  UtensilsCrossed, 
  PhoneCall, 
  Car, 
  Clock, 
  CheckCircle2, 
  RefreshCw,
  Eye,
  Activity,
  Package
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { timeAgo } from '@/lib/utils/utils';
import { AdminInventoryView } from '@/app/admin/inventory/AdminInventoryView';

export default function ServiceAndFBHubPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState('tickets');

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab) setActiveTab(tab);
    }
  }, []);

  const [requests, setRequests] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [typeFilter, setTypeFilter] = React.useState('ALL');

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const query = typeFilter === 'ALL' ? '' : `?type=${typeFilter}`;
      const res = await fetch(`/api/staff/requests${query}`);
      const data = await res.json();
      if (data.success && data.data?.requests) {
        setRequests(data.data.requests);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (activeTab === 'tickets') {
      fetchRequests();
    }
  }, [typeFilter, activeTab]);

  const setTab = (tabName: string) => {
    setActiveTab(tabName);
    router.push(`/admin/requests?tab=${tabName}`);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Unified Top Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E1D8] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14213D] tracking-tight font-display flex items-center gap-2.5">
            {activeTab === 'inventory' ? (
              <>
                <Package className="h-7 w-7 text-[#C89B3C]" />
                F&amp;B Inventory &amp; F&amp;B Optimization
              </>
            ) : (
              <>
                <ClipboardList className="h-7 w-7 text-[#C89B3C]" />
                Live Service Tickets &amp; Dispatch
              </>
            )}
          </h1>
          <p className="text-xs text-[#647084] mt-1">
            {activeTab === 'inventory' 
              ? 'Real-time stock tracking, chef purchase orders, and AI-assisted menu costing optimization.' 
              : 'Real-time service request logs, department dispatching, and resolution workflows.'}
          </p>
        </div>

        {/* Pill Tabs */}
        <div className="flex items-center gap-1.5 bg-[#FDFBF7] p-1.5 rounded-2xl border border-[#E5E1D8] self-start sm:self-auto overflow-x-auto">
          {[
            { id: 'tickets', label: 'Live Service Tickets', icon: ClipboardList },
            { id: 'inventory', label: 'F&B Inventory & Replenishment', icon: Package },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-[#C89B3C] text-white shadow-md shadow-[#C89B3C]/20'
                    : 'text-[#647084] hover:text-[#14213D] hover:bg-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Live Service Tickets */}
      {activeTab === 'tickets' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 p-1 rounded-xl bg-white border border-[#E5E1D8] w-fit shadow-sm">
              {['ALL', 'HOUSEKEEPING', 'MAINTENANCE', 'ROOM_SERVICE', 'RECEPTION'].map((type) => (
                <button
                  key={type}
                  onClick={() => setTypeFilter(type)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    typeFilter === type
                      ? 'bg-[#C89B3C] text-white shadow-sm'
                      : 'text-[#647084] hover:text-[#14213D] hover:bg-[#FDFBF7]'
                  }`}
                >
                  {type.replace('_', ' ')}
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchRequests}
              disabled={loading}
              className="rounded-xl border-[#E5E1D8] text-[#14213D] hover:bg-[#FDFBF7] gap-2 text-xs bg-white shadow-sm"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          <Card className="border-[#E5E1D8] bg-white shadow-lg overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#14213D]">
                  <thead className="bg-[#FDFBF7] text-[#647084] uppercase font-semibold border-b border-[#E5E1D8] text-[11px]">
                    <tr>
                      <th className="p-4">Room &amp; Guest</th>
                      <th className="p-4">Department</th>
                      <th className="p-4">Description</th>
                      <th className="p-4">Priority</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Source</th>
                      <th className="p-4 text-right">Logged Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E1D8]">
                    {requests.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-[#647084] text-xs">
                          No service requests recorded.
                        </td>
                      </tr>
                    ) : (
                      requests.map((r) => (
                        <tr key={r.id} className="hover:bg-[#FDFBF7] transition-colors">
                          <td className="p-4">
                            <span className="font-bold text-[#14213D] text-[13px]">Room {r.roomNumber}</span>
                            <p className="text-[11px] text-[#647084]">{r.guestName}</p>
                          </td>

                          <td className="p-4 font-semibold text-[#14213D]">
                            {r.type}
                          </td>

                          <td className="p-4 text-[#14213D] font-medium max-w-xs">
                            {r.description}
                          </td>

                          <td className="p-4">
                            <Badge
                              variant={r.priority === 'URGENT' ? 'destructive' : r.priority === 'HIGH' ? 'warning' : 'secondary'}
                              className={`text-[10px] uppercase font-bold ${r.priority === 'URGENT' ? 'bg-[#FDF2F2] text-[#E02424] hover:bg-[#FDF2F2]' : r.priority === 'HIGH' ? 'bg-[#FEF5E5] text-[#D08112] hover:bg-[#FEF5E5]' : 'bg-[#F2EFE9] text-[#647084] hover:bg-[#F2EFE9]'}`}
                            >
                              {r.priority}
                            </Badge>
                          </td>

                          <td className="p-4">
                            <Badge
                              variant={r.status === 'COMPLETED' ? 'success' : r.status === 'PENDING' ? 'warning' : 'info'}
                              className={`text-[10px] uppercase font-bold ${r.status === 'COMPLETED' ? 'bg-[#E5F9F1] text-[#046C4E] hover:bg-[#E5F9F1]' : r.status === 'PENDING' ? 'bg-[#FEF5E5] text-[#D08112] hover:bg-[#FEF5E5]' : 'bg-[#FDFBF7] border border-[#E5E1D8] text-[#14213D] hover:bg-[#FDFBF7]'}`}
                            >
                              {r.status}
                            </Badge>
                          </td>

                          <td className="p-4 text-[11px] text-[#647084] capitalize">
                            {r.source || 'In-Room'}
                          </td>

                          <td className="p-4 text-[11px] text-[#647084] text-right">
                            {timeAgo(r.createdAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab 2: F&B Inventory & Replenishment */}
      {activeTab === 'inventory' && (
        <div className="animate-in fade-in duration-300">
          <AdminInventoryView hideHeader={true} />
        </div>
      )}
    </div>
  );
}
