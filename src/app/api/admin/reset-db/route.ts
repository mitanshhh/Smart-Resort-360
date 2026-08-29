import { NextRequest, NextResponse } from 'next/server';
import { memoryStore, persistStore } from '@/lib/db/store';
import { successResponse } from '@/lib/validation/schemas';
import { cookies } from 'next/headers';
import { GUEST_COOKIE_NAME } from '@/lib/session/session';

export async function POST(_request: NextRequest) {
  // Clear RAM memory store
  memoryStore.requests = [];
  memoryStore.conversations = [];
  memoryStore.messages = [];
  memoryStore.sessions = [];
  memoryStore.auditLogs = [];

  // Persist empty data to resort_db.json on disk
  persistStore();

  // Clear session cookie
  try {
    const cookieStore = cookies();
    cookieStore.delete(GUEST_COOKIE_NAME);
  } catch {}

  return NextResponse.json(
    successResponse({
      message: 'Database, active chat history, and service requests wiped 100% clean!',
    })
  );
}

export async function GET(request: NextRequest) {
  return POST(request);
}
