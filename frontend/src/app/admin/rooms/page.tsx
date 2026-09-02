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

export default function AdminRoomsPage(_props?: any) {
  const hideHeader = false;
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
            <h1 className="text-3xl font-bold text-white tracking-tight font-display">
              Room Inventory &amp; Secure QR Management
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Configure room types, check occupancy, and generate cryptographically masked QR access placards.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => setCreateModalOpen(true)}
              variant="gradient"
              size="sm"
              className="rounded-xl text-xs gap-1.5 shadow-md shadow-emerald-500/20"
            >
              <Plus className="h-4 w-4" /> Add Room
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-300 font-bold flex items-center gap-1.5">
              <DoorOpen className="h-3.5 w-3.5 text-emerald-400" /> Room Occupancy &amp; QR Placards
            </span>
            <span className="text-[11px] text-slate-500">• {rooms.length} Active Units</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              onClick={() => setCreateModalOpen(true)}
              variant="gradient"
              size="sm"
              className="rounded-xl text-xs gap-1.5 h-8 font-bold shadow-md shadow-emerald-500/20"
            >
              <Plus className="h-3.5 w-3.5" /> Add Room
            </Button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-900 border border-slate-800 w-fit">
        {['ALL', 'AVAILABLE', 'OCCUPIED', 'CLEANING'].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === status
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredRooms.map((room) => (
          <Card key={room.id} className="border-slate-800 bg-slate-900/90 shadow-lg flex flex-col justify-between">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-white font-display">
                    Room {room.number}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Floor {room.floor} &bull; {room.type}
                  </p>
                </div>
                <Badge
                  variant={
                    room.status === 'AVAILABLE'
                      ? 'success'
                      : room.status === 'OCCUPIED'
                      ? 'info'
                      : 'warning'
                  }
                  className="text-[10px] uppercase font-bold"
                >
                  {room.status}
                </Badge>
              </div>

              <div className="space-y-1.5 text-xs text-slate-400">
                <p>Capacity: <span className="text-white font-medium">{room.capacity} guests</span></p>
                <p>Base Rate: <span className="text-emerald-400 font-medium">${room.basePrice} / night</span></p>
                <p className="font-mono text-[11px] text-slate-500 truncate" title={room.qrIdentifier}>
                  Key: <span className="text-slate-400">{room.qrIdentifier}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedRoom(room);
                    setQrModalOpen(true);
                  }}
                  className="w-full text-xs rounded-xl gap-1.5 border-slate-700 text-slate-300 hover:bg-slate-800"
                >
                  <QrCode className="h-3.5 w-3.5 text-emerald-400" />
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
          <div className="space-y-6 text-center">
            <DialogClose onClose={() => setQrModalOpen(false)} />
            <div>
              <h2 className="text-xl font-bold text-white font-display">
                Room {selectedRoom.number} Secure QR Key
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Scan with Google Lens or smartphone camera to activate guest session.
              </p>
            </div>

            {/* QR Code Display Container */}
            <div className="p-6 rounded-2xl bg-white w-fit mx-auto shadow-xl flex items-center justify-center">
              <img
                src={qrDataUrl || `/api/admin/rooms/${selectedRoom.id}/qr?format=png&t=${selectedRoom.qrIdentifier}`}
                alt={`Room ${selectedRoom.number} QR Code`}
                className="w-52 h-52 object-contain"
              />
            </div>

            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
              <p className="text-[11px] text-slate-500 uppercase font-semibold">Masked URL Destination</p>
              <p className="text-xs font-mono text-emerald-400 break-all">
                /r/{selectedRoom.qrIdentifier}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href={qrDataUrl || `/api/admin/rooms/${selectedRoom.id}/qr?format=png&download=true`}
                download={`room-${selectedRoom.number}-secure-qr.png`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors shadow-md shadow-emerald-600/20"
              >
                <Download className="h-4 w-4" /> Download PNG
              </a>

              <a
                href={`/r/${selectedRoom.qrIdentifier}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700 transition-colors border border-slate-700"
              >
                <ExternalLink className="h-4 w-4 text-emerald-400" /> Test Open Room
              </a>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRegenerateQr(selectedRoom.id)}
                disabled={regenerating}
                className="rounded-xl text-xs border-slate-700 text-slate-300 gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                Rotate QR Key
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Create Room Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <form onSubmit={handleCreateRoom} className="space-y-4">
          <DialogClose onClose={() => setCreateModalOpen(false)} />
          <DialogHeader>
            <DialogTitle>Add New Resort Room</DialogTitle>
          </DialogHeader>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 font-semibold uppercase">Room Number</label>
              <Input
                value={newNumber}
                onChange={(e) => setNewNumber(e.target.value)}
                placeholder="e.g. 501"
                required
                className="mt-1 bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 font-semibold uppercase">Floor</label>
                <Input
                  type="number"
                  min={1}
                  value={newFloor}
                  onChange={(e) => setNewFloor(Number(e.target.value))}
                  required
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 font-semibold uppercase">Room Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="mt-1 w-full h-11 rounded-xl bg-slate-800 border border-slate-700 text-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="STANDARD">STANDARD</option>
                  <option value="DELUXE">DELUXE</option>
                  <option value="SUITE">SUITE</option>
                  <option value="PRESIDENTIAL">PRESIDENTIAL</option>
                  <option value="VILLA">VILLA</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 font-semibold uppercase">Capacity</label>
                <Input
                  type="number"
                  min={1}
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(Number(e.target.value))}
                  required
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 font-semibold uppercase">Base Price ($/night)</label>
                <Input
                  type="number"
                  min={0}
                  value={newPrice}
                  onChange={(e) => setNewPrice(Number(e.target.value))}
                  required
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" variant="gradient" className="w-full text-xs">
              Create Room &amp; Auto-Generate Secure QR
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
