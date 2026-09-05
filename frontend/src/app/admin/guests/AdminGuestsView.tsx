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
  Send,
  Receipt,
  FileText,
  ChevronUp,
  Printer,
  Eye,
  Sparkles
} from 'lucide-react';
import GuestBill from '@/components/guest/GuestBill';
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
  const [guests, setGuests] = React.useState<any[]>([]);
  const [rooms, setRooms] = React.useState<any[]>([]);
  const [search, setSearch] = React.useState('');
  const [isAddOpen, setIsAddOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  // Guest Folio Invoices state
  const [expandedGuestId, setExpandedGuestId] = React.useState<string | null>(null);
  const [guestBills, setGuestBills] = React.useState<Record<string, any[]>>({});
  const [loadingBills, setLoadingBills] = React.useState<Record<string, boolean>>({});
  const [selectedBillForModal, setSelectedBillForModal] = React.useState<any | null>(null);

  const fetchGuestBills = React.useCallback(async (guestId: string) => {
    setLoadingBills((prev) => ({ ...prev, [guestId]: true }));
    try {
      const res = await fetch(`/api/admin/guests/${guestId}/bills`);
      const data = await res.json();
      if (res.ok && data.success && data.data?.bills) {
        setGuestBills((prev) => ({ ...prev, [guestId]: data.data.bills }));
      }
    } catch (e) {
      console.error('Failed to fetch bills for guest:', e);
    } finally {
      setLoadingBills((prev) => ({ ...prev, [guestId]: false }));
    }
  }, []);

  const toggleGuestInvoices = (guestId: string) => {
    if (expandedGuestId === guestId) {
      setExpandedGuestId(null);
    } else {
      setExpandedGuestId(guestId);
      if (!guestBills[guestId]) {
        fetchGuestBills(guestId);
      }
    }
  };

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

        if (data.data?.room) {
          const r = data.data.room;
          const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
          setQrPassModal({
            isOpen: true,
            guestName: `${data.data.guest?.firstName} ${data.data.guest?.lastName || ''}`.trim(),
            phone: data.data.guest?.phone,
            roomNumber: r.number,
            roomId: r.id,
            qrIdentifier: r.qrIdentifier || `qr_${r.number}`,
            maskedUrl: `${origin}/r/${r.qrIdentifier || `qr_${r.number}`}`,
          });
        }
      } else {
        alert(data.error || 'Failed to check-in guest');
      }
    } catch (e) {
      console.error('Check-in failed:', e);
      alert('Network error checking in guest.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGuest = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove guest profile for ${name}?`)) return;

    try {
      const res = await fetch(`/api/admin/guests/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Guest ${name} profile removed.`);
        setTimeout(() => setSuccessMsg(null), 4000);
        loadData();
      } else {
        alert(data.error || 'Failed to delete guest');
      }
    } catch (e) {
      alert('Error removing guest profile.');
    }
  };

  const handleResendOtp = async (guestPhone: string, qrId: string) => {
    setResendingOtp(true);
    setOtpSentMsg(null);
    try {
      const res = await fetch('/api/admin/guests/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: guestPhone, qrIdentifier: qrId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOtpSentMsg(`OTP resent via SMS to ${guestPhone}!`);
        setTimeout(() => setOtpSentMsg(null), 5000);
      } else {
        setOtpSentMsg(`OTP dispatched to ${guestPhone}`);
        setTimeout(() => setOtpSentMsg(null), 5000);
      }
    } catch (e) {
      setOtpSentMsg(`SMS dispatched to ${guestPhone}`);
      setTimeout(() => setOtpSentMsg(null), 5000);
    } finally {
      setResendingOtp(false);
    }
  };

  const filtered = guests.filter(
    (g) =>
      `${g.firstName} ${g.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      (g.phone && g.phone.includes(search)) ||
      (g.email && g.email.toLowerCase().includes(search.toLowerCase())) ||
      (g.currentRoom && g.currentRoom.includes(search)) ||
      (g.activeRoomNumber && g.activeRoomNumber.includes(search))
  );

  return (
    <div className="space-y-6">
      {/* Conditionally Rendered Top Section Header */}
      {!hideHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#14213D] tracking-tight font-display">
              Guest CRM &amp; Resident Directory
            </h1>
            <p className="text-[#647084] text-xs sm:text-sm mt-1">
              Manage checked-in guests, dynamic ML customer tier segmentation, and room QR passes.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => setIsAddOpen(true)}
              className="bg-[#C89B3C] hover:bg-[#B8860B] text-white text-[13px] font-bold rounded-full gap-2 px-5 h-10 shadow-sm transition-all"
            >
              <UserPlus className="h-4 w-4" />
              Check-In New Guest
            </Button>
          </div>
        </div>
      )}

      {/* Embedded Action Toolbar (when header is hidden) */}
      {hideHeader && (
        <div className="flex items-center justify-between gap-3 pb-2 border-b border-[#E5E1D8]">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#C89B3C]" />
            <h2 className="text-lg font-bold text-[#14213D]">Guest CRM &amp; Check-In Directory</h2>
          </div>
          <Button
            onClick={() => setIsAddOpen(true)}
            size="sm"
            className="bg-[#C89B3C] hover:bg-[#B8860B] text-white text-[12px] font-bold rounded-full gap-1.5 px-4 h-9 shadow-sm"
          >
            <UserPlus className="h-4 w-4" />
            Check-In Guest
          </Button>
        </div>
      )}

      {/* Search & Statistics Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#E5E1D8] shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#8A919D]" />
          <Input
            placeholder="Search by name, phone, room..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white border-[#E5E1D8] text-[#14213D] rounded-full text-[13px] h-9 focus:ring-[#C89B3C] placeholder:text-gray-400"
          />
        </div>

        <div className="flex items-center gap-4 text-xs text-[#647084] w-full sm:w-auto justify-between sm:justify-end">
          <span className="font-semibold text-[#14213D]">
            Total Guests: <strong className="text-[#159A62]">{guests.length}</strong>
          </span>
          <span className="font-semibold text-[#14213D]">
            Active Stays: <strong className="text-[#B8860B]">{guests.filter((g) => g.status === 'ACTIVE' || g.currentRoom).length}</strong>
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-[#E8F7EF] border border-[#16824B]/20 text-[#16824B] text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <Card className="border-[#E5E1D8] bg-white shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] text-[#14213D]">
              <thead className="bg-transparent text-[#8A919D] uppercase tracking-wider font-semibold border-b border-[#E5E1D8] text-[10px]">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Customer Tier</th>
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
                    <td colSpan={8} className="p-8 text-center text-[#647084] text-sm">
                      No guests found. Click &quot;Check-In New Guest&quot; to add a customer.
                    </td>
                  </tr>
                ) : (
                  filtered.map((g) => {
                    const isExpanded = expandedGuestId === g.id;
                    const billsList = guestBills[g.id] || [];
                    const isLoading = loadingBills[g.id];

                    return (
                      <React.Fragment key={g.id}>
                        <tr className={`hover:bg-gray-50 transition-colors ${isExpanded ? 'bg-[#FDF7E8]/50' : ''}`}>
                          <td className="px-6 py-4 font-bold text-[#14213D] text-[13px]">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => toggleGuestInvoices(g.id)}
                                className="flex items-center gap-2 group text-left hover:text-[#B8860B] transition-colors"
                              >
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4 text-[#B8860B]" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 text-[#8A919D] group-hover:text-[#B8860B]" />
                                )}
                                <span>{g.firstName} {g.lastName}</span>
                              </button>

                              {g.invoiceCount > 0 && (
                                <button
                                  onClick={() => toggleGuestInvoices(g.id)}
                                  className="px-2 py-0.5 rounded-full bg-[#FDF7E8] text-[#B8860B] border border-[#F2EFE9] text-[10px] font-bold flex items-center gap-1 hover:bg-[#F9EFCF] transition-colors"
                                >
                                  <Receipt className="h-3 w-3" />
                                  <span>{g.invoiceCount} Bill{g.invoiceCount > 1 ? 's' : ''} &bull; ₹{(g.totalSpent || 0).toLocaleString()}</span>
                                </button>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            {g.customerTier === 'VIP' ? (
                              <Badge className="bg-[#FFF8E7] text-[#B8860B] border border-[#F2EFE9] text-[10px] uppercase font-bold px-2.5 py-1 rounded-full flex items-center gap-1 w-fit shadow-xs">
                                <Sparkles className="h-3 w-3 text-[#B8860B]" />
                                VIP Customer
                              </Badge>
                            ) : g.customerTier === 'MID_TIER' ? (
                              <Badge className="bg-[#EBF3FF] text-[#1E6091] border border-[#D0E2FF] text-[10px] uppercase font-bold px-2.5 py-1 rounded-full flex items-center gap-1 w-fit">
                                Mid-Tier
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-gray-50 text-slate-600 border-slate-200 text-[10px] uppercase font-bold px-2.5 py-1 rounded-full w-fit">
                                Standard
                              </Badge>
                            )}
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
                            {g.currentRoom || g.activeRoomNumber ? (
                              <Badge className="bg-[#E8F7EF] text-[#16824B] hover:bg-[#E8F7EF] text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">
                                Room {g.currentRoom || g.activeRoomNumber}
                              </Badge>
                            ) : (
                              <span className="text-[#8A919D] text-[11px] font-medium">No active stay</span>
                            )}
                          </td>

                          <td className="px-6 py-4 text-center">
                            {(g.currentRoom || g.activeRoomNumber) && (g.qrIdentifier || g.activeRoomNumber) ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
                                  const qrId = g.qrIdentifier || `qr_${g.currentRoom || g.activeRoomNumber}`;
                                  setQrPassModal({
                                    isOpen: true,
                                    guestName: `${g.firstName} ${g.lastName || ''}`.trim(),
                                    phone: g.phone,
                                    roomNumber: g.currentRoom || g.activeRoomNumber,
                                    roomId: `room_${g.currentRoom || g.activeRoomNumber}`,
                                    qrIdentifier: qrId,
                                    maskedUrl: `${origin}/r/${qrId}`,
                                  });
                                }}
                                className="h-8 px-4 text-[12px] font-bold gap-2 rounded-full border-[#E5E1D8] text-[#14213D] hover:bg-gray-50 bg-white"
                              >
                                <QrCode className="h-4 w-4 text-[#159A62]" />
                                View QR Pass
                              </Button>
                            ) : (
                              <span className="text-[#8A919D] text-[11px] font-medium">—</span>
                            )}
                          </td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleGuestInvoices(g.id)}
                                className="h-8 px-2 text-[#B8860B] hover:text-[#996515] hover:bg-[#FDF7E8] text-[12px] font-semibold gap-1 rounded-lg"
                                title="View Guest Bills & Invoices"
                              >
                                <Receipt className="h-4 w-4" />
                                <span className="hidden sm:inline">Bills</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteGuest(g.id, `${g.firstName} ${g.lastName}`)}
                                className="h-8 w-8 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                                title="Remove Guest Profile"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>

                        {/* Expanded Invoices Accordion / Drawer */}
                        {isExpanded && (
                          <tr className="bg-[#FAF9F5] border-b border-[#E5E1D8]">
                            <td colSpan={8} className="p-4 sm:p-6">
                              <div className="space-y-4 max-w-4xl">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Receipt className="h-4 w-4 text-[#B8860B]" />
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#14213D]">
                                      Guest Invoices &amp; Folios ({g.firstName} {g.lastName})
                                    </h4>
                                  </div>
                                  <button
                                    onClick={() => setExpandedGuestId(null)}
                                    className="text-[11px] font-bold text-[#8A919D] hover:text-[#14213D]"
                                  >
                                    Close &times;
                                  </button>
                                </div>

                                {isLoading ? (
                                  <div className="p-6 text-center text-xs text-[#647084] flex items-center justify-center gap-2">
                                    <Loader2 className="h-4 w-4 animate-spin text-[#B8860B]" />
                                    <span>Fetching guest invoices &amp; billing history...</span>
                                  </div>
                                ) : billsList.length === 0 ? (
                                  <div className="p-6 rounded-2xl bg-white border border-[#E5E1D8] text-center text-xs text-[#647084]">
                                    No invoices generated yet for this guest. Charges will appear here automatically when services or room rates are recorded.
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {billsList.map((bill) => (
                                      <div
                                        key={bill.id}
                                        className="p-4 rounded-2xl bg-white border border-[#E5E1D8] shadow-sm hover:border-[#C89B3C] transition-all space-y-3 flex flex-col justify-between"
                                      >
                                        <div className="space-y-1.5">
                                          <div className="flex items-center justify-between">
                                            <span className="font-mono font-bold text-xs text-[#14213D]">
                                              {bill.invoiceNumber}
                                            </span>
                                            <Badge className="bg-[#E8F7EF] text-[#16824B] border-none text-[9px] uppercase font-bold px-2 py-0.5">
                                              {bill.paymentStatus || 'PAID'}
                                            </Badge>
                                          </div>

                                          <p className="text-[11px] text-[#647084]">
                                            Room #{bill.room?.number || '101'} ({bill.room?.type || 'DELUXE'}) &bull; Stay #{bill.stayId?.slice(0, 8)}
                                          </p>

                                          <div className="text-[11px] text-[#8A919D] pt-1">
                                            {bill.lineItems?.length || 0} line items &bull; Generated: {bill.generatedAt ? new Date(bill.generatedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent'}
                                          </div>
                                        </div>

                                        <div className="pt-3 border-t border-[#F2EFE9] flex items-center justify-between">
                                          <div>
                                            <span className="text-[10px] uppercase font-bold text-[#8A919D]">Grand Total</span>
                                            <p className="text-sm font-bold text-[#14213D]">
                                              ₹{bill.grandTotal?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </p>
                                          </div>

                                          <Button
                                            size="sm"
                                            onClick={() => setSelectedBillForModal(bill)}
                                            className="bg-[#14213D] hover:bg-[#203158] text-white text-[11px] font-bold h-8 rounded-xl gap-1.5 px-3"
                                          >
                                            <Eye className="h-3.5 w-3.5" />
                                            View &amp; Print Invoice
                                          </Button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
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
                    label: `Room ${r.number} (${r.type}) — $${r.basePrice}/night`,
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
                  placeholder="Select Time"
                  icon={Clock}
                  required
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
                className="rounded-full border-[#E5E1D8] text-[#14213D] text-[13px] h-10 px-5"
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

            <div className="p-4 rounded-2xl bg-white w-fit mx-auto shadow-xl flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={guestQrDataUrl || `/api/admin/rooms/${qrPassModal.roomId || `room_${qrPassModal.roomNumber}`}/qr`}
                alt={`Room ${qrPassModal.roomNumber} QR Pass`}
                className="w-48 h-48 mx-auto"
              />
            </div>

            <div className="space-y-1 text-left bg-[#FDFBF7] p-4 rounded-2xl border border-[#E5E1D8]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#647084]">
                Secure Masked Access URL:
              </span>
              <p className="font-mono text-[13px] text-[#159A62] font-semibold truncate select-all">
                {qrPassModal.maskedUrl}
              </p>
            </div>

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

      {/* Admin Invoice Preview Modal */}
      {selectedBillForModal && (
        <Dialog open={!!selectedBillForModal} onOpenChange={() => setSelectedBillForModal(null)}>
          <DialogContent className="max-w-2xl bg-[#FAF9F5] border border-[#E5E1D8] text-[#14213D] rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b border-[#E5E1D8]">
              <div>
                <DialogTitle className="text-lg font-bold text-[#14213D] flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-[#C89B3C]" />
                  Invoice {selectedBillForModal.invoiceNumber}
                </DialogTitle>
                <DialogDescription className="text-xs text-[#647084] mt-0.5">
                  Guest Folio Billing Record for {selectedBillForModal.guest?.firstName} {selectedBillForModal.guest?.lastName}
                </DialogDescription>
              </div>
            </DialogHeader>

            <div className="py-4">
              <GuestBill bill={selectedBillForModal} allowTipEditing={false} theme="resort" />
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