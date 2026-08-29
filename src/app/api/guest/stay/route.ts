import { NextResponse } from 'next/server';
import { validateGuestSession } from '@/lib/session/session';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';
import { prisma } from '@/lib/db/prisma';

export async function GET() {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401),
      { status: 401 }
    );
  }

  const { stay, room, guest, booking } = context;

  // Retrieve settings
  let settings: Record<string, string> = { ...memoryStore.settings };
  try {
    const dbSettings = await prisma.resortSettings.findMany();
    for (const s of dbSettings) {
      settings[s.key] = s.value;
    }
  } catch {
    // Keep memory store settings
  }

  return NextResponse.json(
    successResponse({
      stay: {
        id: stay.id,
        status: stay.status,
        checkInAt: stay.checkInAt,
        checkOutAt: stay.checkOutAt,
        adults: stay.adults || 1,
        children: stay.children || 0,
        specialRequests: stay.specialRequests,
      },
      room: {
        id: room.id,
        number: room.number,
        floor: room.floor,
        type: room.type,
        capacity: room.capacity,
        amenities: room.amenities || ['wifi', 'tv', 'ac', 'minibar', 'safe'],
        basePrice: Number(room.basePrice),
        qrIdentifier: room.qrIdentifier,
        status: room.status,
        description: room.description || '',
      },
      guest: {
        id: guest.id,
        firstName: guest.firstName,
        lastName: guest.lastName,
        email: guest.email,
        phone: guest.phone,
        nationality: guest.nationality,
      },
      booking: booking ? {
        id: booking.id,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        status: booking.status,
        totalAmount: Number(booking.totalAmount),
        currency: booking.currency || 'INR',
      } : undefined,
      resort: {
        name: settings.resort_name || 'Grand Paradise Resort',
        address: settings.resort_address || '123 Paradise Beach',
        phone: settings.resort_phone || '+1-800-PARADISE',
        email: settings.resort_email || 'concierge@paradiseresort.com',
        wifiSsid: settings.wifi_ssid || 'Paradise_Guest',
        wifiPassword: settings.wifi_password || 'paradise2024',
        checkInTime: settings.check_in_time || '15:00',
        checkOutTime: settings.check_out_time || '11:00',
      }
    })
  );
}
