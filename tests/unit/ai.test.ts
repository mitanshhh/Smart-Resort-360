import { describe, it, expect } from 'vitest';
import { MockAIProvider } from '@/lib/ai/mock-provider';
import { TOOL_DEFINITIONS, AIContext } from '@/lib/ai/types';

describe('AI Provider & Tool Calling Engine', () => {
  const provider = new MockAIProvider();
  const dummyContext: AIContext = {
    stayId: 'sty_1',
    roomNumber: '101',
    guestName: 'John Doe',
    checkOutDate: new Date(Date.now() + 86400000 * 3),
    resortInfo: {
      name: 'Grand Paradise Resort',
      address: '123 Paradise Beach',
      phone: '+1-800-PARADISE',
      email: 'concierge@paradiseresort.com',
      wifi: { ssid: 'Paradise_Guest', password: 'paradise2024' },
      dining: [{ name: 'Azure Beach Grill', type: 'Casual', hours: '12-10 PM', description: 'Fresh seafood' }],
      amenities: [{ name: 'Infinity Pool', hours: '7 AM - 10 PM', description: 'Heated oceanfront' }],
      activities: [],
      spa: [],
      policies: [],
      emergencyContacts: [],
    },
  };

  it('triggers housekeeping tool call when user mentions towels', async () => {
    const response = await provider.chat(
      [{ role: 'user', content: 'Can I please have two extra towels for my room?' }],
      TOOL_DEFINITIONS,
      dummyContext
    );

    expect(response).toBeDefined();
    expect(response.toolCalls).toBeDefined();
    expect(response.toolCalls?.length).toBeGreaterThan(0);
    expect(response.toolCalls?.[0].name).toBe('create_housekeeping_request');
  });

  it('triggers maintenance tool call when AC or repairs are requested', async () => {
    const response = await provider.chat(
      [{ role: 'user', content: 'The air condition is not working' }],
      TOOL_DEFINITIONS,
      dummyContext
    );

    expect(response.toolCalls?.[0].name).toBe('create_maintenance_request');
  });

  it('answers static info queries directly without tools', async () => {
    const response = await provider.chat(
      [{ role: 'user', content: 'What is the wifi password?' }],
      TOOL_DEFINITIONS,
      dummyContext
    );

    expect(response.content.toLowerCase()).toContain('wifi');
    expect(response.toolCalls).toBeUndefined();
  });
});
