'use client';

import * as React from 'react';
import { 
  DoorOpen, 
  QrCode, 
  Plus, 
  Download, 
  RefreshCw, 
  Eye, 
  Trash2, 
  Check, 
  X,
  ExternalLink,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter, DialogClose } from '@/components/ui/dialog';
import QRCode from 'qrcode';


export function AdminRoomsView({ hideHeader = false }: { hideHeader?: boolean }) {
  // hideHeader is injected directly as a prop when used as a component inside another page
  const [rooms, setRooms] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);
  
  // Modals state
  const [qrModalOpen, setQrModalOpen] = React.useState(false);
  const [selectedRoom, setSelectedRoom] = React.useState<any | null>(null);
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [regenerating, setRegenerating] = React.useState(false);

  React.useEffect(() => {
    if (selectedRoom?.qrIdentifier) {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      const targetUrl = `${origin}/r/${selectedRoom.qrIdentifier}`;
      QRCode.toDataURL(targetUrl, {
        width: 320,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
        errorCorrectionLevel: 'M',
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => {
          console.error('Client QR generation failed:', err);
          setQrDataUrl(null);
        });
    } else {
      setQrDataUrl(null);
    }
  }, [selectedRoom?.id, selectedRoom?.qrIdentifier]);

  // Create form state
  const [newNumber, setNewNumber] = React.useState('');
  const [newFloor, setNewFloor] = React.useState(1);
  const [newType, setNewType] = React.useState('DELUXE');
  const [newCapacity, setNewCapacity] = React.useState(2);
  const [newPrice, setNewPrice] = React.useState(399);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/rooms');
      const data = await res.json();
      if (data.success && data.data?.rooms) {
        setRooms(data.data.rooms);
        if (selectedRoom) {
          const updated = data.data.rooms.find((r: any) => r.id === selectedRoom.id);
          if (updated) setSelectedRoom(updated);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchRooms();
  }, []);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          number: newNumber,
          floor: Number(newFloor),
          type: newType,
          capacity: Number(newCapacity),
          basePrice: Number(newPrice),
          amenities: ['wifi', 'tv', 'ac', 'minibar', 'safe', 'balcony'],
        }),
      });

      const data = await res.json();
      if (data.success) {
        setCreateModalOpen(false);
        setNewNumber('');
        setSuccessMsg(`Room ${newNumber} created with cryptographic QR identifier!`);
        setTimeout(() => setSuccessMsg(null), 4000);
        fetchRooms();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRegenerateQr = async (roomId: string) => {
    setRegenerating(true);
    try {
      const res = await fetch(`/api/admin/rooms/${roomId}/regenerate-qr`, { method: 'POST' });
      const data = await res.json();
      if (data.success && data.data?.room) {
        setSelectedRoom(data.data.room);
        setSuccessMsg(`Secure QR key for Room ${data.data.room.number} rotated!`);
        setTimeout(() => setSuccessMsg(null), 4000);
        fetchRooms();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRegenerating(false);
    }
  };

  const filteredRooms = rooms.filter(
    (r) => statusFilter === 'ALL' || r.status === statusFilter
  );

  return (
    <div className="space-y-8">
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-950 border border-emerald-800 text-emerald-300 text-sm font-semibold flex items-center gap-2 shadow-lg animate-in slide-in-from-top duration-300">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Top Header or Embedded Action Bar */}
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#14213D] tracking-tight font-display">
              Room Inventory &amp; Secure QR Management
            </h1>
            <p className="text-[13px] text-[#647084] mt-1 max-w-2xl">
              Configure room types, check occupancy, and generate cryptographically masked QR access placards.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => setCreateModalOpen(true)}
              className="rounded-full bg-[#B8860B] hover:bg-[#996515] text-white text-[13px] gap-1.5 px-6 font-bold shadow-sm"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} /> Add Room
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-[#14213D] font-bold flex items-center gap-2">
              <DoorOpen className="h-4 w-4 text-[#C89B3C]" /> Room Occupancy &amp; QR Placards
            </span>
            <span className="text-[11px] text-[#647084] font-medium">â€¢ {rooms.length} Active Units</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              onClick={() => setCreateModalOpen(true)}
              className="rounded-full bg-[#B8860B] hover:bg-[#996515] text-white text-xs gap-1.5 h-8 font-bold shadow-sm px-5"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} /> Add Room
            </Button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-white border border-[#E5E1D8] shadow-sm w-fit">
        {['ALL', 'AVAILABLE', 'OCCUPIED', 'CLEANING'].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-4 py-1.5 rounded-full text-[11px] uppercase tracking-wider font-bold transition-all ${
              statusFilter === status
                ? 'bg-[#B8860B] text-white shadow-sm'
                : 'text-[#647084] hover:text-[#14213D] hover:bg-gray-50'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredRooms.map((room) => (
          <Card key={room.id} className="border-[#E5E1D8] bg-white shadow-sm rounded-2xl flex flex-col justify-between">
            <CardContent className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-2xl font-bold text-[#14213D] font-display">
                    Room {room.number}
                  </h3>
                  <p className="text-[12px] text-[#647084] mt-1 font-medium tracking-wide uppercase">
                    Floor {room.floor} &bull; {room.type}
                  </p>
                </div>
                <Badge
                  className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full ${
                    room.status === 'AVAILABLE'
                      ? 'bg-[#E8F7EF] text-[#16824B] hover:bg-[#E8F7EF]'
                      : room.status === 'OCCUPIED'
                      ? 'bg-[#EAF4FB] text-[#2875A8] hover:bg-[#EAF4FB]'
                      : 'bg-amber-50 text-amber-600 hover:bg-amber-50'
                  }`}
                >
                  {room.status}
                </Badge>
              </div>

              <div className="space-y-2 text-[13px] text-[#647084]">
                <p>Capacity: <span className="text-[#14213D] font-bold">{room.capacity} guests</span></p>
                <p>Base Rate: <span className="text-[#159A62] font-bold">${room.basePrice} / night</span></p>
                <p className="font-mono text-[11px] truncate" title={room.qrIdentifier}>
                  Key: <span className="text-[#8A919D]">{room.qrIdentifier}</span>
                </p>
              </div>

              <div className="pt-4 border-t border-[#E5E1D8]">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedRoom(room);
                    setQrModalOpen(true);
                  }}
                  className="w-full text-[13px] font-bold rounded-full h-10 gap-2 border-[#E5E1D8] text-[#14213D] hover:bg-gray-50 bg-white"
                >
                  <QrCode className="h-4 w-4 text-[#159A62]" />
                  View &amp; Print QR
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* QR Code Preview & Download Modal */}
      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        {selectedRoom && (
          <div className="bg-white rounded-3xl -m-6 p-8 space-y-6 text-center">
            <DialogClose onClose={() => setQrModalOpen(false)} />
            <div>
              <div className="w-12 h-12 rounded-full bg-[#E8F7EF] text-[#16824B] flex items-center justify-center mx-auto mb-3">
                <QrCode className="h-6 w-6" strokeWidth={2.5} />
              </div>
              <h2 className="text-2xl font-bold text-[#14213D] font-display">
                Room {selectedRoom.number} Secure QR Key
              </h2>
              <p className="text-[13px] text-[#647084] mt-2">
                Scan with Google Lens or smartphone camera to activate guest session.
              </p>
            </div>

            {/* QR Code Display Container */}
            <div className="p-4 rounded-3xl bg-white w-fit mx-auto shadow-lg border border-[#E5E1D8] flex items-center justify-center">
              <img
                src={qrDataUrl || `/api/admin/rooms/${selectedRoom.id}/qr?format=png&t=${selectedRoom.qrIdentifier}`}
                alt={`Room ${selectedRoom.number} QR Code`}
                className="w-52 h-52 object-contain"
              />
            </div>

            {/* Masked Key Display */}
            <div className="space-y-1.5 text-left bg-[#FDFBF7] p-4 rounded-2xl border border-[#E5E1D8]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#647084]">
                Cryptographic Key Identifier:
              </span>
              <p className="font-mono text-[13px] text-[#159A62] font-semibold truncate select-all">
                {selectedRoom.qrIdentifier}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <a
                href={qrDataUrl || `/api/admin/rooms/${selectedRoom.id}/qr?download=true`}
                download={`room_${selectedRoom.number}_qr.png`}
                className="inline-flex items-center justify-center gap-2 h-11 text-[13px] font-bold rounded-full bg-[#14213D] hover:bg-[#0A1128] text-white transition-colors"
              >
                <Download className="h-4 w-4" />
                Download PNG
              </a>
              <Button
                variant="outline"
                disabled={regenerating}
                onClick={() => handleRegenerateQr(selectedRoom.id)}
                className="h-11 rounded-full border-[#E5E1D8] text-[#14213D] text-[13px] font-bold gap-2 hover:bg-gray-50 bg-white"
              >
                <RefreshCw className={`h-4 w-4 text-[#C89B3C] ${regenerating ? 'animate-spin' : ''}`} />
                Rotate QR Key
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Create Room Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <div className="bg-white rounded-3xl -m-6 p-6">
          <form onSubmit={handleCreateRoom} className="space-y-5">
          <DialogClose onClose={() => setCreateModalOpen(false)} />
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-[#14213D] font-display">Add New Resort Room</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Room Number</label>
              <Input
                value={newNumber}
                onChange={(e) => setNewNumber(e.target.value)}
                placeholder="e.g. 501"
                required
                className="h-11 bg-white border-[#E5E1D8] text-[#14213D] rounded-xl focus:ring-[#C89B3C] placeholder:text-gray-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Floor</label>
                <Input
                  type="number"
                  min={1}
                  value={newFloor}
                  onChange={(e) => setNewFloor(Number(e.target.value))}
                  required
                  className="h-11 bg-white border-[#E5E1D8] text-[#14213D] rounded-xl focus:ring-[#C89B3C]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Room Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="w-full h-11 rounded-xl bg-white border border-[#E5E1D8] text-[#14213D] px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-[#C89B3C] focus:border-[#C89B3C]"
                >
                  <option value="STANDARD">STANDARD</option>
                  <option value="DELUXE">DELUXE</option>
                  <option value="SUITE">SUITE</option>
                  <option value="PRESIDENTIAL">PRESIDENTIAL</option>
                  <option value="VILLA">VILLA</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Capacity</label>
                <Input
                  type="number"
                  min={1}
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(Number(e.target.value))}
                  required
                  className="h-11 bg-white border-[#E5E1D8] text-[#14213D] rounded-xl focus:ring-[#C89B3C]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#14213D] uppercase tracking-wider">Base Price ($/night)</label>
                <Input
                  type="number"
                  min={0}
                  value={newPrice}
                  onChange={(e) => setNewPrice(Number(e.target.value))}
                  required
                  className="h-11 bg-white border-[#E5E1D8] text-[#14213D] rounded-xl focus:ring-[#C89B3C]"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button type="submit" className="w-full bg-[#C89B3C] hover:bg-[#B8860B] text-white text-[13px] font-bold rounded-full h-11 shadow-sm transition-all">
              Create Room &amp; Auto-Generate Secure QR
            </Button>
          </DialogFooter>
        </form>
        </div>
      </Dialog>
    </div>
  );
}