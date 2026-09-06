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
  'What are the main attractions & activities?',
  'Book the Luxury Sunset Catamaran Cruise',
  'Need 2 extra luxury towels',
  'What food can I order?',
  'Book Jet Ski Safari',
  'AC is not cooling properly',
];

export function ChatInterface() {
  const roomParam = useRoomParam();

  const [isDiningModalOpen, setIsDiningModalOpen] = React.useState(false);
  const [isTransportModalOpen, setIsTransportModalOpen] = React.useState(false);

  const [messages, setMessages] = React.useState<Message[]>([
    {
      id: 'welcome',
      role: 'ASSISTANT',
      content: 'Hello! I am your 5-Star AI Resort Concierge. You can ask me about our main attractions, water sports, and resort activities, book experiences, order in-room dining, or request housekeeping and maintenance directly.',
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
      if (loading) return; // Pause background polling while sending a prompt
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
              const hasOptimistic = prev.some((m) => m.id.startsWith('user_'));
              if (hasOptimistic) {
                return prev;
              }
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
  }, [activeConvId, roomParam, loading]);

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
    <div className="flex h-[calc(100vh-180px)] sm:h-[calc(100vh-170px)] max-w-6xl mx-auto rounded-3xl bg-white shadow-soft overflow-hidden font-sans border border-transparent">
      {/* ChatGPT-Style Sidebar */}
      <div
        className={cn(
          "transition-all duration-300 ease-in-out border-r border-gray-100 bg-gray-50 flex flex-col",
          sidebarOpen ? "w-64 sm:w-72" : "w-0 overflow-hidden border-none"
        )}
      >
        <div className="p-4 space-y-3">
          <Button
            onClick={handleNewChat}
            disabled={creatingChat}
            className="w-full bg-primary hover:bg-primary/90 text-white rounded-2xl h-11 font-semibold flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(212,175,55,0.3)] transition-transform active:scale-95"
          >
            {creatingChat ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" strokeWidth={2.5} />}
            + New Chat
          </Button>

          <div className="flex items-center justify-between text-[10px] font-bold text-gray-400 px-2 pt-2 uppercase tracking-widest">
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
                    ? "bg-white border-primary/40 text-gray-900 shadow-sm font-semibold"
                    : "border-transparent text-gray-500 hover:bg-gray-200/60 font-medium"
                )}
              >
                <MessageSquare className={cn("h-4 w-4 shrink-0 mt-0.5", activeConvId === c.id ? "text-primary" : "text-gray-400")} strokeWidth={2} />
                <div className="flex-1 overflow-hidden">
                  <div className="truncate font-bold text-gray-900">{c.title}</div>
                  <div className="truncate text-[10px] text-gray-400 mt-0.5">{c.lastMessage}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Main Window */}
      <div className="flex-1 flex flex-col h-full bg-white min-w-0">
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-white/70 backdrop-blur z-10">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="h-9 w-9 rounded-xl text-gray-500 hover:bg-gray-100"
            >
              {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            </Button>

            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#111111] to-[#2a241c] flex items-center justify-center text-primary shadow-sm border border-primary/20">
              <Sparkles className="h-5 w-5" strokeWidth={1.5} />
            </div>

            <div>
              <h2 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                Digital Concierge
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              </h2>
              <p className="text-[10px] font-medium text-gray-500 uppercase tracking-widest mt-0.5">
                Always at your service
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
            const isUser = String(msg.role || '').toUpperCase() === 'USER';
            return (

              <div
                key={msg.id}
                className={cn('flex gap-3 max-w-[85%] sm:max-w-[80%]', isUser ? 'ml-auto flex-row-reverse' : 'mr-auto')}
              >
                <div
                  className={cn(
                    'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm border border-transparent',
                    isUser ? 'bg-[#111111] text-white' : 'bg-primary/10 text-primary border-primary/20'
                  )}
                >
                  {isUser ? <User className="h-4 w-4" strokeWidth={2} /> : <Bot className="h-4 w-4" strokeWidth={1.5} />}
                </div>

                <div
                  className={cn(
                    'rounded-3xl p-4 text-xs sm:text-sm font-medium leading-relaxed shadow-soft border',
                    isUser
                      ? 'bg-[#111111] text-white rounded-tr-none border-transparent'
                      : 'bg-[#F2EFE9] text-gray-900 rounded-tl-none border-transparent'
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
                                className="flex items-center gap-2 p-3 rounded-2xl bg-white border border-gray-100 text-xs text-gray-700 font-mono shadow-sm mt-2"
                              >
                                {getToolIcon(tc.name)}
                                <span className="font-bold text-gray-900 font-sans text-[11px]">
                                  {tc.name.replace(/_/g, ' ').toUpperCase()}
                                </span>
                                <span className={cn("text-[10px] ml-auto px-2.5 py-1 rounded-md font-sans font-bold uppercase tracking-wider", badgeStyle.replace('bg-emerald-50', 'bg-primary/20 text-primary').replace('bg-sky-100', 'bg-[#FFE8CC] text-[#D97706]').replace('bg-amber-100', 'bg-[#F2EFE9] text-gray-600'))}>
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
              <div className="flex gap-3 mr-auto max-w-[80%] items-center text-xs text-gray-400 font-medium">
                <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <Bot className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <div className="flex items-center gap-2 px-4 py-3 rounded-3xl rounded-tl-none bg-[#F2EFE9] shadow-soft">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" strokeWidth={2} />
                  <span className="text-gray-600">Concierge is thinking...</span>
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
        <div className="px-4 py-3 overflow-x-auto flex items-center gap-2 border-t border-gray-100 bg-white no-scrollbar">
          <button
            onClick={() => setIsDiningModalOpen(true)}
            className="px-4 py-2 rounded-full text-xs font-bold bg-primary hover:bg-primary/90 text-white shadow-sm flex items-center gap-1.5 shrink-0 transition-transform active:scale-95"
          >
            <UtensilsCrossed className="h-3.5 w-3.5" strokeWidth={2} />
            🍽️ Browse Menu
          </button>
          <button
            onClick={() => setIsTransportModalOpen(true)}
            className="px-4 py-2 rounded-full text-xs font-bold bg-gray-900 hover:bg-gray-800 text-white shadow-sm flex items-center gap-1.5 shrink-0 transition-transform active:scale-95"
          >
            🚗 Travel Desk
          </button>
          {QUICK_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="px-4 py-2 rounded-full text-xs font-medium bg-[#F2EFE9] text-gray-700 hover:bg-[#EBE7DF] hover:text-gray-900 whitespace-nowrap transition-colors shrink-0"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <div className="p-4 border-t border-gray-100 bg-white">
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
              placeholder="Ask for towels, room service, dining hours..."
              disabled={loading}
              className="flex-1 rounded-2xl h-12 border-none bg-[#F2EFE9] text-sm px-4 focus-visible:ring-primary/50 text-gray-900 placeholder:text-gray-500 font-medium"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-2xl h-12 w-12 p-0 bg-primary hover:bg-primary/90 text-white shrink-0 shadow-[0_4px_14px_rgba(212,175,55,0.3)] transition-transform active:scale-95"
            >
              <Send className="h-5 w-5" strokeWidth={2} />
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
