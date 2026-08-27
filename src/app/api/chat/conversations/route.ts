import { NextResponse } from 'next/server';
import { validateGuestSession } from '@/lib/session/session';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';

export async function GET() {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401),
      { status: 401 }
    );
  }

  const convs = memoryStore.conversations.filter(c => c.stayId === context.stay.id);
  return NextResponse.json(
    successResponse({
      conversations: convs.map(c => ({
        id: c.id,
        title: c.title || 'Concierge Chat',
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })),
    })
  );
}
