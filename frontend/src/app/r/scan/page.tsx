'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Camera, QrCode, Upload, ArrowLeft, Building2, Sparkles, AlertCircle, Key, RefreshCw } from 'lucide-react';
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
    <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/4 -right-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        <div className="flex items-center justify-between">
          <Link href="/r/101" className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4" /> Back to Key Activation
          </Link>
          <span className="text-xs text-emerald-400 font-mono font-semibold">QR Scanner v1.0</span>
        </div>

        <Card className="border-slate-800 bg-slate-900/90 shadow-2xl backdrop-blur-xl">
          <CardHeader className="text-center pb-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-lg shadow-emerald-500/20 mb-2 mx-auto">
              <QrCode className="h-6 w-6" />
            </div>
            <CardTitle className="text-lg text-white">Scan In-Room QR Code</CardTitle>
            <CardDescription className="text-slate-400 text-xs">
              Point your smartphone or webcam camera at the QR code located in your villa or room.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Camera Viewport */}
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 min-h-[260px] flex items-center justify-center">
              <div id="qr-reader-container" className="w-full h-full" />
              <div id="qr-file-scan-sandbox" className="hidden" />

              {!scannerActive && (
                <div className="flex flex-col items-center gap-3 p-6 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-slate-800 flex items-center justify-center text-slate-400">
                    <Camera className="h-7 w-7" />
                  </div>
                  <p className="text-xs text-slate-400">
                    Camera is currently idle. Click below to start scanning.
                  </p>
                  <Button
                    type="button"
                    onClick={startCamera}
                    variant="gradient"
                    size="sm"
                    className="rounded-xl text-xs font-semibold gap-2"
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
                size="sm"
                className="w-full border-slate-700 text-slate-300 rounded-xl text-xs"
              >
                Stop Camera
              </Button>
            )}

            {/* Alternative File Upload */}
            <div className="pt-2 border-t border-slate-800">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 text-center">
                Or Upload QR Code Image
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                size="sm"
                className="w-full border-slate-700 text-slate-300 hover:text-white rounded-xl text-xs gap-2"
              >
                <Upload className="h-4 w-4" />
                Upload QR Image / Screenshot
              </Button>
            </div>

            {/* 1-Click Simulated Room QR Scans */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-center">
                1-Click Simulated QR Tests
              </p>
              <div className="grid grid-cols-4 gap-2">
                {['101', '102', '103', '201'].map((num) => (
                  <button
                    key={num}
                    onClick={() => router.push(`/r/${num}`)}
                    className="p-2 rounded-xl bg-slate-800/80 border border-slate-700 hover:border-emerald-500 text-center text-xs transition-colors"
                  >
                    <p className="font-bold text-white">Room {num}</p>
                    <p className="text-[10px] text-emerald-400">Simulate</p>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
