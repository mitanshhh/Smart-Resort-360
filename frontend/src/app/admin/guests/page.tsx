'use client';

import * as React from 'react';
import { 
  Users, 
  Mail, 
  Phone, 
  Globe, 
  Shield, 
  Search, 
  Plus, 
  Trash2, 
  Loader2, 
  CheckCircle2, 
  UserPlus, 
  QrCode, 
  ExternalLink, 
  Copy, 
  Download, 
  Send 
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogContent } from '@/components/ui/dialog';
import { InternationalPhoneInput } from '@/components/ui/phone-input';
import { NationalitySelect } from '@/components/ui/nationality-select';
import QRCode from 'qrcode';

export default function AdminGuestsPage(_props?: any) {
  const hideHeader = false;
  const [guests, setGuests] = React.useState<any[]>([]);
  const [rooms, setRooms] = React.useState<any[]>([]);
  const [search, setSearch] = React.useState('');
  const [isAddOpen, setIsAddOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  // Check-In QR Pass Modal state
  const [qrPassModal, setQrPassModal] = React.useState<{
    isOpen: boolean;
    guestName: string;
    phone: string;
    roomNumber: string;
    roomId: string;
    qrIdentifier: string;
    maskedUrl: string;
  } | null>(null);

  const [guestQrDataUrl, setGuestQrDataUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (qrPassModal?.maskedUrl) {
      QRCode.toDataURL(qrPassModal.maskedUrl, {
        width: 320,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
        errorCorrectionLevel: 'M',
      })
        .then((url) => setGuestQrDataUrl(url))
        .catch((err) => {
          console.error('Client QR generation failed:', err);
          setGuestQrDataUrl(null);
        });
    } else {
      setGuestQrDataUrl(null);
    }
  }, [qrPassModal?.maskedUrl]);

  const [copied, setCopied] = React.useState(false);
  const [resendingOtp, setResendingOtp] = React.useState(false);
  const [otpSentMsg, setOtpSentMsg] = React.useState<string | null>(null);

  // Form State
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [phone, setPhone] = React.useState('+91');
  const [email, setEmail] = React.useState('');
  const [nationality, setNationality] = React.useState('Indian');
  const [roomNumber, setRoomNumber] = React.useState('101');

  // Calendar Check-in / Check-out selection
  const todayStr = new Date().toISOString().split('T')[0];
  const defaultCheckout = new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
  const [checkInDate, setCheckInDate] = React.useState(todayStr);
  const [checkOutDate, setCheckOutDate] = React.useState(defaultCheckout);
  const [checkOutTime, setCheckOutTime] = React.useState('11:00');

  const loadData = () => {
    fetch('/api/admin/guests')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.guests) {
          setGuests(data.data.guests);
        }
      })
      .catch(() => {});

    fetch('/api/admin/rooms')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.rooms) {
          setRooms(data.data.rooms);
        }
      })
      .catch(() => {});
  };

  React.useEffect(() => {
    loadData();
  }, []);

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !phone || phone.length < 8) return;
    setLoading(true);

    try {
      const res = await fetch('/api/admin/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          phone,
          email,
          nationality,
          roomNumber,
          checkInDate: `${checkInDate}T15:00:00.000Z`,
          checkOutDate: `${checkOutDate}T${checkOutTime}:00.000Z`,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setIsAddOpen(false);
        setFirstName('');
        setLastName('');
        setPhone('+91');
        setEmail('');
        setSuccessMsg(`Guest "${firstName} ${lastName}" checked into Room ${roomNumber}!`);
        setTimeout(() => setSuccessMsg(null), 5000);
        loadData();

        // Open QR Pass modal immediately
        if (data.data?.room) {
          const r = data.data.room;
          const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
          setQrPassModal({
            isOpen: true,
            guestName: `${data.data.guest?.firstName} ${data.data.guest?.lastName || ''}`.trim(),
            phone: data.data.guest?.phone,
            roomNumber: r.number,
            roomId: r.id,
            qrIdentifier: r.qrIdentifier,
            maskedUrl: `${origin}/r/${r.qrIdentifier}`,
          });
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async (targetPhone: string, code: string) => {
    setResendingOtp(true);
    setOtpSentMsg(null);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: targetPhone, roomCode: code }),
      });
      const data = await res.json();
      if (data.success) {
        setOtpSentMsg(`SMS verification code resent to ${data.data?.maskedPhone || targetPhone}`);
        setTimeout(() => setOtpSentMsg(null), 4000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setResendingOtp(false);
    }
  };

  const handleDeleteGuest = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove guest ${name}?`)) return;

    try {
      const res = await fetch(`/api/admin/guests/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Guest "${name}" removed successfully.`);
        setTimeout(() => setSuccessMsg(null), 4000);
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = guests.filter(
    (g) =>
      g.firstName?.toLowerCase().includes(search.toLowerCase()) ||
      g.lastName?.toLowerCase().includes(search.toLowerCase()) ||
      g.phone?.includes(search) ||
      g.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-950 border border-emerald-800 text-emerald-300 text-sm font-semibold flex items-center gap-2 shadow-lg animate-in slide-in-from-top duration-300">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight font-display">
              Guest Profiles CRM
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Directory of registered guests, masked in-room QR passes, and real-time mobile OTP activation.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-64">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, email..."
                className="bg-slate-900 border-slate-800 text-white rounded-xl text-xs h-9"
              />
            </div>
            <Button
              variant="gradient"
              size="sm"
              onClick={() => setIsAddOpen(true)}
              className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20"
            >
              <Plus className="h-4 w-4" /> Add Guest
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-300 font-bold flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-emerald-400" /> Guest CRM Directory
            </span>
            <span className="text-[11px] text-slate-500">• {guests.length} Profiles</span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-48 sm:w-60">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search guests..."
                className="bg-slate-900 border-slate-800 text-white rounded-xl text-xs h-8"
              />
            </div>
            <Button
              variant="gradient"
              size="sm"
              onClick={() => setIsAddOpen(true)}
              className="rounded-xl text-xs gap-1.5 h-8 font-bold shadow-md shadow-emerald-500/20"
            >
              <Plus className="h-3.5 w-3.5" /> Add Guest
            </Button>
          </div>
        </div>
      )}

      <Card className="border-slate-800 bg-slate-900/90 shadow-lg overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Mobile / Phone (OTP)</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Nationality</th>
                  <th className="p-4">Current Stay</th>
                  <th className="p-4 text-right">In-Room Pass / QR</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500 text-xs">
                      No guests found. Click &quot;Check-In New Guest&quot; to add a customer.
                    </td>
                  </tr>
                ) : (
                  filtered.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-850/50 transition-colors">
                      <td className="p-4 font-bold text-white text-sm">
                        {g.firstName} {g.lastName}
                      </td>
                      <td className="p-4 font-mono text-emerald-400">
                        {g.phone}
                      </td>
                      <td className="p-4 text-slate-300">
                        {g.email}
                      </td>
                      <td className="p-4">
                        {g.nationality || 'Indian'}
                      </td>
                      <td className="p-4">
                        {g.currentRoom ? (
                          <Badge variant="success" className="text-[10px]">
                            Room {g.currentRoom}
                          </Badge>
                        ) : (
                          <span className="text-slate-500 text-[11px]">No active stay</span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        {g.currentRoom && g.qrIdentifier ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
                              setQrPassModal({
                                isOpen: true,
                                guestName: `${g.firstName} ${g.lastName || ''}`.trim(),
                                phone: g.phone,
                                roomNumber: g.currentRoom,
                                roomId: `room_${g.currentRoom}`,
                                qrIdentifier: g.qrIdentifier,
                                maskedUrl: `${origin}/r/${g.qrIdentifier}`,
                              });
                            }}
                            className="h-7 text-[11px] gap-1.5 rounded-lg border-slate-700 text-slate-200 hover:text-white"
                          >
                            <QrCode className="h-3.5 w-3.5 text-emerald-400" />
                            View QR Pass
                          </Button>
                        ) : (
                          <span className="text-slate-600 text-[11px]">—</span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteGuest(g.id, `${g.firstName} ${g.lastName}`)}
                          className="h-8 w-8 p-0 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg"
                          title="Remove Guest Profile"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add Guest Modal */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-md bg-slate-900 border-slate-800 text-white rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">Check-In New Guest</DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Add guest details with international phone number for instant OTP verification and in-room QR activation.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddGuest} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">First Name *</label>
                <Input
                  required
                  placeholder="e.g. Abhijith"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white rounded-xl text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Last Name</label>
                <Input
                  placeholder="e.g. Ramesh"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Mobile Phone Number (OTP) *</label>
              <InternationalPhoneInput
                value={phone}
                onChange={setPhone}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Nationality</label>
                <NationalitySelect
                  value={nationality}
                  onChange={setNationality}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Assign Room *</label>
                <select
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  className="w-full h-9 rounded-xl bg-slate-800 border border-slate-700 text-white px-3 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.number}>
                      Room {r.number} ({r.type}) — ${r.basePrice}/night
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Stay Dates Calendar Selector */}
            <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-slate-950/60 border border-slate-800">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-400">Check-In Date</label>
                <Input
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white rounded-xl text-xs h-9"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-400">Check-Out Date &amp; Time</label>
                <div className="flex gap-1.5">
                  <Input
                    type="date"
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    className="bg-slate-800 border-slate-700 text-white rounded-xl text-xs h-9"
                    required
                  />
                  <select
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    className="h-9 rounded-xl bg-slate-800 border border-slate-700 text-white px-2 text-xs focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="10:00">10:00 AM</option>
                    <option value="11:00">11:00 AM</option>
                    <option value="12:00">12:00 PM</option>
                    <option value="14:00">2:00 PM</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Email Address (Optional)</label>
              <Input
                type="email"
                placeholder="guest@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white rounded-xl text-xs"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-800">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsAddOpen(false)}
                className="text-slate-400 hover:text-white rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="gradient"
                disabled={loading}
                className="rounded-xl text-xs gap-1.5 font-semibold"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Complete Check-In &amp; Generate QR Pass
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Guest Check-In Pass & Masked QR Modal */}
      {qrPassModal && (
        <Dialog open={qrPassModal.isOpen} onOpenChange={(open) => !open && setQrPassModal(null)}>
          <DialogContent className="max-w-md bg-slate-900 border-slate-800 text-white rounded-3xl p-6 shadow-2xl text-center space-y-4">
            <DialogHeader>
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-1">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <DialogTitle className="text-xl font-bold text-white">
                Guest In-Room QR Pass
              </DialogTitle>
              <DialogDescription className="text-slate-400 text-xs">
                {qrPassModal.guestName} &bull; Room {qrPassModal.roomNumber} &bull; {qrPassModal.phone}
              </DialogDescription>
            </DialogHeader>

            {otpSentMsg && (
              <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs flex items-center justify-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{otpSentMsg}</span>
              </div>
            )}

            {/* QR Code Image Preview */}
            <div className="p-4 rounded-2xl bg-white w-fit mx-auto shadow-xl flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={guestQrDataUrl || `/api/admin/rooms/${qrPassModal.roomId || `room_${qrPassModal.roomNumber}`}/qr`}
                alt={`Room ${qrPassModal.roomNumber} QR Pass`}
                className="w-48 h-48 mx-auto"
              />
            </div>

            {/* Masked Cryptographic URL */}
            <div className="space-y-1 text-left bg-slate-950/80 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Secure Masked Access URL:
              </span>
              <p className="font-mono text-xs text-emerald-400 truncate select-all">
                {qrPassModal.maskedUrl}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(qrPassModal.maskedUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 3000);
                }}
                className="rounded-xl border-slate-700 text-slate-200 text-xs gap-1.5"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? 'Copied Link!' : 'Copy Masked Link'}
              </Button>

              <a
                href={guestQrDataUrl || `/api/admin/rooms/${qrPassModal.roomId || `room_${qrPassModal.roomNumber}`}/qr?download=true`}
                download={`room_${qrPassModal.roomNumber}_qr_pass.png`}
                className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Download PNG
              </a>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <a
                href={qrPassModal.maskedUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-500/20 hover:brightness-110 transition-all"
              >
                <ExternalLink className="h-4 w-4" />
                Open In-Room Activation
              </a>

              <Button
                variant="ghost"
                size="sm"
                disabled={resendingOtp}
                onClick={() => handleResendOtp(qrPassModal.phone, qrPassModal.qrIdentifier)}
                className="text-xs text-slate-400 hover:text-emerald-400 gap-1.5"
              >
                {resendingOtp ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Resend SMS OTP Code to Mobile
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
