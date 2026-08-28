import { NextResponse } from 'next/server';
import { getSessionToken, revokeSession, hashToken, GUEST_COOKIE_NAME } from '@/lib/session/session';
import { STAFF_COOKIE_NAME } from '@/lib/auth/staff';
import { successResponse } from '@/lib/validation/schemas';
import { prisma, isPrismaAvailable } from '@/lib/db/prisma';
import { memoryStore } from '@/lib/db/store';

export async function POST() {
  const guestToken = await getSessionToken();
  if (guestToken) {
    const tokenHash = hashToken(guestToken);
    try {
      if (await isPrismaAvailable()) {
        const s = await prisma.guestSession.findUnique({ where: { tokenHash } });
        if (s) {
          await revokeSession(s.id, 'LOGOUT');
        }
      }
    } catch {
      const memS = memoryStore.sessions.find(x => x.tokenHash === tokenHash);
      if (memS) {
        memS.status = 'REVOKED';
      }
    }
  }

  const response = NextResponse.json(successResponse({ message: 'Logged out successfully' }));
  response.cookies.set(GUEST_COOKIE_NAME, '', { maxAge: 0, path: '/' });
  response.cookies.set(STAFF_COOKIE_NAME, '', { maxAge: 0, path: '/' });

  return response;
}
