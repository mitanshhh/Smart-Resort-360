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
import { cn } from '@/lib/utils/utils';
import QRCode from 'qrcode';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { format as dfFormat, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isToday, startOfWeek, endOfWeek } from 'date-fns';
import { ChevronDown, ChevronLeft, ChevronRight, Check, Calendar as CalendarIcon, BedDouble, Clock } from 'lucide-react';


export function AdminGuestsView({ hideHeader = false }: { hideHeader?: boolean }) {
  // hideHeader is injected directly as a prop when used as a component inside another page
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
            <h1 className="text-3xl font-bold text-[#14213D] tracking-tight font-display">
              Guest Profiles CRM
            </h1>
            <p className="text-[13px] text-[#647084] mt-1 max-w-2xl">
              Directory of registered guests, masked in-room QR passes, and real-time mobile OTP activation.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-64">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, email..."
                className="bg-white border-[#E5E1D8] text-[#14213D] rounded-full text-[13px] h-10 px-4 placeholder:text-gray-400 shadow-sm"
              />
            </div>
            <Button
              onClick={() => setIsAddOpen(true)}
              className="rounded-full bg-[#B8860B] hover:bg-[#996515] text-white text-[13px] gap-1.5 h-10 px-6 font-bold shadow-sm"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} /> Add Guest
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-[#14213D] font-bold flex items-center gap-2">
              <Users className="h-4 w-4 text-[#C89B3C]" /> Guest CRM Directory
            </span>
            <span className="text-[11px] text-[#647084] font-medium">â€¢ {guests.length} Profiles</span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-48 sm:w-60">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search guests..."
                className="bg-white border-[#E5E1D8] text-[#14213D] rounded-full text-[13px] h-9 px-4 placeholder:text-gray-400 shadow-sm"
              />
            </div>
            <Button
              onClick={() => setIsAddOpen(true)}
              className="rounded-full bg-[#B8860B] hover:bg-[#996515] text-white text-[13px] gap-1.5 h-9 px-5 font-bold shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} /> Add Guest
            </Button>
          </div>
        </div>
      )}

      <Card className="border-[#E5E1D8] bg-white shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] text-[#14213D]">
              <thead className="bg-transparent text-[#8A919D] uppercase tracking-wider font-semibold border-b border-[#E5E1D8] text-[10px]">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Mobile / Phone (OTP)</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Nationality</th>
                  <th className="px-6 py-4">Current Stay</th>
                  <th className="px-6 py-4 text-center">In-Room Pass / QR</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[#647084] text-sm">
                      No guests found. Click &quot;Check-In New Guest&quot; to add a customer.
                    </td>
                  </tr>
                ) : (
                  filtered.map((g) => (
                    <tr key={g.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-[#14213D] text-[13px]">
                        {g.firstName} {g.lastName}
                      </td>
                      <td className="px-6 py-4 font-mono font-medium text-[#159A62]">
                        {g.phone}
                      </td>
                      <td className="px-6 py-4 text-[#647084]">
                        {g.email}
                      </td>
                      <td className="px-6 py-4 text-[#14213D]">
                        {g.nationality || 'Indian'}
                      </td>
                      <td className="px-6 py-4">
                        {g.currentRoom ? (
                          <Badge className="bg-[#E8F7EF] text-[#16824B] hover:bg-[#E8F7EF] text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">
                            Room {g.currentRoom}
                          </Badge>
                        ) : (
                          <span className="text-[#8A919D] text-[11px] font-medium">No active stay</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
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
                            className="h-8 px-4 text-[12px] font-bold gap-2 rounded-full border-[#E5E1D8] text-[#14213D] hover:bg-gray-50 bg-white"
                          >
                            <QrCode className="h-4 w-4 text-[#159A62]" />
                            View QR Pass
                          </Button>
                        ) : (
                          <span className="text-[#8A919D] text-[11px] font-medium">â€”</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteGuest(g.id, `${g.firstName} ${g.lastName}`)}
                          className="h-8 w-8 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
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
        <DialogContent className="max-w-md bg-white border-[#E5E1D8] text-[#14213D] rounded-3xl p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-[#14213D] font-display">Check-In New Guest</DialogTitle>
            <DialogDescription className="text-[#647084] text-[13px]">
              Add guest details with international phone number for instant OTP verification and in-room QR activation.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddGuest} className="space-y-5 mt-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">First Name *</label>
                <Input
                  required
                  placeholder="e.g. Abhijith"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="h-11 bg-white border-[#E5E1D8] text-[#14213D] rounded-xl focus:ring-[#C89B3C] placeholder:text-gray-400"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Last Name</label>
                <Input
                  placeholder="e.g. Ramesh"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="h-11 bg-white border-[#E5E1D8] text-[#14213D] rounded-xl focus:ring-[#C89B3C] placeholder:text-gray-400"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Mobile Phone Number (OTP) *</label>
              <div className="bg-white rounded-xl focus-within:ring-1 focus-within:ring-[#C89B3C] focus-within:border-[#C89B3C]">
                <InternationalPhoneInput
                  value={phone}
                  onChange={setPhone}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Nationality</label>
                <NationalitySelect
                  value={nationality}
                  onChange={setNationality}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Assign Room *</label>
                <CustomSelect
                  value={roomNumber}
                  onValueChange={setRoomNumber}
                  options={rooms.map((r) => ({
                    value: r.number,
                    label: `Room ${r.number} (${r.type}) â€” $${r.basePrice}/night`,
                    icon: BedDouble
                  }))}
                  placeholder="Select an available room"
                  icon={BedDouble}
                  required
                />
              </div>
            </div>

            {/* Stay Dates Calendar Selector */}
            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-[#FDFBF7] border border-[#E5E1D8]">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[#14213D] uppercase tracking-wider">Check-In Date</label>
                <CustomDatePicker
                  value={checkInDate}
                  onSelect={setCheckInDate}
                  placeholder="Select Date"
                  icon={CalendarIcon}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[#14213D] uppercase tracking-wider">Check-Out Date</label>
                <CustomDatePicker
                  value={checkOutDate}
                  onSelect={setCheckOutDate}
                  placeholder="Select Date"
                  icon={CalendarIcon}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[#14213D] uppercase tracking-wider">Time</label>
                <CustomSelect
                  value={checkOutTime}
                  onValueChange={setCheckOutTime}
                  options={[
                    { value: "09:00", label: "09:00 AM", icon: Clock },
                    { value: "09:30", label: "09:30 AM", icon: Clock },
                    { value: "10:00", label: "10:00 AM", icon: Clock },
                    { value: "10:30", label: "10:30 AM", icon: Clock },
                    { value: "11:00", label: "11:00 AM", icon: Clock },
                    { value: "11:30", label: "11:30 AM", icon: Clock },
                    { value: "12:00", label: "12:00 PM", icon: Clock },
                    { value: "14:00", label: "02:00 PM", icon: Clock }
                  ]}
                  placeholder="Time"
                  icon={Clock}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Email Address (Optional)</label>
              <Input
                type="email"
                placeholder="guest@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 bg-white border-[#E5E1D8] text-[#14213D] rounded-xl focus:ring-[#C89B3C] placeholder:text-gray-400"
              />
            </div>

            <div className="pt-5 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsAddOpen(false)}
                className="text-[#647084] hover:text-[#14213D] hover:bg-gray-50 rounded-full text-[13px] font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="rounded-full bg-[#C89B3C] hover:bg-[#B8860B] text-white text-[13px] gap-1.5 font-bold shadow-sm px-6 h-10 transition-all"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Complete Check-In &amp; Generate QR Pass
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Guest Check-In Pass & Masked QR Modal */}
      {qrPassModal && (
        <Dialog open={qrPassModal.isOpen} onOpenChange={(open) => !open && setQrPassModal(null)}>
          <DialogContent className="max-w-md bg-white border-[#E5E1D8] rounded-3xl p-6 shadow-xl text-center space-y-4">
            <DialogHeader>
              <div className="w-12 h-12 rounded-full bg-[#E8F7EF] text-[#16824B] flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="h-6 w-6" strokeWidth={2.5} />
              </div>
              <DialogTitle className="text-2xl font-bold text-[#14213D] font-display">
                Guest In-Room QR Pass
              </DialogTitle>
              <DialogDescription className="text-[#647084] text-[13px]">
                {qrPassModal.guestName} &bull; Room {qrPassModal.roomNumber} &bull; {qrPassModal.phone}
              </DialogDescription>
            </DialogHeader>

            {otpSentMsg && (
              <div className="p-3 rounded-xl bg-[#E8F7EF] border border-[#16824B]/20 text-[#16824B] text-[13px] font-bold flex items-center justify-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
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
            <div className="space-y-1 text-left bg-[#FDFBF7] p-4 rounded-2xl border border-[#E5E1D8]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#647084]">
                Secure Masked Access URL:
              </span>
              <p className="font-mono text-[13px] text-[#159A62] font-semibold truncate select-all">
                {qrPassModal.maskedUrl}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(qrPassModal.maskedUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 3000);
                }}
                className="rounded-full border-[#E5E1D8] bg-white text-[#14213D] text-[12px] font-bold h-10 gap-2 hover:bg-gray-50"
              >
                <Copy className="h-4 w-4 text-[#C89B3C]" />
                {copied ? 'Copied Link!' : 'Copy Masked Link'}
              </Button>

              <a
                href={guestQrDataUrl || `/api/admin/rooms/${qrPassModal.roomId || `room_${qrPassModal.roomNumber}`}/qr?download=true`}
                download={`room_${qrPassModal.roomNumber}_qr_pass.png`}
                className="inline-flex items-center justify-center gap-1.5 text-[12px] font-bold px-4 py-2 h-10 rounded-full bg-[#14213D] hover:bg-[#0A1128] text-white shadow-sm transition-colors"
              >
                <Download className="h-4 w-4" />
                Download PNG
              </a>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <a
                href={qrPassModal.maskedUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 h-12 rounded-full bg-[#C89B3C] hover:bg-[#B8860B] text-white text-[13px] font-bold shadow-sm transition-all"
              >
                <ExternalLink className="h-4 w-4" strokeWidth={2.5} />
                Open In-Room Activation
              </a>

              <Button
                variant="ghost"
                disabled={resendingOtp}
                onClick={() => handleResendOtp(qrPassModal.phone, qrPassModal.qrIdentifier)}
                className="text-[12px] font-bold text-[#647084] hover:text-[#14213D] gap-1.5 rounded-full"
              >
                {resendingOtp ? <Loader2 className="h-4 w-4 animate-spin text-[#C89B3C]" /> : <Send className="h-4 w-4 text-[#C89B3C]" />}
                Resend SMS OTP Code to Mobile
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function CustomSelect({ value, onValueChange, options, placeholder, required, icon: Icon }: any) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} required={required}>
      <SelectPrimitive.Trigger className="w-full h-11 rounded-xl bg-white border border-[#E5E1D8] text-[#14213D] px-3 text-[13px] focus:ring-1 focus:ring-[#C89B3C] focus:border-[#C89B3C] focus:outline-none flex items-center justify-between shadow-sm group">
        <div className="flex items-center gap-2 overflow-hidden">
          {Icon && <Icon className="h-4 w-4 text-[#C89B3C] shrink-0" />}
          <SelectPrimitive.Value placeholder={placeholder} className="truncate" />
        </div>
        <SelectPrimitive.Icon>
          <ChevronDown className="h-4 w-4 text-[#647084] group-focus:text-[#C89B3C] transition-colors" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content className="z-[100] overflow-hidden bg-white rounded-xl border border-[#E5E1D8] shadow-lg animate-in fade-in-80 zoom-in-95" position="popper" sideOffset={4}>
          <SelectPrimitive.Viewport className="p-1">
            {options.length === 0 ? (
              <div className="p-2 text-[13px] text-[#647084]">No options found</div>
            ) : (
              options.map((opt: any) => (
                <SelectPrimitive.Item 
                  key={opt.value} 
                  value={opt.value}
                  className="relative flex w-full cursor-pointer select-none items-center rounded-lg py-2.5 pl-3 pr-9 text-[13px] text-[#14213D] outline-none focus:bg-[#FDFBF7] focus:text-[#14213D] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 hover:bg-[#FDFBF7]"
                >
                  <div className="flex items-center gap-2">
                    {opt.icon && <opt.icon className="h-4 w-4 text-[#C89B3C]" />}
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                  </div>
                  <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                    <SelectPrimitive.ItemIndicator>
                      <Check className="h-4 w-4 text-[#C89B3C]" />
                    </SelectPrimitive.ItemIndicator>
                  </span>
                </SelectPrimitive.Item>
              ))
            )}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

function CustomDatePicker({ value, onSelect, placeholder, icon: Icon }: any) {
  const [open, setOpen] = React.useState(false);
  const [currentMonth, setCurrentMonth] = React.useState(() => value ? new Date(value) : new Date());

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  const handleSelect = (date: Date) => {
    onSelect(dfFormat(date, 'yyyy-MM-dd'));
    setOpen(false);
  };

  const renderDays = () => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const startDate = startOfWeek(start);
    const endDate = endOfWeek(end);
    
    const allDays = eachDayOfInterval({ start: startDate, end: endDate });
    return allDays.map((d, i) => {
      const isCurrentMonth = isSameMonth(d, currentMonth);
      const isSelected = value && isSameDay(d, new Date(value));
      const today = isToday(d);
      
      return (
        <div 
          key={i} 
          onClick={() => isCurrentMonth && handleSelect(d)}
          className={cn(
            "h-8 w-8 flex items-center justify-center rounded-full text-[12px] transition-colors",
            !isCurrentMonth ? "text-gray-300 cursor-default" : "text-[#14213D] hover:bg-[#FDFBF7] cursor-pointer",
            isSelected ? "bg-[#C89B3C] text-white hover:bg-[#B8860B]" : "",
            today && !isSelected && isCurrentMonth ? "font-bold text-[#C89B3C]" : ""
          )}
        >
          {dfFormat(d, 'd')}
        </div>
      );
    });
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button type="button" className="w-full h-11 rounded-xl bg-white border border-[#E5E1D8] text-[#14213D] px-3 text-[13px] focus:ring-1 focus:ring-[#C89B3C] focus:border-[#C89B3C] focus:outline-none flex items-center gap-2 shadow-sm whitespace-nowrap text-left">
          {Icon && <Icon className="h-4 w-4 text-[#C89B3C] shrink-0" />}
          <span className="truncate">{value ? dfFormat(new Date(value), 'MM-dd-yyyy') : placeholder}</span>
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content className="z-[100] w-[280px] p-4 bg-white rounded-2xl border border-[#E5E1D8] shadow-xl animate-in fade-in-80 zoom-in-95" align="start" sideOffset={4}>
          <div className="flex items-center justify-between mb-4">
            <button type="button" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-1 hover:bg-gray-50 rounded-full text-[#14213D]">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="text-[13px] font-bold text-[#14213D]">{dfFormat(currentMonth, 'MMMM yyyy')}</div>
            <button type="button" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-gray-50 rounded-full text-[#14213D]">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {days.map(d => <div key={d} className="text-[10px] font-bold uppercase text-[#647084]">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {renderDays()}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}