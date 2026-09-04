'use client';

import * as React from 'react';
import Link from 'next/link';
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
  RefreshCw,
  Receipt
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogContent } from '@/components/ui/dialog';
import { formatDate } from '@/lib/utils/utils';
import QRCode from 'qrcode';

export default function AdminBookingsPage(_props?: any) {
  const hideHeader = false;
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
            <h1 className="text-3xl font-bold text-white tracking-tight font-display">
              Bookings &amp; Stay Operations
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Manage reservations, front desk check-ins, masked QR passes, and atomic check-out session revocations.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchBookings}
              disabled={loading}
              className="rounded-xl border-slate-700 text-slate-200 gap-2 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>

            <Button
              variant="gradient"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20"
            >
              <Plus className="h-4 w-4" /> New Booking &amp; Check-In
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-300 font-bold flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-emerald-400" /> Active Reservations &amp; Stays
            </span>
            <span className="text-[11px] text-slate-500">• {bookings.length} Total Bookings</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchBookings}
              disabled={loading}
              className="rounded-xl border-slate-700 text-slate-200 gap-1.5 text-xs h-8 hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>

            <Button
              variant="gradient"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="rounded-xl text-xs gap-1.5 h-8 font-bold shadow-md shadow-emerald-500/20"
            >
              <Plus className="h-3.5 w-3.5" /> New Booking
            </Button>
          </div>
        </div>
      )}

      {/* Bookings Table */}
      <Card className="border-slate-800 bg-slate-900/90 shadow-lg overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="p-4">Guest</th>
                  <th className="p-4">Room</th>
                  <th className="p-4">Dates</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Total Amount</th>
                  <th className="p-4 text-right">In-Room Pass</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500 text-xs">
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
                        <tr key={b.id} className="hover:bg-slate-850/50 transition-colors">
                          <td className="p-4">
                            <span className="font-bold text-white text-sm">
                              {guestDisplayName}
                            </span>
                            <p className="text-[11px] text-emerald-400 font-mono">{guestPhone}</p>
                          </td>

                          <td className="p-4">
                            <span className="font-semibold text-white">Room {roomNum}</span>
                            <p className="text-[11px] text-slate-400 capitalize">{roomType.toLowerCase()}</p>
                          </td>

                          <td className="p-4">
                            <div className="text-slate-200">
                              {formatDate(b.checkIn)} &rarr; {formatDate(b.checkOut)}
                            </div>
                          </td>

                          <td className="p-4">
                            <Badge
                              variant={
                                b.status === 'CHECKED_IN'
                                  ? 'success'
                                  : b.status === 'CONFIRMED'
                                  ? 'info'
                                  : b.status === 'CHECKED_OUT'
                                  ? 'secondary'
                                  : 'destructive'
                              }
                              className="text-[10px] uppercase font-bold"
                            >
                              {b.status}
                            </Badge>
                          </td>

                          <td className="p-4 font-semibold text-white font-mono">
                            ₹{b.totalAmount ? Number(b.totalAmount).toLocaleString('en-IN') : '0'}
                          </td>

                          <td className="p-4 text-right">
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
                            <div className="flex items-center justify-end gap-2">
                              {b.status === 'CONFIRMED' && (
                                <Button
                                  size="sm"
                                  variant="gradient"
                                  onClick={() => handleCheckIn(b.id)}
                                  className="h-8 rounded-xl text-xs gap-1"
                                >
                                  <LogIn className="h-3 w-3" /> Check In
                                </Button>
                              )}

                              {b.status === 'CHECKED_IN' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCheckOut(stayId, roomId)}
                                  className="h-8 rounded-xl text-xs gap-1 border-rose-800/80 text-rose-300 hover:bg-rose-950/50 hover:text-rose-200"
                                >
                                  <LogOut className="h-3 w-3" /> Check Out
                                </Button>
                              )}

                              {b.status === 'CHECKED_OUT' && (
                                <Link href={stayId ? `/guest/bill?stayId=${stayId}` : `/guest/bill?roomCode=${b.room?.number || '101'}`} target="_blank">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 rounded-xl text-xs gap-1.5 border-amber-500/40 text-amber-300 hover:bg-amber-500/10 font-medium shadow-sm"
                                  >
                                    <Receipt className="h-3 w-3" /> View Folio
                                  </Button>
                                </Link>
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
        <DialogContent className="max-w-md bg-slate-900 border-slate-800 text-white rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">Create Booking &amp; Check-In</DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Assign guest to room, set calendar stay dates, and generate instant in-room access pass.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBooking} className="space-y-4 mt-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Select Registered Guest *</label>
              <select
                value={selectedGuestId}
                onChange={(e) => setSelectedGuestId(e.target.value)}
                className="w-full h-10 rounded-xl bg-slate-800 border border-slate-700 text-white px-3 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                required
              >
                {guests.length === 0 ? (
                  <option value="">No registered guests found</option>
                ) : (
                  guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.firstName} {g.lastName} ({g.phone})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Select Room *</label>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="w-full h-10 rounded-xl bg-slate-800 border border-slate-700 text-white px-3 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                required
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.number} ({r.type}) &bull; ₹{r.basePrice ? Number(r.basePrice).toLocaleString('en-IN') : '0'}/night &bull; Status: {r.status}
                  </option>
                ))}
              </select>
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

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-800">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400 hover:text-white rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="gradient"
                className="rounded-xl text-xs gap-1.5 font-semibold"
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
          <DialogContent className="max-w-md bg-slate-900 border-slate-800 text-white rounded-3xl p-6 shadow-2xl text-center space-y-4">
            <DialogHeader>
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-1">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <DialogTitle className="text-xl font-bold text-white">
                In-Room Key &amp; QR Pass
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
                src={bookingQrDataUrl || `/api/admin/rooms/${qrPassModal.roomId || `room_${qrPassModal.roomNumber}`}/qr`}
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
                href={bookingQrDataUrl || `/api/admin/rooms/${qrPassModal.roomId || `room_${qrPassModal.roomNumber}`}/qr?download=true`}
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
