import { NextRequest, NextResponse } from 'next/server';
import { validateGuestSession } from '@/lib/session/session';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore } from '@/lib/db/store';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401),
      { status: 401 }
    );
  }

  const { id } = params;
  const messages = memoryStore.messages.filter(m => m.conversationId === id);

  return NextResponse.json(
    successResponse({
      messages: messages.map(m => ({
        id: m.id,
        role: m.role,
        content: m.content,
        toolCalls: m.toolCalls,
        toolResults: m.toolResults,
        createdAt: m.createdAt,
      })),
    })
  );
}
