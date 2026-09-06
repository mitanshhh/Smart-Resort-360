'use client';

import * as React from 'react';
import { 
  Calendar, 
  Clock, 
  Users, 
  DoorOpen, 
  Sparkles, 
  Search, 
  CheckCircle2, 
  Filter, 
  Loader2, 
  ArrowUpDown,
  Tag,
  Phone,
  Mail
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function AdminFeatureBookingsView() {
  const [bookings, setBookings] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [search, setSearch] = React.useState<string>('');
  const [statusFilter, setStatusFilter] = React.useState<string>('ALL');
  const [selectedDate, setSelectedDate] = React.useState<string>('');

  const fetchBookings = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/features/bookings');
      const data = await res.json();
      if (res.ok && data.success && data.data?.bookings) {
        setBookings(data.data.bookings);
      }
    } catch (e) {
      console.error('Failed to fetch activity bookings:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const filteredBookings = bookings.filter((b) => {
    const matchSearch =
      b.featureName.toLowerCase().includes(search.toLowerCase()) ||
      b.guestName.toLowerCase().includes(search.toLowerCase()) ||
      (b.roomNumber || '').includes(search);
    const matchStatus =
      statusFilter === 'ALL' || b.status?.toUpperCase() === statusFilter;
    const matchDate = !selectedDate || b.date === selectedDate;
    return matchSearch && matchStatus && matchDate;
  });

  return (
    <div className="space-y-6 font-sans">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#647084]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest, room, activity..."
              className="pl-9 bg-white border-[#E5E1D8] text-[#14213D] text-xs h-10 rounded-full focus-visible:ring-[#C89B3C]"
            />
          </div>

          <div>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-white border-[#E5E1D8] text-[#14213D] text-xs h-10 rounded-full focus-visible:ring-[#C89B3C]"
            />
          </div>

          {selectedDate && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedDate('')}
              className="text-xs text-[#647084] hover:text-[#14213D] h-9 px-3 rounded-full"
            >
              Clear Date
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {['ALL', 'ACCEPTED', 'PENDING', 'COMPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                statusFilter === st
                  ? 'bg-[#C89B3C] text-white shadow-sm'
                  : 'bg-white border border-[#E5E1D8] text-[#647084] hover:text-[#14213D]'
              }`}
            >
              {st === 'ALL' ? 'All Bookings' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings Table / List */}
      {loading ? (
        <div className="p-16 text-center flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
          <p className="text-sm font-medium text-gray-500">Retrieving guest experience slots & bookings...</p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white border border-[#E5E1D8] space-y-3">
          <Calendar className="h-10 w-10 text-[#C89B3C] mx-auto opacity-80" />
          <h3 className="text-base font-bold text-[#14213D]">No experience bookings found</h3>
          <p className="text-xs text-[#647084] max-w-md mx-auto">
            {selectedDate || search
              ? 'No guest reservations match your search or date filter.'
              : 'Guests have not reserved any resort experiences or time slots yet.'}
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-[#E5E1D8] bg-white overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF9F5] border-b border-[#E5E1D8] text-[#647084] font-semibold text-[11px] uppercase tracking-wider">
                  <th className="p-4">Experience / Feature</th>
                  <th className="p-4">Reserved Date &amp; Time Slot</th>
                  <th className="p-4">Guest Party &amp; Room</th>
                  <th className="p-4 text-center">Party Size</th>
                  <th className="p-4 text-right">Pricing</th>
                  <th className="p-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EFE9]">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAF9F5]/70 transition-colors">
                    <td className="p-4 font-bold text-[#14213D]">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[#F8F5EE] text-[#C89B3C] flex items-center justify-center shrink-0">
                          <Sparkles className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm text-[#14213D]">{b.featureName}</p>
                          <span className="text-[10px] font-semibold text-[#647084] uppercase">
                            {b.category}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#14213D]">
                          <Calendar className="h-3.5 w-3.5 text-[#C89B3C]" />
                          <span>{b.date || 'Scheduled During Stay'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C89B3C]">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{b.timeSlot}</span>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-[#14213D]">
                          <Users className="h-3.5 w-3.5 text-[#647084]" />
                          <span>{b.guestName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#647084]">
                          <DoorOpen className="h-3.5 w-3.5 text-[#C89B3C]" />
                          <span>Suite #{b.roomNumber} ({b.roomType})</span>
                        </div>
                        {b.guestPhone && (
                          <p className="text-[10px] text-gray-500 font-mono">{b.guestPhone}</p>
                        )}
                      </div>
                    </td>

                    <td className="p-4 text-center">
                      <Badge variant="outline" className="bg-[#F8F5EE] border-[#E5E1D8] text-[#14213D] font-bold text-xs">
                        {b.guestCount} {b.guestCount === 1 ? 'Guest' : 'Guests'}
                      </Badge>
                    </td>

                    <td className="p-4 text-right">
                      {b.totalAmount > 0 ? (
                        <div>
                          <p className="font-bold text-sm text-[#14213D] font-mono">
                            ₹{b.totalAmount.toLocaleString('en-IN')}
                          </p>
                          <p className="text-[10px] text-[#647084]">Added to Folio</p>
                        </div>
                      ) : (
                        <span className="text-emerald-600 font-bold text-xs">Complimentary</span>
                      )}
                    </td>

                    <td className="p-4 text-center">
                      <Badge
                        className={`text-[10px] font-bold border-none ${
                          b.status === 'ACCEPTED' || b.status === 'COMPLETED'
                            ? 'bg-emerald-600 text-white'
                            : b.status === 'CANCELLED'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {b.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
