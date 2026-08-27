'use client';

import * as React from 'react';
import { Send, Bot, User, Sparkles, CheckCircle2, AlertCircle, Wrench, UtensilsCrossed, PhoneCall, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils/utils';

interface Message {
  id: string;
  role: 'USER' | 'ASSISTANT' | 'TOOL' | 'SYSTEM';
  content: string;
  toolCalls?: any[];
  toolResults?: any;
  createdAt?: string;
}

const QUICK_PROMPTS = [
  'Need 2 extra luxury towels',
  'What time is breakfast?',
  'AC is not cooling properly',
  'What amenities are open now?',
  'Contact the front desk',
];

export function ChatInterface() {
  const [messages, setMessages] = React.useState<Message[]>([
    {
      id: 'welcome',
      role: 'ASSISTANT',
      content: 'Hello! I am your AI Resort Concierge. You can ask me questions about amenities, dining, or request housekeeping, maintenance, and room service directly.',
    },
  ]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || input.trim();
    if (!query || loading) return;

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      role: 'USER',
      content: query,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, stream: false }),
      });

      const data = await res.json();
      if (data.success && data.data?.message) {
        setMessages((prev) => [
          ...prev,
          {
            id: data.data.message.id || `asst_${Date.now()}`,
            role: 'ASSISTANT',
            content: data.data.message.content,
            toolCalls: data.data.message.toolCalls,
            toolResults: data.data.message.toolResults,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'ASSISTANT',
            content: 'I apologize, but I had trouble processing that request. Please try asking again or contact Front Desk.',
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'ASSISTANT',
          content: 'Unable to connect to the concierge service. Please check your connection.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getToolIcon = (toolName: string) => {
    if (toolName.includes('housekeeping')) return <Sparkles className="h-4 w-4 text-emerald-500" />;
    if (toolName.includes('maintenance')) return <Wrench className="h-4 w-4 text-amber-500" />;
    if (toolName.includes('room_service')) return <UtensilsCrossed className="h-4 w-4 text-teal-500" />;
    if (toolName.includes('reception')) return <PhoneCall className="h-4 w-4 text-cyan-500" />;
    return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] max-w-3xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              AI Digital Concierge
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Autonomous service dispatch &amp; guest assistance
            </p>
          </div>
        </div>
      </div>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'USER';
          return (
            <div
              key={msg.id}
              className={cn('flex items-end gap-2.5', isUser ? 'justify-end' : 'justify-start')}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 mb-1">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={cn(
                  'max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed shadow-sm transition-all',
                  isUser
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-br-none'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 rounded-bl-none border border-slate-200/50 dark:border-slate-700/50'
                )}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>

                {/* Tool calls display */}
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2">
                    {msg.toolCalls.map((tc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 font-mono"
                      >
                        {getToolIcon(tc.name)}
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {tc.name.replace(/_/g, ' ').toUpperCase()}
                        </span>
                        <span className="text-[10px] text-slate-400 ml-auto bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded text-emerald-700 dark:text-emerald-300 font-sans">
                          Dispatched
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0 mb-1">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-slate-400 text-xs pl-10">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
            <span>Concierge is typing &amp; checking availability...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested prompts */}
      <div className="px-4 py-2 bg-slate-50/50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 overflow-x-auto flex gap-2 no-scrollbar">
        {QUICK_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(prompt)}
            disabled={loading}
            className="shrink-0 text-xs px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors shadow-2xs"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 sm:p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for towels, room service, dining hours, WiFi..."
          className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 focus-visible:ring-emerald-500"
          disabled={loading}
        />
        <Button
          type="submit"
          variant="gradient"
          size="icon"
          disabled={!input.trim() || loading}
          className="shrink-0 rounded-xl w-11 h-11"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
