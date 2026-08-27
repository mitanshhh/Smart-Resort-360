'use client';

import * as React from 'react';
import { Settings, Save, CheckCircle2, Building2, Wifi, Clock, Phone, Mail } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function AdminSettingsPage() {
  const [settings, setSettings] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch('/api/admin/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.settings) {
          setSettings(data.data.settings);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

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
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tight font-display">
          Resort Configuration &amp; Metadata
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Customize global resort identity, guest WiFi credentials, operating hours, and contact information.
        </p>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
          <CardHeader className="pb-3 border-b border-slate-800">
            <CardTitle className="text-base text-white flex items-center gap-2">
              <Building2 className="h-4 w-4 text-emerald-400" />
              General Resort Identity
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4 text-xs">
            <div>
              <label className="text-slate-400 font-semibold uppercase">Resort Display Name</label>
              <Input
                value={settings.resort_name || ''}
                onChange={(e) => handleChange('resort_name', e.target.value)}
                className="mt-1 bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div>
              <label className="text-slate-400 font-semibold uppercase">Physical Address</label>
              <Input
                value={settings.resort_address || ''}
                onChange={(e) => handleChange('resort_address', e.target.value)}
                className="mt-1 bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 font-semibold uppercase">Main Phone</label>
                <Input
                  value={settings.resort_phone || ''}
                  onChange={(e) => handleChange('resort_phone', e.target.value)}
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold uppercase">Concierge Email</label>
                <Input
                  value={settings.resort_email || ''}
                  onChange={(e) => handleChange('resort_email', e.target.value)}
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/90 shadow-lg">
          <CardHeader className="pb-3 border-b border-slate-800">
            <CardTitle className="text-base text-white flex items-center gap-2">
              <Wifi className="h-4 w-4 text-cyan-400" />
              Guest High-Speed WiFi
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 font-semibold uppercase">WiFi SSID (Network Name)</label>
                <Input
                  value={settings.wifi_ssid || ''}
                  onChange={(e) => handleChange('wifi_ssid', e.target.value)}
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold uppercase">WiFi Password</label>
                <Input
                  value={settings.wifi_password || ''}
                  onChange={(e) => handleChange('wifi_password', e.target.value)}
                  className="mt-1 bg-slate-800 border-slate-700 text-white font-mono text-emerald-400"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Button
          type="submit"
          variant="gradient"
          disabled={saving}
          className="rounded-xl text-xs gap-2 shadow-lg shadow-emerald-500/20 px-6 py-2.5 h-11"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Resort Configuration'}
        </Button>
      </form>
    </div>
  );
}
