import { describe, it, expect, beforeEach } from 'vitest';
import { 
  generateSessionToken, 
  hashToken, 
  calculateExpiryDate, 
  createGuestSession, 
  revokeSession, 
  revokeAllSessionsForStay 
} from '@/lib/session/session';
import { memoryStore, resetStore } from '@/lib/db/store';

describe('Session Utilities & Lifecycle', () => {
  beforeEach(() => {
    resetStore();
  });

  it('generates random session tokens', () => {
    const token1 = generateSessionToken();
    const token2 = generateSessionToken();
    expect(token1).toBeDefined();
    expect(token2).toBeDefined();
    expect(token1).not.toEqual(token2);
    expect(token1.length).toBeGreaterThanOrEqual(32);
  });

  it('hashes tokens deterministically with SHA-256', () => {
    const token = 'test-session-token-12345';
    const hash1 = hashToken(token);
    const hash2 = hashToken(token);
    expect(hash1).toEqual(hash2);
    expect(hash1).toHaveLength(64); // SHA-256 hex length
  });

  it('calculates expiration date in the future', () => {
    const expiry = calculateExpiryDate();
    expect(expiry.getTime()).toBeGreaterThan(Date.now());
  });

  it('creates guest session in store with active status', async () => {
    const stayId = 'sty_1';
    const { session, token } = await createGuestSession(stayId, 'device_test_123');
    expect(session).toBeDefined();
    expect(token).toBeDefined();
    expect(session.status).toBe('ACTIVE');
    expect(session.stayId).toBe(stayId);

    const stored = memoryStore.sessions.find(s => s.id === session.id);
    expect(stored).toBeDefined();
    expect(stored?.status).toBe('ACTIVE');
  });

  it('revokes a single session properly', async () => {
    const { session } = await createGuestSession('sty_1', 'device_revoke_test');
    await revokeSession(session.id, 'MANUAL_TEST');
    
    const stored = memoryStore.sessions.find(s => s.id === session.id);
    expect(stored?.status).toBe('REVOKED');
    expect(stored?.revokedReason).toBe('MANUAL_TEST');
  });

  it('revokes ALL active sessions on stay checkout', async () => {
    const stayId = 'sty_multi_session';
    await createGuestSession(stayId, 'phone_1');
    await createGuestSession(stayId, 'tablet_1');
    await createGuestSession(stayId, 'laptop_1');

    const activeCountBefore = memoryStore.sessions.filter(s => s.stayId === stayId && s.status === 'ACTIVE').length;
    expect(activeCountBefore).toBe(3);

    const revokedCount = await revokeAllSessionsForStay(stayId, 'CHECKOUT');
    expect(revokedCount).toBe(3);

    const activeCountAfter = memoryStore.sessions.filter(s => s.stayId === stayId && s.status === 'ACTIVE').length;
    expect(activeCountAfter).toBe(0);
  });
});
