import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, generateSecureQrIdentifier, persistStore } from '@/lib/db/store';
import { isPrismaAvailable, prisma } from '@/lib/db/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff authentication required', undefined, 401),
      { status: 401 }
    );
  }

  const roomId = params.id;
  const room = memoryStore.rooms.find((r) => r.id === roomId || r.number === roomId);

  if (!room) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Room not found', undefined, 404),
      { status: 404 }
    );
  }

  const newQrIdentifier = generateSecureQrIdentifier(room.number);
  const newQrCodeUrl = `/r/${newQrIdentifier}`;

  room.qrIdentifier = newQrIdentifier;
  room.qrCodeUrl = newQrCodeUrl;

  if (await isPrismaAvailable()) {
    try {
      await prisma.room.update({
        where: { id: room.id },
        data: {
          qrIdentifier: newQrIdentifier,
          qrCodeUrl: newQrCodeUrl,
        },
      });
    } catch {}
  }

  persistStore();

  return NextResponse.json(
    successResponse({
      room: {
        id: room.id,
        number: room.number,
        qrIdentifier: newQrIdentifier,
        qrCodeUrl: newQrCodeUrl,
      },
      message: `Secure QR code key for Room ${room.number} rotated successfully.`,
    })
  );
}
