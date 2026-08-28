import { AIProvider } from './types';
import { OpenAIProvider } from './openai-provider';
import { GroqProvider } from './groq-provider';
import { MockAIProvider } from './mock-provider';

export function getAIProvider(): AIProvider {
  const groqApiKey = process.env.GROQ_API_KEY || process.env.NEXT_PUBLIC_GROQ_API_KEY;
  const apiKey = process.env.OPENAI_API_KEY || process.env.NVIDIA_API_KEY;
  const aiProviderEnv = (process.env.AI_PROVIDER || '').toLowerCase();

  // 1. Check Groq API Key first (fastest, high token capacity)
  if ((groqApiKey && groqApiKey.trim().length > 0) || aiProviderEnv === 'groq') {
    try {
      return new GroqProvider();
    } catch (err) {
      console.warn('[AI Factory Warning] Could not instantiate GroqProvider, checking secondary providers:', err);
    }
  }

  // 2. Check OpenAI / NVIDIA API Key
  if (apiKey && apiKey.trim().length > 0 && aiProviderEnv !== 'mock') {
    try {
      return new OpenAIProvider();
    } catch (err) {
      console.warn('[AI Factory Warning] Could not instantiate OpenAIProvider, falling back to Mock:', err);
    }
  }

  // 3. Zero-config Mock AI Provider fallback
  return new MockAIProvider();
}
