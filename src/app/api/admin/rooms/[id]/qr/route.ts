import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { findRoomByCodeOrQr } from '@/lib/db/store';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const room = findRoomByCodeOrQr(id);

  if (!room) {
    return new NextResponse('Room not found', { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format') || 'png';
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const qrTargetUrl = `${appUrl}/r/${room.qrIdentifier || room.number}`;

  try {
    if (format === 'svg') {
      const svg = await QRCode.toString(qrTargetUrl, {
        type: 'svg',
        margin: 2,
        width: 300,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });

      return new NextResponse(svg, {
        headers: {
          'Content-Type': 'image/svg+xml',
          'Content-Disposition': `inline; filename="room-${room.number}-qr.svg"`,
        },
      });
    }

    const pngBuffer = await QRCode.toBuffer(qrTargetUrl, {
      margin: 2,
      width: 400,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });

    return new NextResponse(new Uint8Array(pngBuffer), {
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `inline; filename="room-${room.number}-qr.png"`,
      },
    });
  } catch (error: any) {
    return new NextResponse(`QR Generation failed: ${error.message}`, { status: 500 });
  }
}
