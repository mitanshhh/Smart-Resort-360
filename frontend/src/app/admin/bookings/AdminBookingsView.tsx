'use client';

import * as React from 'react';
import { 
  CalendarDays, 
  LogIn, 
  LogOut, 
  Plus, 
  CheckCircle2, 
  Clock, 
  User, 
  DoorOpen,
  DollarSign,
  QrCode,
  Copy,
  Download,
  ExternalLink,
  Send,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogContent } from '@/components/ui/dialog';
import { formatDate, cn } from '@/lib/utils/utils';
import QRCode from 'qrcode';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { format as dfFormat, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isToday, startOfWeek, endOfWeek } from 'date-fns';
import { ChevronDown, ChevronLeft, ChevronRight, Check, Calendar as CalendarIcon, BedDouble } from 'lucide-react';


export function AdminBookingsView({ hideHeader = false }: { hideHeader?: boolean }) {
  // hideHeader is injected directly as a prop when used as a component inside another page
  const [bookings, setBookings] = React.useState<any[]>([]);
  const [guests, setGuests] = React.useState<any[]>([]);
  const [rooms, setRooms] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [notice, setNotice] = React.useState<string | null>(null);

  // New booking modal
  const [createOpen, setCreateOpen] = React.useState(false);
  const [selectedGuestId, setSelectedGuestId] = React.useState('');
  const [selectedRoomId, setSelectedRoomId] = React.useState('');
  
  const todayStr = new Date().toISOString().split('T')[0];
  const defaultCheckout = new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
  const [checkInDate, setCheckInDate] = React.useState(todayStr);
  const [checkOutDate, setCheckOutDate] = React.useState(defaultCheckout);
  const [checkOutTime, setCheckOutTime] = React.useState('11:00');

  // Check-In QR Pass Modal
  const [qrPassModal, setQrPassModal] = React.useState<{
    isOpen: boolean;
    guestName: string;
    phone: string;
    roomNumber: string;
    roomId: string;
    qrIdentifier: string;
    maskedUrl: string;
  } | null>(null);

  const [bookingQrDataUrl, setBookingQrDataUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (qrPassModal?.maskedUrl) {
      QRCode.toDataURL(qrPassModal.maskedUrl, {
        width: 320,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
        errorCorrectionLevel: 'M',
      })
        .then((url) => setBookingQrDataUrl(url))
        .catch((err) => {
          console.error('Client QR generation failed:', err);
          setBookingQrDataUrl(null);
        });
    } else {
      setBookingQrDataUrl(null);
    }
  }, [qrPassModal?.maskedUrl]);

  const [copied, setCopied] = React.useState(false);
  const [resendingOtp, setResendingOtp] = React.useState(false);
  const [otpSentMsg, setOtpSentMsg] = React.useState<string | null>(null);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/bookings');
      const data = await res.json();
      if (data.success && data.data?.bookings) {
        setBookings(data.data.bookings);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadDropdowns = () => {
    fetch('/api/admin/guests')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.guests) {
          setGuests(data.data.guests);
          if (data.data.guests.length > 0 && !selectedGuestId) {
            setSelectedGuestId(data.data.guests[0].id);
          }
        }
      })
      .catch(() => {});

    fetch('/api/admin/rooms')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.rooms) {
          setRooms(data.data.rooms);
          if (data.data.rooms.length > 0 && !selectedRoomId) {
            setSelectedRoomId(data.data.rooms[0].id);
          }
        }
      })
      .catch(() => {});
  };

  React.useEffect(() => {
    fetchBookings();
    loadDropdowns();
  }, []);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuestId || !selectedRoomId) return;

    try {
      const res = await fetch('/api/admin/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestId: selectedGuestId,
          roomId: selectedRoomId,
          checkIn: `${checkInDate}T15:00:00.000Z`,
          checkOut: `${checkOutDate}T${checkOutTime}:00.000Z`,
          autoCheckIn: true,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setCreateOpen(false);
        setNotice('Reservation & Check-In created successfully!');
        setTimeout(() => setNotice(null), 4000);
        fetchBookings();

        // Open QR pass
        const matchedRoom = rooms.find(r => r.id === selectedRoomId);
        const matchedGuest = guests.find(g => g.id === selectedGuestId);
        if (matchedRoom) {
          const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
          setQrPassModal({
            isOpen: true,
            guestName: `${matchedGuest?.firstName || 'Guest'} ${matchedGuest?.lastName || ''}`.trim(),
            phone: matchedGuest?.phone || '+91',
            roomNumber: matchedRoom.number,
            roomId: matchedRoom.id,
            qrIdentifier: matchedRoom.qrIdentifier,
            maskedUrl: `${origin}/r/${matchedRoom.qrIdentifier}`,
          });
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCheckIn = async (bookingId: string) => {
    try {
      const res = await fetch('/api/admin/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId }),
      });
      const data = await res.json();
      if (data.success) {
        setNotice(data.data?.message || 'Checked in successfully');
        setTimeout(() => setNotice(null), 4000);
        fetchBookings();

        if (data.data?.room && data.data?.guest) {
          const r = data.data.room;
          const g = data.data.guest;
          const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
          setQrPassModal({
            isOpen: true,
            guestName: `${g.firstName} ${g.lastName || ''}`.trim(),
            phone: g.phone,
            roomNumber: r.number,
            roomId: r.id,
            qrIdentifier: r.qrIdentifier,
            maskedUrl: `${origin}/r/${r.qrIdentifier}`,
          });
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCheckOut = async (stayId?: string, roomId?: string) => {
    try {
      const res = await fetch('/api/admin/check-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stayId, roomId }),
      });
      const data = await res.json();
      if (data.success) {
        setNotice(data.data?.message || 'Checked out successfully. Room assigned to Housekeeping.');
        setTimeout(() => setNotice(null), 4000);
        fetchBookings();
      }
    } catch (e) {
      console.error(e);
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

  return (
    <div className="space-y-8">
      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-950 border border-emerald-800 text-emerald-300 text-sm font-semibold flex items-center gap-2 shadow-lg animate-in slide-in-from-top duration-300">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Top Header or Embedded Action Bar */}
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#14213D] tracking-tight font-display">
              Bookings &amp; Stay Operations
            </h1>
            <p className="text-[13px] text-[#647084] mt-1 max-w-2xl">
              Manage reservations, front desk check-ins, masked QR passes, and atomic check-out session revocations.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchBookings}
              disabled={loading}
              className="rounded-full border-[#E5E1D8] text-[#14213D] gap-2 text-xs font-bold hover:bg-gray-50 shadow-sm"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>

            <Button
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="rounded-full bg-[#B8860B] hover:bg-[#996515] text-white text-xs gap-1.5 font-bold shadow-sm"
            >
              <Plus className="h-4 w-4" /> New Booking &amp; Check-In
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-[#14213D] font-bold flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#C89B3C]" /> Active Reservations &amp; Stays
            </span>
            <span className="text-[11px] text-[#647084] font-medium">â€¢ {bookings.length} Total Bookings</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchBookings}
              disabled={loading}
              className="rounded-full border-[#E5E1D8] text-[#14213D] bg-white gap-1.5 text-xs h-8 font-bold hover:bg-gray-50 shadow-sm"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>

            <Button
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="rounded-full bg-[#B8860B] hover:bg-[#996515] text-white text-xs gap-1.5 h-8 font-bold shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" /> New Booking
            </Button>
          </div>
        </div>
      )}

      {/* Bookings Table */}
      <Card className="border-[#E5E1D8] bg-white shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] text-[#14213D]">
              <thead className="bg-transparent text-[#8A919D] uppercase tracking-wider font-semibold border-b border-[#E5E1D8] text-[10px]">
                <tr>
                  <th className="px-6 py-4">Guest</th>
                  <th className="px-6 py-4">Room</th>
                  <th className="px-6 py-4">Dates</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Total Amount</th>
                  <th className="px-6 py-4 text-center">In-Room Pass</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[#647084] text-sm">
                      No active bookings found. Click &quot;New Booking &amp; Check-In&quot; to reserve a room.
                    </td>
                  </tr>
                ) : (
                    bookings.map((b) => {
                      const guestDisplayName = b.guestName || (b.guest?.firstName ? `${b.guest.firstName} ${b.guest.lastName || ''}`.trim() : 'Guest');
                      const guestPhone = b.guestPhone || b.guest?.phone || '+91-98765-0000';
                      const roomNum = b.roomNumber && b.roomNumber !== 'N/A' ? b.roomNumber : (b.room?.number || '101');
                      const roomType = b.roomType || b.room?.type || 'DELUXE';
                      const qrIdentifier = b.room?.qrIdentifier || `qr_sec_r${roomNum}`;
                      const stayId = b.stayId || b.stays?.[0]?.id;
                      const roomId = b.roomId || b.room?.id;

                      return (
                        <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <span className="font-bold text-[#14213D] text-[13px]">
                              {guestDisplayName}
                            </span>
                            <p className="text-[12px] text-[#159A62] font-medium">{guestPhone}</p>
                          </td>

                          <td className="px-6 py-4">
                            <span className="font-semibold text-[#14213D] text-[13px]">Room {roomNum}</span>
                            <p className="text-[11px] text-[#647084] capitalize">{roomType.toLowerCase()}</p>
                          </td>

                          <td className="px-6 py-4">
                            <div className="text-[#14213D] font-medium text-[13px]">
                              {formatDate(b.checkIn || b.checkInAt)} &rarr; {formatDate(b.checkOut || b.checkOutAt)}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <Badge
                              className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                                b.status === 'CHECKED_IN'
                                  ? 'bg-[#E8F7EF] text-[#16824B] hover:bg-[#E8F7EF]'
                                  : b.status === 'CONFIRMED'
                                  ? 'bg-[#EAF4FB] text-[#2875A8] hover:bg-[#EAF4FB]'
                                  : b.status === 'CHECKED_OUT'
                                  ? 'bg-gray-100 text-gray-500 hover:bg-gray-100'
                                  : 'bg-rose-50 text-rose-600 hover:bg-rose-50'
                              }`}
                            >
                              {b.status}
                            </Badge>
                          </td>

                          <td className="px-6 py-4 font-semibold text-[#14213D] font-mono text-[13px]">
                            â‚¹{b.totalAmount ? Number(b.totalAmount).toLocaleString('en-IN') : '0'}
                          </td>

                          <td className="px-6 py-4 text-center">
                            {b.status === 'CHECKED_IN' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
                                  setQrPassModal({
                                    isOpen: true,
                                    guestName: guestDisplayName,
                                    phone: guestPhone,
                                    roomNumber: roomNum,
                                    roomId: roomId,
                                    qrIdentifier,
                                    maskedUrl: `${origin}/r/${qrIdentifier}`,
                                  });
                                }}
                                className="h-8 px-4 text-[12px] font-bold gap-2 rounded-full border-[#E5E1D8] text-[#14213D] hover:bg-gray-50 bg-white"
                              >
                                <QrCode className="h-4 w-4" />
                                View QR Pass
                              </Button>
                            ) : (
                              <span className="text-[#8A919D] text-[11px] font-medium">â€”</span>
                            )}
                          </td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {b.status === 'CONFIRMED' && (
                                <Button
                                  size="sm"
                                  onClick={() => handleCheckIn(b.id)}
                                  className="h-8 rounded-full text-xs font-bold gap-1 bg-[#159A62] text-white hover:bg-[#117a4d]"
                                >
                                  <LogIn className="h-3.5 w-3.5" /> Check In
                                </Button>
                              )}

                              {b.status === 'CHECKED_IN' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCheckOut(stayId, roomId)}
                                  className="h-8 rounded-full text-xs gap-1.5 font-bold border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 bg-white"
                                >
                                  <LogOut className="h-3 w-3" /> Check Out
                                </Button>
                              )}

                              {b.status === 'CHECKED_OUT' && (
                                <span className="text-[11px] text-[#647084] font-medium">Checked Out</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* New Booking & Check-in Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md bg-white border-[#E5E1D8] rounded-3xl p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-[#14213D] font-display">Create Booking &amp; Check-In</DialogTitle>
            <DialogDescription className="text-[#647084] text-[13px]">
              Assign guest to room, set calendar stay dates, and generate instant in-room access pass.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBooking} className="space-y-5 mt-5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Select Registered Guest *</label>
              <CustomSelect
                value={selectedGuestId}
                onValueChange={setSelectedGuestId}
                options={guests.map((g) => ({
                  value: g.id,
                  label: `${g.firstName} ${g.lastName} (${g.phone})`,
                  icon: User
                }))}
                placeholder="Select a registered guest"
                icon={User}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Select Room *</label>
              <CustomSelect
                value={selectedRoomId}
                onValueChange={setSelectedRoomId}
                options={rooms.map((r) => ({
                  value: r.id,
                  label: `Room ${r.number} (${r.type}) â€¢ â‚¹${r.basePrice ? Number(r.basePrice).toLocaleString('en-IN') : '0'}/night â€¢ Status: ${r.status}`,
                  icon: BedDouble
                }))}
                placeholder="Select an available room"
                icon={BedDouble}
                required
              />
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

            <div className="pt-5 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateOpen(false)}
                className="text-[#647084] hover:text-[#14213D] hover:bg-gray-50 rounded-full text-[13px] font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-full bg-[#C89B3C] hover:bg-[#B8860B] text-white text-[13px] gap-1.5 font-bold shadow-sm px-6 h-10"
              >
                Confirm &amp; Check In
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
                In-Room Key &amp; QR Pass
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
                src={bookingQrDataUrl || `/api/admin/rooms/${qrPassModal.roomId || `room_${qrPassModal.roomNumber}`}/qr`}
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
                href={bookingQrDataUrl || `/api/admin/rooms/${qrPassModal.roomId || `room_${qrPassModal.roomNumber}`}/qr?download=true`}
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