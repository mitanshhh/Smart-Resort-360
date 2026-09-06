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
  ArrowDown,
  Menu,
  MoreVertical
} from 'lucide-react';
import Link from 'next/link';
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
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false);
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
    <div className="flex flex-col sm:flex-row w-full h-[100dvh] bg-[#0A0A0A] overflow-hidden font-sans border-none">
      
      {/* Universal Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-[100] flex">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
          />
          {/* Sidebar Content */}
          <div className="relative w-[280px] h-full bg-[#111111] border-r border-[#222] shadow-2xl flex flex-col transform transition-transform duration-300 ease-out">
            <div className="p-6 pb-4">
              <Link href={`/guest${roomParam ? `?room=${roomParam}` : ''}`} className="block mb-8 w-max">
                <img src="/grand-paradise-logo.png" alt="Grand Paradise Resort Logo" className="w-14 h-14 object-contain drop-shadow-md" />
              </Link>
              <Button onClick={() => { handleNewChat(); setMobileSidebarOpen(false); }} disabled={creatingChat} className="w-full bg-transparent border border-[#333] hover:bg-[#222] text-[#F2EFE9] rounded-xl h-12 font-medium flex items-center justify-start px-4 gap-3">
                {creatingChat ? <Loader2 className="h-4 w-4 animate-spin text-[#C89B3C]" /> : <Plus className="h-4 w-4 text-[#C89B3C]" />} 
                New Chat
              </Button>
            </div>
            <div className="px-6 py-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
              Chat History
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1">
              {conversations.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-600">No saved chats yet</div>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => { selectConversation(c.id); setMobileSidebarOpen(false); }}
                    className={cn(
                      "w-full text-left p-3 rounded-xl transition-all text-xs flex items-start gap-2.5 group",
                      activeConvId === c.id
                        ? "bg-[#222] text-[#F2EFE9] font-semibold"
                        : "text-gray-400 hover:bg-[#1A1A1A] hover:text-gray-300 font-medium"
                    )}
                  >
                    <MessageSquare className={cn("h-4 w-4 shrink-0 mt-0.5", activeConvId === c.id ? "text-[#C89B3C]" : "text-gray-500")} strokeWidth={2} />
                    <div className="flex-1 overflow-hidden">
                      <div className="truncate">{c.title}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Window */}
      <div className="flex-1 flex flex-col h-full bg-[#0A0A0A] min-w-0 mx-auto w-full">
        
        {/* Universal Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#0A0A0A] border-b border-[#1A1A1A] z-20 shrink-0">
          <button onClick={() => setMobileSidebarOpen(true)} className="p-2 -ml-2 text-gray-400 hover:text-white transition-colors">
            <Menu className="w-6 h-6" strokeWidth={1.5} />
          </button>
          
          <div className="text-center flex flex-col items-center">
            <h1 className="text-[17px] sm:text-xl font-serif text-[#F2EFE9] tracking-wide leading-none">AI Concierge</h1>
            <div className="flex items-center gap-1.5 mt-1 sm:mt-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[9px] uppercase tracking-[0.15em] text-gray-400 font-bold leading-none mt-[1px]">Online</span>
            </div>
          </div>
          
          <div className="w-10"></div>
        </div>

        {/* Message Feed */}
        <div
          ref={chatContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 relative max-w-4xl w-full mx-auto dark-scrollbar"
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
                    'w-8 h-8 rounded-xl items-center justify-center shrink-0 shadow-sm border border-transparent',
                    isUser ? 'hidden' : 'flex bg-[#181818] text-[#C89B3C] border-[#303030]'
                  )}
                >
                  {isUser ? null : <Bot className="h-4 w-4" strokeWidth={1.5} />}
                </div>

                <div
                  className={cn(
                    'rounded-[20px] p-3.5 sm:p-4 text-[14.5px] sm:text-sm font-medium leading-[1.5] sm:leading-relaxed shadow-soft border',
                    isUser
                      ? 'bg-[#302B35] text-[#FDFBF7] rounded-br-sm border-transparent'
                      : 'bg-[#181818] text-[#F2EFE9] rounded-tl-sm border-[#303030]'
                  )}
                >
                  <FormattedMessage content={msg.content} />

                  {/* Tool calls display (Only for work order tools and status checks, not info lookups) */}
                  {(() => {
                    const infoTools = new Set(['get_resort_info', 'get_resort_information', 'get_room_information', 'get_available_services', 'get_dining_menu']);
                    const validWorkTools = (msg.toolCalls || []).filter((tc: any) => !infoTools.has(tc.name));
                    if (validWorkTools.length === 0) return null;

                    return (
                      <div className="mt-3 pt-3 border-t border-[#303030] space-y-2">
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
                                className="flex items-center gap-2 p-3 rounded-2xl bg-[#0A0A0A] border border-[#303030] text-xs text-[#E5E1D8] font-mono shadow-sm mt-2"
                              >
                                {getToolIcon(tc.name)}
                                <span className="font-bold text-[#E5E1D8] font-sans text-[11px]">
                                  {tc.name.replace(/_/g, ' ').toUpperCase()}
                                </span>
                                <span className={cn("text-[10px] ml-auto px-2.5 py-1 rounded-md font-sans font-bold uppercase tracking-wider", badgeStyle.replace('bg-emerald-50', 'bg-primary/20 text-primary').replace('bg-sky-100', 'bg-[#302B35] text-[#B594C6]').replace('bg-amber-100', 'bg-[#303030] text-[#E5E1D8]'))}>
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
                <div className="w-8 h-8 rounded-xl bg-[#181818] border border-[#303030] flex items-center justify-center text-[#C89B3C]">
                  <Bot className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <div className="flex items-center gap-2 px-4 py-3 rounded-3xl rounded-bl-sm bg-[#181818] border border-[#303030] shadow-soft">
                  <Loader2 className="h-4 w-4 animate-spin text-[#C89B3C]" strokeWidth={2} />
                  <span className="text-[#F2EFE9]">Concierge is thinking...</span>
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
        <div className="px-4 py-3 overflow-x-auto flex flex-nowrap items-center justify-start gap-2 border-t border-[#1A1A1A] bg-[#0A0A0A] shrink-0 max-w-4xl mx-auto w-full dark-scrollbar">
          <button
            onClick={() => setIsDiningModalOpen(true)}
            className="px-4 py-2 rounded-full text-[13px] sm:text-sm font-bold bg-[#1A1A1A] text-[#C89B3C] border border-[#333] shadow-sm flex items-center gap-1.5 shrink-0 transition-transform active:scale-95"
          >
            <UtensilsCrossed className="h-3.5 w-3.5" strokeWidth={2} />
            🍽️ Browse Menu
          </button>
          <button
            onClick={() => setIsTransportModalOpen(true)}
            className="px-4 py-2 rounded-full text-[13px] sm:text-sm font-bold bg-[#1A1A1A] text-[#C89B3C] border border-[#333] shadow-sm flex items-center gap-1.5 shrink-0 transition-transform active:scale-95"
          >
            🚗 Travel Desk
          </button>
          {QUICK_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="px-4 py-2 rounded-full text-[13px] sm:text-sm font-medium bg-[#181818] text-[#F2EFE9] border border-[#303030] hover:bg-[#2A2A2A] whitespace-nowrap transition-colors shrink-0"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <div className="p-3 sm:p-4 pb-6 sm:pb-6 border-t border-[#1A1A1A] bg-[#0A0A0A] shrink-0 w-full">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 relative max-w-4xl mx-auto w-full"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              disabled={loading}
              className="flex-1 rounded-[24px] h-14 border border-[#222] bg-[#141414] text-[15px] px-5 focus-visible:ring-1 focus-visible:ring-[#C89B3C]/50 text-[#F2EFE9] placeholder:text-gray-500 font-medium pr-14"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="absolute right-1.5 rounded-full h-11 w-11 p-0 bg-[#C89B3C] hover:bg-[#B8860B] text-white shrink-0 transition-transform active:scale-95"
            >
              <Send className="h-5 w-5 ml-0.5" strokeWidth={2.5} />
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
