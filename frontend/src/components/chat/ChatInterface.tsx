'use client';

import * as React from 'react';
import {
  Send,
  Bot,
  User,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Wrench,
  UtensilsCrossed,
  PhoneCall,
  Loader2,
  Plus,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  History,
  Trash2,
  ArrowDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils/utils';
import { FormattedMessage } from './FormattedMessage';
import InRoomDiningModal from '@/components/dining/InRoomDiningModal';
import TransportServicesModal from '@/components/transport/TransportServicesModal';
import { useRoomParam } from '@/lib/utils/room';

interface Message {
  id: string;
  role: 'USER' | 'ASSISTANT' | 'TOOL' | 'SYSTEM';
  content: string;
  toolCalls?: any[];
  toolResults?: any;
  createdAt?: string;
}

interface ConversationItem {
  id: string;
  title: string;
  updatedAt: string;
  lastMessage?: string;
}

const QUICK_PROMPTS = [
  'Need 2 extra luxury towels',
  'What food can I order?',
  'AC is not cooling properly',
  'Show transport options',
  'Contact the front desk',
];

export function ChatInterface() {
  const roomParam = useRoomParam();

  const [isDiningModalOpen, setIsDiningModalOpen] = React.useState(false);
  const [isTransportModalOpen, setIsTransportModalOpen] = React.useState(false);

  const [messages, setMessages] = React.useState<Message[]>([
    {
      id: 'welcome',
      role: 'ASSISTANT',
      content: 'Hello! I am your AI Resort Concierge. You can ask me questions about amenities, dining, or request housekeeping, maintenance, and room service directly.',
    },
  ]);
  const [conversations, setConversations] = React.useState<ConversationItem[]>([]);
  const [activeConvId, setActiveConvId] = React.useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [creatingChat, setCreatingChat] = React.useState(false);
  const [activeRequests, setActiveRequests] = React.useState<any[]>([]);
  const [isUserScrolledUp, setIsUserScrolledUp] = React.useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const chatContainerRef = React.useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isFarFromBottom = scrollHeight - scrollTop - clientHeight > 120;
    setIsUserScrolledUp(isFarFromBottom);
  };

  const scrollToBottom = (force = false) => {
    if (force || !isUserScrolledUp) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Load chat conversations history from Cloud PostgreSQL
  const fetchConversations = React.useCallback(async () => {
    try {
      const res = await fetch('/api/chat/conversations');
      const data = await res.json();
      if (data.success && data.data?.conversations) {
        setConversations(data.data.conversations);
        if (!activeConvId && data.data.conversations.length > 0) {
          setActiveConvId(data.data.conversations[0].id);
        }
      }
    } catch (e) {
      console.error('Fetch Conversations Error', e);
    }
  }, [activeConvId]);

  React.useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Real-time polling for messages & requests
  React.useEffect(() => {
    let isMounted = true;
    const fetchPoll = async () => {
      try {
        const roomQ = roomParam ? `&roomCode=${encodeURIComponent(roomParam)}` : '';
        const query = activeConvId 
          ? `?conversationId=${activeConvId}${roomQ}` 
          : (roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '');
        const reqQ = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';

        const [chatRes, reqRes] = await Promise.all([
          fetch(`/api/chat${query}`),
          fetch(`/api/guest/requests${reqQ}`).catch(() => null),
        ]);

        const chatData = await chatRes.json();
        if (chatData.success && chatData.data?.messages && isMounted) {
          const serverMsgs = chatData.data.messages;
          if (serverMsgs.length > 0) {
            setMessages((prev) => {
              if (
                prev.length === serverMsgs.length &&
                prev.every((m, idx) => m.id === serverMsgs[idx]?.id && m.content === serverMsgs[idx]?.content)
              ) {
                return prev;
              }
              return serverMsgs;
            });
          }
        }

        if (reqRes) {
          const reqData = await reqRes.json();
          if (reqData.success && reqData.data?.requests && isMounted) {
            setActiveRequests(reqData.data.requests);
          }
        }
      } catch {}
    };

    fetchPoll();
    const interval = setInterval(fetchPoll, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [activeConvId, roomParam]);

  // Create a new ChatGPT-style chat thread
  const handleNewChat = async () => {
    if (creatingChat) return;
    setCreatingChat(true);
    try {
      const res = await fetch('/api/chat/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New Chat' }),
      });
      const data = await res.json();
      if (data.success && data.data?.conversation) {
        const newConv = data.data.conversation;
        setConversations((prev) => [newConv, ...prev]);
        setActiveConvId(newConv.id);
        setMessages([
          {
            id: 'welcome',
            role: 'ASSISTANT',
            content: 'Hello! I am your AI Resort Concierge. How can I assist you with your stay today?',
          },
        ]);
      }
    } catch (e) {
      console.error('Create New Chat Error', e);
    } finally {
      setCreatingChat(false);
    }
  };

  const selectConversation = async (convId: string) => {
    setActiveConvId(convId);
    setLoading(true);
    try {
      const res = await fetch(`/api/chat?conversationId=${convId}`);
      const data = await res.json();
      if (data.success && data.data?.messages) {
        setMessages(data.data.messages.length > 0 ? data.data.messages : [
          {
            id: 'welcome',
            role: 'ASSISTANT',
            content: 'Hello! I am your AI Resort Concierge. How can I assist you with your stay today?',
          },
        ]);
      }
    } catch (e) {
      console.error('Select Conversation Error', e);
    } finally {
      setLoading(false);
    }
  };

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
    scrollToBottom(true);

    try {
      const chatQ = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';
      const res = await fetch(`/api/chat${chatQ}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          conversationId: activeConvId,
          roomCode: roomParam,
          stream: false
        }),
      });

      const data = await res.json();
      if (data.success && data.data?.message) {
        const rawContent = (data.data.message.content || '').trim();
        const fallbackContent = data.data.message.toolCalls && data.data.message.toolCalls.length > 0
          ? 'I have processed your request and dispatched a work order to our resort staff right away!'
          : 'I am happy to assist you. Please let me know how I can help!';

        setMessages((prev) => [
          ...prev,
          {
            id: data.data.message.id || `asst_${Date.now()}`,
            role: 'ASSISTANT',
            content: rawContent || fallbackContent,
            toolCalls: data.data.message.toolCalls,
            toolResults: data.data.message.toolResults,
          },
        ]);
        fetchConversations();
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
    if (toolName.includes('reception') || toolName.includes('transport') || toolName.includes('spa')) return <PhoneCall className="h-4 w-4 text-cyan-500" />;
    return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  };

  return (
    <div className="flex h-[calc(100vh-140px)] max-w-6xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden font-sans">
      {/* ChatGPT-Style Sidebar */}
      <div
        className={cn(
          "transition-all duration-300 ease-in-out border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col",
          sidebarOpen ? "w-64 sm:w-72" : "w-0 overflow-hidden border-none"
        )}
      >
        <div className="p-4 space-y-3">
          <Button
            onClick={handleNewChat}
            disabled={creatingChat}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl h-11 font-semibold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20"
          >
            {creatingChat ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            + New Chat
          </Button>

          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-2 pt-2 uppercase tracking-wider">
            <span className="flex items-center gap-1.5"><History className="h-3.5 w-3.5" /> Chat History</span>
          </div>
        </div>

        {/* Conversations History List */}
        <div className="flex-1 overflow-y-auto px-3 space-y-1">
          {conversations.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              No saved chats yet
            </div>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => selectConversation(c.id)}
                className={cn(
                  "w-full text-left p-3 rounded-2xl transition-all text-xs flex items-start gap-2.5 group border",
                  activeConvId === c.id
                    ? "bg-white dark:bg-slate-900 border-emerald-500/40 text-slate-900 dark:text-white shadow-sm font-medium"
                    : "border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-900/50"
                )}
              >
                <MessageSquare className={cn("h-4 w-4 shrink-0 mt-0.5", activeConvId === c.id ? "text-emerald-500" : "text-slate-400")} />
                <div className="flex-1 overflow-hidden">
                  <div className="truncate font-semibold text-slate-800 dark:text-slate-200">{c.title}</div>
                  <div className="truncate text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{c.lastMessage}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Main Window */}
      <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 min-w-0">
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 backdrop-blur">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="h-9 w-9 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800"
            >
              {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            </Button>

            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Bot className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white text-xs sm:text-sm flex items-center gap-2">
                Grand Paradise Resort AI Concierge
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Autonomous 5-Star guest assistance &amp; service dispatch
              </p>
            </div>
          </div>
        </div>

        {/* Message Feed */}
        <div
          ref={chatContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 relative"
        >
          {messages.map((msg) => {
            const isUser = msg.role === 'USER';
            return (
              <div
                key={msg.id}
                className={cn('flex gap-3 max-w-[85%] sm:max-w-[80%]', isUser ? 'ml-auto flex-row-reverse' : 'mr-auto')}
              >
                <div
                  className={cn(
                    'w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 text-white text-xs shadow-sm',
                    isUser ? 'bg-slate-800 dark:bg-slate-700' : 'bg-emerald-600 dark:bg-emerald-500'
                  )}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>

                <div
                  className={cn(
                    'rounded-2xl p-4 text-xs sm:text-sm leading-relaxed shadow-sm',
                    isUser
                      ? 'bg-emerald-600 text-white rounded-tr-none'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-none border border-slate-200/60 dark:border-slate-700/60'
                  )}
                >
                  <FormattedMessage content={msg.content} />

                  {/* Tool calls display (Only for work order tools and status checks, not info lookups) */}
                  {(() => {
                    const infoTools = new Set(['get_resort_info', 'get_resort_information', 'get_room_information', 'get_available_services', 'get_dining_menu']);
                    const validWorkTools = (msg.toolCalls || []).filter((tc: any) => !infoTools.has(tc.name));
                    if (validWorkTools.length === 0) return null;

                    return (
                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2">
                        {validWorkTools.map((tc: any, idx: number) => {
                          const toolResult = msg.toolResults?.[idx]?.result || msg.toolResults?.find((tr: any) => tr.name === tc.name)?.result;
                          const targetReqId = toolResult?.requestId;

                          const targetType = tc.name === 'create_housekeeping_request' ? 'HOUSEKEEPING'
                            : tc.name === 'create_maintenance_request' ? 'MAINTENANCE'
                            : tc.name === 'create_room_service_request' ? 'ROOM_SERVICE'
                            : tc.name === 'contact_reception' ? 'RECEPTION'
                            : null;

                          const matchedReq = targetReqId
                            ? activeRequests.find(r => r.id === targetReqId)
                            : (targetType ? activeRequests.find(r => r.type === targetType) : activeRequests[0]);

                          const status = toolResult?.status || matchedReq?.status;
                          let badgeText = 'Dispatched';
                          let badgeStyle = 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300';

                          if (status === 'ACCEPTED' || status === 'IN_PROGRESS') {
                            badgeText = 'In Progress';
                            badgeStyle = 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-semibold';
                          } else if (status === 'COMPLETED') {
                            badgeText = 'Completed';
                            badgeStyle = 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold';
                          } else if (status === 'PENDING') {
                            badgeText = 'Pending';
                            badgeStyle = 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-semibold';
                          }

                          return (
                            <div
                              key={idx}
                              className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 font-mono shadow-sm"
                            >
                              {getToolIcon(tc.name)}
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {tc.name.replace(/_/g, ' ').toUpperCase()}
                              </span>
                              <span className={cn("text-[10px] ml-auto px-2 py-0.5 rounded-md font-sans", badgeStyle)}>
                                {badgeText}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })}
          {loading && (
            <div className="flex gap-3 mr-auto max-w-[80%] items-center text-xs text-slate-400">
              <div className="w-8 h-8 rounded-2xl bg-emerald-600 flex items-center justify-center text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                <span>Concierge is thinking...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />

          {/* Floating Jump to Latest Button */}
          {isUserScrolledUp && (
            <button
              onClick={() => scrollToBottom(true)}
              className="sticky bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shadow-lg flex items-center gap-1.5 transition-all animate-bounce"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              <span>Jump to latest</span>
            </button>
          )}
        </div>

        {/* Quick Prompts Bar & Interactive Modals Buttons */}
        <div className="px-4 py-2 overflow-x-auto flex items-center gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 no-scrollbar">
          <button
            onClick={() => setIsDiningModalOpen(true)}
            className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20 flex items-center gap-1.5 shrink-0 transition-all"
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            🍽️ Browse Menu (₹)
          </button>
          <button
            onClick={() => setIsTransportModalOpen(true)}
            className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/20 flex items-center gap-1.5 shrink-0 transition-all"
          >
            🚗 Travel Desk (₹)
          </button>
          {QUICK_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="px-3 py-1.5 rounded-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-500 dark:hover:border-emerald-500 whitespace-nowrap transition-colors shadow-sm shrink-0"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for towels, room service, dining hours, or maintenance..."
              disabled={loading}
              className="flex-1 rounded-2xl h-11 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm px-4 focus-visible:ring-emerald-500"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-2xl h-11 w-11 p-0 bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 shadow-md shadow-emerald-600/20"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>

      {/* Interactive In-Room Dining & Travel Modals */}
      <InRoomDiningModal
        isOpen={isDiningModalOpen}
        onClose={() => setIsDiningModalOpen(false)}
        onSubmitOrder={(orderText) => handleSend(orderText)}
      />

      <TransportServicesModal
        isOpen={isTransportModalOpen}
        onClose={() => setIsTransportModalOpen(false)}
        onSubmitBooking={(bookingText) => handleSend(bookingText)}
      />
    </div>
  );
}
