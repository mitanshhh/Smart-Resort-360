/**
 * Legacy NLP compatibility stub - Groq LLM handles natural language processing natively.
 */
export interface NLPResult {
  intent: 'MAINTENANCE' | 'HOUSEKEEPING' | 'ROOM_SERVICE' | 'RECEPTION' | 'GENERAL_INFO' | 'COMPLAINT';
  sentimentScore: number;
  sentimentLabel: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  urgency: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  entities: Record<string, any>;
  keywordsFound: string[];
}

export function analyzeMessageNLP(message: string): NLPResult {
  return {
    intent: 'GENERAL_INFO',
    sentimentScore: 0,
    sentimentLabel: 'NEUTRAL',
    urgency: 'NORMAL',
    entities: {},
    keywordsFound: [],
  };
}
