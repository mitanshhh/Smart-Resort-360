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
  ArrowLeft,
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
      const roomQ = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';
      const res = await fetch(`/api/chat/conversations${roomQ}`);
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
  }, [roomParam, activeConvId]);

  React.useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Real-time polling for messages & requests (paused when tab hidden)
  React.useEffect(() => {
    let isMounted = true;
    const fetchPoll = async () => {
      if (loading || (typeof document !== 'undefined' && document.hidden)) return; // Pause background polling while sending or hidden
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
    const interval = setInterval(fetchPoll, 6000);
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
      const roomQ = roomParam ? `?roomCode=${encodeURIComponent(roomParam)}` : '';
      const res = await fetch(`/api/chat/conversations${roomQ}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New Chat', roomCode: roomParam }),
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
      const roomQ = roomParam ? `&roomCode=${encodeURIComponent(roomParam)}` : '';
      const res = await fetch(`/api/chat?conversationId=${convId}${roomQ}`);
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
        let aiContent = (data.data.message.content || '').trim();
        const toolCalls: any[] = data.data.message.toolCalls || [];

        // If Groq returned no text but executed tools, build content from tool results
        if (!aiContent && toolCalls.length > 0) {
          if (toolCalls.length > 1) {
            aiContent = "I've dispatched your requests. You can check their status below.";
          } else {
            const resultTexts = toolCalls
              .filter((tc: any) => tc.result)
              .map((tc: any) => tc.result as string);
            aiContent = resultTexts.join('\n\n');
          }
        }

        // Final fallback only when truly nothing came back
        if (!aiContent) {
          aiContent = 'I am happy to assist you. Please let me know how I can help!';
        }

        setMessages((prev) => [
          ...prev,
          {
            id: data.data.message.id || `asst_${Date.now()}`,
            role: 'ASSISTANT',
            content: aiContent,
            toolCalls: toolCalls,
            toolResults: toolCalls,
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
    if (toolName.includes('transport')) return <span className="text-base leading-none">🚗</span>;
    if (toolName.includes('spa')) return <span className="text-base leading-none">💆</span>;
    if (toolName.includes('reception')) return <PhoneCall className="h-4 w-4 text-cyan-500" />;
    if (toolName.includes('book_resort')) return <span className="text-base leading-none">🎉</span>;
    return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  };

  const getToolLabel = (toolName: string) => {
    if (toolName === 'create_housekeeping_request') return '🛎️ Housekeeping Request';
    if (toolName === 'create_maintenance_request') return '🔧 Maintenance Request';
    if (toolName === 'create_room_service_request') return '🍽️ Room Service / Dining';
    if (toolName === 'create_transport_request') return '🚗 Transport Request';
    if (toolName === 'create_spa_booking') return '💆 Spa Booking';
    if (toolName === 'contact_reception') return '📞 Front Desk Alert';
    if (toolName === 'book_resort_feature') return '🎉 Activity Booking';
    return toolName.replace(/_/g, ' ');
  };

  const getStatusStyle = (status: string) => {
    if (status === 'IN_PROGRESS' || status === 'ACCEPTED') return 'bg-sky-100 text-sky-800 border-sky-200';
    if (status === 'COMPLETED') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (status === 'CANCELLED') return 'bg-red-100 text-red-700 border-red-200';
    return 'bg-amber-100 text-amber-800 border-amber-200'; // PENDING
  };

  const getStatusLabel = (status: string) => {
    if (status === 'ACCEPTED') return 'Accepted ✓';
    if (status === 'IN_PROGRESS') return 'In Progress...';
    if (status === 'COMPLETED') return 'Completed ✅';
    if (status === 'CANCELLED') return 'Cancelled';
    return 'Pending...';
  };

  const getTargetType = (toolName: string) => {
    if (toolName === 'create_housekeeping_request') return 'HOUSEKEEPING';
    if (toolName === 'create_maintenance_request') return 'MAINTENANCE';
    if (toolName === 'create_room_service_request') return 'ROOM_SERVICE';
    if (toolName === 'create_transport_request') return 'TRANSPORTATION';
    if (toolName === 'create_spa_booking') return 'SPA_WELLNESS';
    if (toolName === 'contact_reception') return 'RECEPTION';
    return null;
  };

  return (
    <div className="flex flex-col sm:flex-row w-full h-[100dvh] bg-[#FDFBF7] overflow-hidden font-sans border-none">
      
      {/* Universal Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-[100] flex">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
          />
          {/* Sidebar Content */}
          <div className="relative w-[280px] h-full bg-[#FDFBF7] border-r border-[#E5E1D8] shadow-2xl flex flex-col transform transition-transform duration-300 ease-out">
            <div className="p-6 pb-4">
              <Link href={`/guest${roomParam ? `?room=${roomParam}` : ''}`} className="block mb-6 w-max">
                <img src="/grand-paradise-logo.png" alt="Grand Paradise Resort Logo" className="w-12 h-12 object-contain drop-shadow-sm" />
              </Link>
              <Button onClick={() => { handleNewChat(); setMobileSidebarOpen(false); }} disabled={creatingChat} className="w-full bg-white border border-[#E5E1D8] hover:bg-[#F4F1EA] text-[#14213D] rounded-xl h-11 font-bold shadow-xs flex items-center justify-start px-4 gap-2.5">
                {creatingChat ? <Loader2 className="h-4 w-4 animate-spin text-[#C89B3C]" /> : <Plus className="h-4 w-4 text-[#C89B3C]" />} 
                New Chat
              </Button>
            </div>
            <div className="px-6 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Chat History
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1">
              {conversations.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-500 font-medium">No saved chats yet</div>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => { selectConversation(c.id); setMobileSidebarOpen(false); }}
                    className={cn(
                      "w-full text-left p-3 rounded-xl transition-all text-xs flex items-start gap-2.5 group",
                      activeConvId === c.id
                        ? "bg-[#C89B3C]/15 border border-[#C89B3C]/40 text-[#14213D] font-bold"
                        : "text-gray-600 hover:bg-[#F4F1EA] hover:text-[#14213D] font-medium"
                    )}
                  >
                    <MessageSquare className={cn("h-4 w-4 shrink-0 mt-0.5", activeConvId === c.id ? "text-[#C89B3C]" : "text-gray-400")} strokeWidth={2} />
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
      <div className="flex-1 flex flex-col h-full bg-[#FDFBF7] min-w-0 mx-auto w-full">
        
        {/* Universal Header with Navigation */}
        <div className="flex items-center justify-between px-3 sm:px-6 py-3 bg-white border-b border-[#E5E1D8] z-20 shrink-0 shadow-xs">
          <div className="flex items-center gap-1">
            <Link 
              href={`/guest${roomParam ? `?room=${encodeURIComponent(roomParam)}` : ''}`}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-[#FAF8F5] text-[#14213D] transition-colors text-xs font-bold border border-transparent hover:border-[#E5E1D8]"
              title="Return to Guest Portal"
            >
              <ArrowLeft className="w-4 h-4 text-[#C89B3C]" strokeWidth={2.5} />
              <span className="hidden sm:inline">Back to Portal</span>
            </Link>
            
            <button 
              onClick={() => setMobileSidebarOpen(true)} 
              className="p-1.5 text-gray-500 hover:text-[#14213D] hover:bg-[#FAF8F5] rounded-full transition-colors"
              title="Chat History"
            >
              <Menu className="w-5 h-5" strokeWidth={2} />
            </button>
          </div>
          
          <div className="text-center flex flex-col items-center">
            <h1 className="text-[16px] sm:text-lg font-serif font-bold text-[#14213D] tracking-wide leading-none">AI Concierge</h1>
            <div className="flex items-center gap-1.5 mt-1">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[9px] uppercase tracking-[0.15em] text-gray-400 font-bold leading-none">24/7 Resort Bot</span>
            </div>
          </div>
          
          <div className="w-16 sm:w-24 flex justify-end">
            <Link href={`/guest${roomParam ? `?room=${encodeURIComponent(roomParam)}` : ''}`}>
              <img src="/grand-paradise-logo.png" alt="Resort Logo" className="w-7 h-7 object-contain opacity-80 hover:opacity-100 transition-opacity" />
            </Link>
          </div>
        </div>

        {/* Message Feed */}
        <div
          ref={chatContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 relative max-w-4xl w-full mx-auto"
        >
          {messages.map((msg) => {
            const isUser = String(msg.role || '').toUpperCase() === 'USER';
            return (
              <div
                key={msg.id}
                className={cn('flex gap-3 max-w-[88%] sm:max-w-[80%]', isUser ? 'ml-auto flex-row-reverse' : 'mr-auto')}
              >
                <div
                  className={cn(
                    'w-8 h-8 rounded-xl items-center justify-center shrink-0 shadow-xs border',
                    isUser ? 'hidden' : 'flex bg-white text-[#C89B3C] border-[#E5E1D8]'
                  )}
                >
                  {isUser ? null : <Bot className="h-4 w-4" strokeWidth={1.5} />}
                </div>

                <div
                  className={cn(
                    'rounded-[20px] p-3.5 sm:p-4 text-[14.5px] sm:text-sm font-medium leading-relaxed shadow-sm border min-w-0 break-words overflow-hidden',
                    isUser
                      ? 'bg-[#14213D] text-white rounded-br-xs border-transparent'
                      : 'bg-white text-[#1C1C1E] rounded-tl-xs border-[#E5E1D8]'
                  )}
                >
                  <FormattedMessage content={msg.content} isUser={isUser} />

                  {/* Tool calls display — one card per service action */}
                  {(() => {
                    const isActionWorkTool = (name: string) => {
                      if (!name) return false;
                      return name.startsWith('create_') || name === 'contact_reception' || name === 'book_resort_feature';
                    };
                    const validWorkTools = (msg.toolCalls || []).filter((tc: any) => isActionWorkTool(tc.name));
                    if (validWorkTools.length === 0) return null;

                    return (
                      <div className="mt-2.5 pt-2.5 border-t border-[#E5E1D8] space-y-2 w-full overflow-hidden">
                        {validWorkTools.length > 1 && (
                          <div className="text-[9px] sm:text-[10px] uppercase tracking-widest font-bold text-[#C89B3C] mb-1">
                            {validWorkTools.length} Service Requests Dispatched
                          </div>
                        )}
                        {validWorkTools.map((tc: any, idx: number) => {
                          const targetType = getTargetType(tc.name);
                          const toolResult = (msg.toolResults || []).find((tr: any) => tr.name === tc.name);
                          const requestId = toolResult?.requestId;

                          const matchedReq = requestId
                            ? activeRequests.find(r => r.id === requestId)
                            : (targetType
                              ? activeRequests
                                  .filter(r => r.type === targetType)
                                  .sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())[0]
                              : null);

                          const status: string = matchedReq?.status || 'PENDING';

                          return (
                            <div
                              key={`${tc.name}-${idx}`}
                              className="flex items-center gap-2 px-2.5 py-2 sm:px-3 sm:py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5E1D8] shadow-xs w-full min-w-0"
                            >
                              <div className="shrink-0 scale-90 sm:scale-100">{getToolIcon(tc.name)}</div>
                              <div className="flex-1 min-w-0">
                                <div className="text-[10px] sm:text-[11px] font-bold text-[#14213D] leading-tight truncate">
                                  {getToolLabel(tc.name)}
                                </div>
                                {matchedReq?.description && (
                                  <div className="text-[9px] sm:text-[10px] text-gray-500 truncate mt-0.5">
                                    {matchedReq.description}
                                  </div>
                                )}
                              </div>
                              <span
                                className={`shrink-0 text-[8px] sm:text-[9px] px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-md font-bold uppercase tracking-wider border transition-colors ${getStatusStyle(status)}`}
                              >
                                {getStatusLabel(status)}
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
            <div className="flex gap-3 mr-auto max-w-[80%] items-center text-xs text-gray-500 font-medium">
              <div className="w-8 h-8 rounded-xl bg-white border border-[#E5E1D8] flex items-center justify-center text-[#C89B3C] shadow-xs">
                <Bot className="h-4 w-4" strokeWidth={1.5} />
              </div>
              <div className="flex items-center gap-2 px-4 py-3 rounded-2xl rounded-bl-xs bg-white border border-[#E5E1D8] shadow-xs text-[#14213D]">
                <Loader2 className="h-4 w-4 animate-spin text-[#C89B3C]" strokeWidth={2} />
                <span>Concierge is thinking...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />

          {/* Floating Jump to Latest Button */}
          {isUserScrolledUp && (
            <button
              onClick={() => scrollToBottom(true)}
              className="sticky bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-[#14213D] hover:bg-[#1E2E52] text-white text-xs font-bold shadow-lg flex items-center gap-1.5 transition-all animate-bounce border border-[#C89B3C]/30"
            >
              <ArrowDown className="h-3.5 w-3.5 text-[#C89B3C]" />
              <span>Jump to latest</span>
            </button>
          )}
        </div>

        {/* Quick Prompts Bar & Interactive Modals Buttons */}
        <div className="px-4 py-2.5 overflow-x-auto flex flex-nowrap items-center justify-start gap-2 border-t border-[#E5E1D8] bg-white shrink-0 max-w-4xl mx-auto w-full scrollbar-none">
          <button
            onClick={() => setIsDiningModalOpen(true)}
            className="px-3.5 py-1.5 rounded-full text-[12.5px] font-bold bg-[#FAF8F5] text-[#C89B3C] border border-[#C89B3C]/40 hover:bg-[#C89B3C]/10 shadow-xs flex items-center gap-1.5 shrink-0 transition-transform active:scale-95"
          >
            <UtensilsCrossed className="h-3.5 w-3.5" strokeWidth={2} />
            🍽️ Browse Menu
          </button>
          <button
            onClick={() => setIsTransportModalOpen(true)}
            className="px-3.5 py-1.5 rounded-full text-[12.5px] font-bold bg-[#FAF8F5] text-[#C89B3C] border border-[#C89B3C]/40 hover:bg-[#C89B3C]/10 shadow-xs flex items-center gap-1.5 shrink-0 transition-transform active:scale-95"
          >
            🚗 Travel Desk
          </button>
          {QUICK_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium bg-[#FAF8F5] text-[#14213D] border border-[#E5E1D8] hover:bg-[#F4F1EA] whitespace-nowrap transition-colors shrink-0 shadow-xs"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <div className="p-3 sm:p-4 pb-4 sm:pb-5 border-t border-[#E5E1D8] bg-white shrink-0 w-full shadow-xs">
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
              placeholder="Ask anything or request resort services..."
              disabled={loading}
              className="flex-1 rounded-[24px] h-13 border border-[#E5E1D8] bg-[#FAF8F5] text-[14.5px] px-5 focus-visible:ring-1 focus-visible:ring-[#C89B3C] text-[#14213D] placeholder:text-gray-400 font-medium pr-14 shadow-xs"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="absolute right-1.5 rounded-full h-10 w-10 p-0 bg-[#C89B3C] hover:bg-[#B8860B] text-white shrink-0 transition-transform active:scale-95 shadow-sm"
            >
              <Send className="h-4.5 w-4.5 ml-0.5" strokeWidth={2.5} />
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
