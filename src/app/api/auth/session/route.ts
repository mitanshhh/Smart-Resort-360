import { NextRequest, NextResponse } from 'next/server';
import { validateGuestSession } from '@/lib/session/session';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const requestedType = url.searchParams.get('type')?.toUpperCase();

    // If staff session explicitly requested
    if (requestedType === 'STAFF') {
      const staffContext = await validateStaffSession();
      if (staffContext) {
        return NextResponse.json(
          successResponse({
            type: 'STAFF',
            user: staffContext,
            staff: staffContext,
          })
        );
      }
      return NextResponse.json(
        errorResponse('STAFF_SESSION_MISSING', 'No active staff session found', undefined, 401),
        { status: 401 }
      );
    }

    // If guest session explicitly requested
    if (requestedType === 'GUEST') {
      const guestContext = await validateGuestSession();
      if (guestContext) {
        return NextResponse.json(
          successResponse({
            type: 'GUEST',
            stay: {
              id: guestContext.stay.id,
              roomNumber: guestContext.room.number,
              roomType: guestContext.room.type,
              checkOut: guestContext.stay.checkOutAt,
            },
            guest: {
              id: guestContext.guest.id,
              firstName: guestContext.guest.firstName,
              lastName: guestContext.guest.lastName,
              email: guestContext.guest.email,
              phone: guestContext.guest.phone,
            },
            room: guestContext.room,
            resort: {
              name: guestContext.resort.name || memoryStore.settings.resort_name || 'Grand Paradise Resort',
              wifiSsid: guestContext.resort.wifiSsid || memoryStore.settings.wifi_ssid || 'Paradise_Guest',
              wifiPassword: guestContext.resort.wifiPassword || memoryStore.settings.wifi_password || 'paradise2024',
            }
          })
        );
      }
      return NextResponse.json(
        errorResponse('GUEST_SESSION_MISSING', 'No active guest session found', undefined, 401),
        { status: 401 }
      );
    }

    // Generic check (returns whichever or both)
    const staffContext = await validateStaffSession();
    const guestContext = await validateGuestSession();

    if (staffContext || guestContext) {
      return NextResponse.json(
        successResponse({
          type: staffContext ? 'STAFF' : 'GUEST',
          user: staffContext,
          staff: staffContext,
          guest: guestContext?.guest,
          stay: guestContext?.stay,
          room: guestContext?.room,
          resort: guestContext?.resort || {
            name: memoryStore.settings.resort_name || 'Grand Paradise Resort',
            wifiSsid: memoryStore.settings.wifi_ssid || 'Paradise_Guest',
            wifiPassword: memoryStore.settings.wifi_password || 'paradise2024',
          }
        })
      );
    }

    return NextResponse.json(
      errorResponse('SESSION_MISSING', 'No active session found', undefined, 401),
      { status: 401 }
    );
  } catch (error: any) {
    console.error('Session check error:', error);
    return NextResponse.json(
      errorResponse('INTERNAL_ERROR', error.message || 'Failed to check session', undefined, 500),
      { status: 500 }
    );
  }
}
