import { AIProvider } from './types';
import { OpenAIProvider } from './openai-provider';
import { MockAIProvider } from './mock-provider';

export function getAIProvider(): AIProvider {
  const apiKey = process.env.OPENAI_API_KEY || process.env.NVIDIA_API_KEY;
  const aiProviderEnv = (process.env.AI_PROVIDER || 'openai').toLowerCase();

  if (apiKey && apiKey.trim().length > 0 && aiProviderEnv !== 'mock') {
    try {
      return new OpenAIProvider();
    } catch (err) {
      console.warn('[AI Factory Warning] Could not instantiate OpenAIProvider, falling back to Mock:', err);
    }
  }

  return new MockAIProvider();
}
