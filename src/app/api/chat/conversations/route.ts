import { NextRequest, NextResponse } from 'next/server';
import { validateGuestSession } from '@/lib/session/session';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { prisma, isPrismaAvailable } from '@/lib/db/prisma';

export async function GET() {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Session expired', undefined, 401),
      { status: 401 }
    );
  }

  const stayId = context.stay.id;

  // Try Prisma / Neon Cloud PostgreSQL first
  if (await isPrismaAvailable()) {
    try {
      const dbConvs = await prisma.chatConversation.findMany({
        where: { stayId },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { updatedAt: 'desc' },
      });

      if (dbConvs && dbConvs.length > 0) {
        return NextResponse.json(
          successResponse({
            conversations: dbConvs.map(c => ({
              id: c.id,
              title: c.title || 'Concierge Chat',
              updatedAt: c.updatedAt.toISOString(),
              lastMessage: c.messages[0]?.content || 'Start a new conversation',
            })),
          })
        );
      }
    } catch (err) {
      console.warn('[Conversations GET Cloud Sync Warning]', err);
    }
  }

  // Fallback to memoryStore
  const memConvs = memoryStore.conversations
    .filter(c => c.stayId === stayId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const formatted = memConvs.map(c => {
    const lastMsg = memoryStore.messages.filter(m => m.conversationId === c.id).pop();
    return {
      id: c.id,
      title: c.title || 'Concierge Chat',
      updatedAt: c.updatedAt,
      lastMessage: lastMsg?.content || 'Start a new conversation',
    };
  });

  return NextResponse.json(successResponse({ conversations: formatted }));
}

export async function POST(request: NextRequest) {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Session expired', undefined, 401),
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const stayId = context.stay.id;
    const convId = `conv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const nowIso = new Date().toISOString();
    const title = body.title || 'New Chat';

    // Store in memoryStore
    const newConv = {
      id: convId,
      sessionId: `sess_${stayId}`,
      stayId,
      title,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    memoryStore.conversations.unshift(newConv);
    persistStore();

    // Sync to Cloud PostgreSQL via Prisma
    if (await isPrismaAvailable()) {
      try {
        await prisma.chatConversation.create({
          data: {
            id: convId,
            stayId,
            sessionId: `sess_${stayId}`,
            title,
          },
        });
      } catch (err) {
        console.warn('[Conversations POST Cloud Sync Warning]', err);
      }
    }

    return NextResponse.json(
      successResponse({
        conversation: {
          id: convId,
          title,
          updatedAt: nowIso,
          lastMessage: 'Start a new conversation',
        },
      }),
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      errorResponse('INTERNAL_ERROR', error.message || 'Failed to create conversation', undefined, 500),
      { status: 500 }
    );
  }
}
