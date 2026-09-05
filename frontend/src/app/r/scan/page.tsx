'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Camera, QrCode, Upload, ArrowLeft, AlertCircle, DoorOpen, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Html5Qrcode } from 'html5-qrcode';

export default function QrScannerPage() {
  const router = useRouter();
  const [scannerActive, setScannerActive] = React.useState(false);
  const [scanResult, setScanResult] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const scannerRef = React.useRef<Html5Qrcode | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const onScanSuccess = (decodedText: string) => {
    setScanResult(decodedText);
    stopScanner();

    // Extract roomCode from URL (e.g. https://.../r/101 or plain 101 or ?room=101)
    let room = decodedText.trim();
    if (room.includes('/r/')) {
      room = room.split('/r/')[1].split(/[?#/]/)[0];
    } else if (room.includes('room=')) {
      const match = room.match(/room=([^&#]+)/);
      if (match) room = match[1];
    } else if (room.startsWith('room_')) {
      room = room.replace(/^room_/, '');
    }

    if (room) {
      router.push(`/r/${room}`);
    }
  };

  const startCamera = async () => {
    setErrorMsg(null);
    setScannerActive(true);

    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('qr-reader-container');
      }

      await scannerRef.current.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => onScanSuccess(decodedText),
        (errorMessage) => {
          // ignore scan frame errors
        }
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Camera permission denied or camera not available.');
      setScannerActive(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      await scannerRef.current.stop();
    }
    setScannerActive(false);
  };

  React.useEffect(() => {
    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    try {
      const html5QrCode = new Html5Qrcode('qr-file-scan-sandbox');
      const result = await html5QrCode.scanFile(file, true);
      onScanSuccess(result);
    } catch (err: any) {
      setErrorMsg('No valid QR code found in the uploaded image.');
    }
  };

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#14213D] flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      <div className="w-full max-w-[420px] space-y-6 relative z-10">
        <div className="flex items-center justify-between px-2">
          <Link href="/r/101" className="flex items-center gap-2 text-[13px] font-bold text-[#14213D] hover:text-[#C89B3C] transition-colors">
            <ArrowLeft className="h-4 w-4" /> Back to Key Activation
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[12px] font-bold text-gray-500 tracking-wide">QR Scanner v1.0</span>
          </div>
        </div>

        <Card className="border-none bg-white shadow-xl shadow-black/[0.03] rounded-[24px] overflow-hidden">
          <CardHeader className="text-center pt-8 pb-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#FDF7E8] text-[#C89B3C] mb-4 mx-auto border border-[#F2EFE9]">
              <QrCode className="h-7 w-7" />
            </div>
            <CardTitle className="text-2xl font-bold text-[#14213D] font-display">Scan In-Room QR Code</CardTitle>
            <CardDescription className="text-gray-500 text-[13px] max-w-[280px] mx-auto mt-2 leading-relaxed">
              Point your smartphone or webcam camera at the QR code located in your villa or room.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 px-6 pb-8">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50/50 border border-red-100 text-red-600 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="font-medium">{errorMsg}</span>
              </div>
            )}

            {/* Camera Viewport */}
            <div className="relative rounded-3xl overflow-hidden bg-[#F8F5EE] min-h-[260px] flex items-center justify-center p-4">
              <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-[#C89B3C]/40 rounded-tl-xl pointer-events-none" />
              <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-[#C89B3C]/40 rounded-tr-xl pointer-events-none" />
              <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-[#C89B3C]/40 rounded-bl-xl pointer-events-none" />
              <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-[#C89B3C]/40 rounded-br-xl pointer-events-none" />
              
              <div id="qr-reader-container" className="w-full h-full rounded-2xl overflow-hidden" />
              <div id="qr-file-scan-sandbox" className="hidden" />

              {!scannerActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center z-10 bg-[#F8F5EE]">
                  <div className="w-14 h-14 rounded-full bg-[#E5E1D8]/50 flex items-center justify-center text-[#14213D]">
                    <Camera className="h-6 w-6" />
                  </div>
                  <p className="text-[13px] text-gray-500 max-w-[200px]">
                    Camera is currently idle.<br />Click below to start scanning.
                  </p>
                  <Button
                    type="button"
                    onClick={startCamera}
                    className="mt-2 bg-[#C89B3C] hover:bg-[#B8860B] text-white rounded-full px-6 py-5 text-[13px] font-bold shadow-md shadow-[#C89B3C]/20 flex items-center gap-2 transition-all"
                  >
                    <Camera className="h-4 w-4" />
                    Open Live Camera Scanner
                  </Button>
                </div>
              )}
            </div>

            {scannerActive && (
              <Button
                type="button"
                onClick={stopScanner}
                variant="outline"
                className="w-full border-[#E5E1D8] text-gray-500 hover:text-[#14213D] hover:bg-[#F8F5EE] rounded-xl text-[13px] font-bold h-12"
              >
                Stop Camera
              </Button>
            )}

            {/* OR Divider */}
            <div className="flex items-center gap-4 pt-1">
              <div className="flex-1 h-px bg-[#E5E1D8]" />
              <span className="text-[11px] font-bold text-gray-400 tracking-wider">OR</span>
              <div className="flex-1 h-px bg-[#E5E1D8]" />
            </div>

            {/* Alternative File Upload */}
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-16 rounded-2xl border border-[#E5E1D8] bg-[#FDFBF7] hover:bg-[#F8F5EE] text-[#14213D] transition-colors flex flex-col items-center justify-center gap-0.5 group"
              >
                <div className="flex items-center gap-2 font-bold text-[13px]">
                  <Upload className="h-4 w-4 text-[#14213D] group-hover:text-[#C89B3C] transition-colors" />
                  Upload QR Image / Screenshot
                </div>
                <span className="text-[10px] text-gray-500 font-medium">JPG, PNG up to 10MB</span>
              </button>
            </div>

            {/* 1-Click Simulated Room QR Scans */}
            <div className="pt-2 space-y-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">
                Try a Sample Room
              </p>
              <div className="grid grid-cols-4 gap-2">
                {['101', '102', '103', '201'].map((num) => (
                  <button
                    key={num}
                    onClick={() => router.push(`/r/${num}`)}
                    className="py-3 px-1 rounded-xl bg-[#FDFBF7] border border-[#E5E1D8] hover:border-[#C89B3C] hover:bg-white text-center transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 group"
                  >
                    <DoorOpen className="h-3.5 w-3.5 text-[#14213D] group-hover:text-[#C89B3C]" />
                    <span className="font-bold text-[#14213D] text-[11px] whitespace-nowrap">Room {num}</span>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-center gap-2 mt-8 text-[10px] font-bold tracking-widest text-gray-400 uppercase">
          <ShieldCheck className="h-4 w-4" /> SECURE · PRIVATE · BUILT FOR A BETTER STAY
        </div>
      </div>
    </main>
  );
}
