'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { 
  Settings, 
  Save, 
  CheckCircle2, 
  Building2, 
  Wifi, 
  Clock, 
  Phone, 
  Mail, 
  ShieldCheck, 
  History 
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { AdminSessionsView } from '@/app/admin/sessions/AdminSessionsView';
import { AdminAuditLogsView } from '@/app/admin/audit-logs/AdminAuditLogsView';

export default function SystemAndSecurityHubPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState('settings');

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab) setActiveTab(tab);
    }
  }, []);

  const [settings, setSettings] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (activeTab === 'settings') {
      fetch('/api/admin/settings')
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data?.settings) {
            setSettings(data.data.settings);
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [activeTab]);

  const setTab = (tabName: string) => {
    setActiveTab(tabName);
    router.push(`/admin/settings?tab=${tabName}`);
  };

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      const data = await res.json();
      if (data.success) {
        setNotice('Resort settings saved successfully');
        setTimeout(() => setNotice(null), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Unified Top Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E1D8] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14213D] tracking-tight font-display flex items-center gap-3">
            {activeTab === 'sessions' ? (
              <>
                <div className="w-10 h-10 rounded-xl bg-[#F8F5EE] flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-5 w-5 text-[#C89B3C]" />
                </div>
                Active Guest Sessions &amp; Security Tokens
              </>
            ) : activeTab === 'audit' ? (
              <>
                <div className="w-10 h-10 rounded-xl bg-[#F8F5EE] flex items-center justify-center shrink-0">
                  <History className="h-5 w-5 text-[#C89B3C]" />
                </div>
                Security &amp; Operations Audit Trail
              </>
            ) : (
              <>
                <div className="w-10 h-10 rounded-xl bg-[#F8F5EE] flex items-center justify-center shrink-0">
                  <Settings className="h-5 w-5 text-[#C89B3C]" />
                </div>
                Resort Configuration &amp; Master Settings
              </>
            )}
          </h1>
          <p className="text-xs text-[#647084] mt-2 max-w-2xl">
            {activeTab === 'sessions'
              ? 'Real-time security inspector for authenticated guest tokens and instant revocation controls.'
              : activeTab === 'audit'
              ? 'Immutable log of check-ins, check-outs, QR regenerations, session revocations, and system actions.'
              : 'Global resort information, Wi-Fi credentials, emergency contacts, and guest concierge defaults.'}
          </p>
        </div>

        {/* Pill Tabs */}
        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-[#E5E1D8] shadow-sm self-start sm:self-auto overflow-x-auto">
          {[
            { id: 'settings', label: 'Resort Settings', icon: Building2 },
            { id: 'sessions', label: 'Active Sessions', icon: ShieldCheck },
            { id: 'audit', label: 'Audit Logs', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-[#C89B3C] text-white shadow-md shadow-[#C89B3C]/20'
                    : 'text-[#14213D] hover:bg-[#F8F5EE]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Resort Settings */}
      {activeTab === 'settings' && (
        <div className="space-y-6 max-w-3xl animate-in fade-in duration-300">
          {notice && (
            <div className="p-4 rounded-2xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20">
              <CheckCircle2 className="h-4 w-4" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            <Card className="border-[#E5E1D8] bg-white shadow-sm rounded-3xl overflow-hidden">
              <CardHeader className="pb-3 border-b border-[#E5E1D8] bg-[#FDFBF7]">
                <CardTitle className="text-base font-bold text-[#14213D] flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-[#C89B3C]" />
                  General Resort Identity
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4 text-xs">
                <div>
                  <label className="text-[10px] text-[#647084] font-semibold uppercase">Resort Display Name</label>
                  <Input
                    value={settings.resort_name || ''}
                    onChange={(e) => handleChange('resort_name', e.target.value)}
                    className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] focus-visible:ring-[#C89B3C]"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#647084] font-semibold uppercase">Physical Address</label>
                  <Input
                    value={settings.resort_address || ''}
                    onChange={(e) => handleChange('resort_address', e.target.value)}
                    className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] focus-visible:ring-[#C89B3C]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] text-[#647084] font-semibold uppercase">Main Phone</label>
                    <Input
                      value={settings.resort_phone || ''}
                      onChange={(e) => handleChange('resort_phone', e.target.value)}
                      className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] focus-visible:ring-[#C89B3C]"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-[#647084] font-semibold uppercase">Concierge Email</label>
                    <Input
                      value={settings.resort_email || ''}
                      onChange={(e) => handleChange('resort_email', e.target.value)}
                      className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] focus-visible:ring-[#C89B3C]"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E5E1D8] bg-white shadow-sm rounded-3xl overflow-hidden">
              <CardHeader className="pb-3 border-b border-[#E5E1D8] bg-[#FDFBF7]">
                <CardTitle className="text-base font-bold text-[#14213D] flex items-center gap-2">
                  <Wifi className="h-5 w-5 text-[#C89B3C]" />
                  Guest High-Speed WiFi
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] text-[#647084] font-semibold uppercase">WiFi SSID (Network Name)</label>
                    <Input
                      value={settings.wifi_ssid || ''}
                      onChange={(e) => handleChange('wifi_ssid', e.target.value)}
                      className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] focus-visible:ring-[#C89B3C]"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-[#647084] font-semibold uppercase">WiFi Password</label>
                    <Input
                      value={settings.wifi_password || ''}
                      onChange={(e) => handleChange('wifi_password', e.target.value)}
                      className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] font-mono focus-visible:ring-[#C89B3C]"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Button
              type="submit"
              variant="default"
              disabled={saving}
              className="rounded-xl text-xs font-bold gap-2 bg-[#C89B3C] text-white hover:bg-[#B3872F] shadow-md shadow-[#C89B3C]/20 px-6 py-2.5 h-11 border-none"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Resort Configuration'}
            </Button>
          </form>
        </div>
      )}

      {/* Tab 2: Active Guest Sessions */}
      {activeTab === 'sessions' && (
        <div className="animate-in fade-in duration-300">
          <AdminSessionsView hideHeader={true} />
        </div>
      )}

      {/* Tab 3: Security Audit Logs */}
      {activeTab === 'audit' && (
        <div className="animate-in fade-in duration-300">
          <AdminAuditLogsView hideHeader={true} />
        </div>
      )}
    </div>
  );
}
