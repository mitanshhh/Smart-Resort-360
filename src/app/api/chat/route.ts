import { NextRequest, NextResponse } from 'next/server';
import { validateGuestSession } from '@/lib/session/session';
import { chatMessageSchema, validate, errorResponse, successResponse } from '@/lib/validation/schemas';
import { getAIProvider } from '@/lib/ai/factory';
import { TOOL_DEFINITIONS, AIContext } from '@/lib/ai/types';
import { memoryStore, persistStore } from '@/lib/db/store';
import { prisma } from '@/lib/db/prisma';

export async function POST(request: NextRequest) {
  const context = await validateGuestSession();
  if (!context) {
    return NextResponse.json(
      errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401),
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const validation = validate(chatMessageSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'Invalid chat parameters', { issues: validation.errors }, 400),
        { status: 400 }
      );
    }

    const { message, stream, conversationId: requestedConvId } = validation.data;

    // Get or create conversation
    let convId = requestedConvId;
    if (!convId) {
      const existingConv = memoryStore.conversations.find(c => c.stayId === context.stay.id);
      if (existingConv) {
        convId = existingConv.id;
      } else {
        convId = `conv_${Date.now()}`;
        const activeSession = memoryStore.sessions.find(s => s.stayId === context.stay.id && s.status === 'ACTIVE');
        memoryStore.conversations.unshift({
          id: convId,
          sessionId: activeSession?.id || `sess_${context.stay.id}`,
          stayId: context.stay.id,
          title: 'Concierge Chat',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    }

    // Append user message
    const userMsgId = `msg_${Date.now()}`;
    const nowIso = new Date().toISOString();
    memoryStore.messages.push({
      id: userMsgId,
      conversationId: convId,
      role: 'USER',
      content: message,
      createdAt: nowIso,
    });

    const aiContext: AIContext = {
      stayId: context.stay.id,
      roomNumber: context.room.number,
      guestName: `${context.guest.firstName} ${context.guest.lastName}`,
      checkOutDate: context.stay.checkOutAt ? new Date(context.stay.checkOutAt) : new Date(Date.now() + 86400000 * 3),
      resortInfo: {
        name: memoryStore.settings.resort_name || 'Grand Paradise Resort',
        address: memoryStore.settings.resort_address || '123 Paradise Beach',
        phone: memoryStore.settings.resort_phone || '+1-800-PARADISE',
        email: memoryStore.settings.resort_email || 'concierge@paradiseresort.com',
        wifi: {
          ssid: memoryStore.settings.wifi_ssid || 'Paradise_Guest',
          password: memoryStore.settings.wifi_password || 'paradise2024',
        },
        dining: [
          { name: 'Azure Beach Grill', type: 'Casual Dining', hours: '12:00 PM - 10:00 PM', description: 'Fresh seafood, steaks, and cocktails right on the sand' },
          { name: 'The Palm Pavilion', type: 'Fine Dining', hours: '6:00 PM - 11:00 PM', description: 'Gourmet international cuisine and sommelier selection' },
          { name: 'Sunrise Café & Bakery', type: 'Breakfast & Café', hours: '6:30 AM - 3:00 PM', description: 'Artisanal coffee, pastries, and buffet breakfast' },
        ],
        amenities: [
          { name: 'Infinity Pool', hours: '7:00 AM - 10:00 PM', description: 'Heated oceanfront infinity pool with poolside bar' },
          { name: 'Fitness Center', hours: '24/7', description: 'State-of-the-art cardio and weight training equipment' },
          { name: 'Private Beach Cabanas', hours: '8:00 AM - 8:00 PM', description: 'Reserved cabanas with food and beverage service' },
        ],
        activities: [
          { name: 'Sunset Catamaran Cruise', schedule: 'Daily at 5:00 PM', description: '2-hour champagne sailing cruise around the bay' },
          { name: 'Morning Yoga on the Beach', schedule: 'Mon, Wed, Fri at 7:30 AM', description: 'Complimentary guided beach yoga session' },
          { name: 'Scuba & Snorkeling Tour', schedule: 'Daily at 10:00 AM', description: 'Guided reef exploration with certified instructors' },
        ],
        spa: [
          { name: 'Serenity Spa', hours: '9:00 AM - 8:00 PM', description: 'Massages, facials, hydrotherapy, and holistic treatments' },
        ],
        policies: [
          { title: 'Check-in / Check-out', description: 'Check-in is at 3:00 PM. Check-out is at 11:00 AM.' },
          { title: 'Quiet Hours', description: '10:00 PM to 7:00 AM in all guest corridors and villas.' },
        ],
        emergencyContacts: [
          { name: 'Resort Security & Front Desk', phone: 'Dial 0 from room phone or call +1-800-PARADISE', type: 'INTERNAL' },
          { name: 'Medical Emergency', phone: '911', type: 'EXTERNAL' },
        ],
      },
    };

    const aiProvider = getAIProvider();

    // Helper to execute tools
    const executeToolAction = async (toolName: string, args: any) => {
      if (toolName === 'create_housekeeping_request') {
        const reqId = `req_${Date.now()}`;
        const newReq = {
          id: reqId,
          stayId: context.stay.id,
          roomId: context.room.id,
          guestId: context.guest.id,
          type: 'HOUSEKEEPING' as const,
          description: args.description || 'Housekeeping requested via AI Concierge',
          priority: args.priority || 'NORMAL',
          status: 'PENDING' as const,
          source: 'ai_chat',
          createdAt: new Date().toISOString(),
        };
        memoryStore.requests.unshift(newReq);
        persistStore();
        try {
          await prisma.serviceRequest.create({
            data: {
              id: reqId,
              stayId: context.stay.id,
              roomId: context.room.id,
              guestId: context.guest.id,
              type: 'HOUSEKEEPING',
              description: newReq.description,
              priority: newReq.priority as any,
              status: 'PENDING',
              source: 'ai_chat',
            }
          });
        } catch {}
        return { success: true, requestId: reqId, message: 'Housekeeping request dispatched to staff' };
      }

      if (toolName === 'create_maintenance_request') {
        const reqId = `req_${Date.now()}`;
        const newReq = {
          id: reqId,
          stayId: context.stay.id,
          roomId: context.room.id,
          guestId: context.guest.id,
          type: 'MAINTENANCE' as const,
          description: args.description || 'Maintenance requested via AI Concierge',
          priority: args.priority || 'HIGH',
          status: 'PENDING' as const,
          source: 'ai_chat',
          createdAt: new Date().toISOString(),
        };
        memoryStore.requests.unshift(newReq);
        persistStore();
        return { success: true, requestId: reqId, message: 'Maintenance ticket created' };
      }

      if (toolName === 'create_room_service_request') {
        const reqId = `req_${Date.now()}`;
        const itemsDesc = args.items ? args.items.map((i: any) => `${i.quantity}x ${i.name}`).join(', ') : 'Room Service order';
        const newReq = {
          id: reqId,
          stayId: context.stay.id,
          roomId: context.room.id,
          guestId: context.guest.id,
          type: 'ROOM_SERVICE' as const,
          description: itemsDesc,
          priority: 'NORMAL' as const,
          status: 'PENDING' as const,
          source: 'ai_chat',
          createdAt: new Date().toISOString(),
        };
        memoryStore.requests.unshift(newReq);
        persistStore();
        return { success: true, requestId: reqId, message: 'Room service order submitted to restaurant' };
      }

      if (toolName === 'contact_reception') {
        const reqId = `req_${Date.now()}`;
        const newReq = {
          id: reqId,
          stayId: context.stay.id,
          roomId: context.room.id,
          guestId: context.guest.id,
          type: 'RECEPTION' as const,
          description: args.message || 'Guest message to Front Desk',
          priority: args.urgent ? 'URGENT' as const : 'NORMAL' as const,
          status: 'PENDING' as const,
          source: 'ai_chat',
          createdAt: new Date().toISOString(),
        };
        memoryStore.requests.unshift(newReq);
        persistStore();
        return { success: true, requestId: reqId, message: 'Message delivered to Front Desk' };
      }

      if (toolName === 'get_service_request_status') {
        const latest = memoryStore.requests.find(r => r.stayId === context.stay.id);
        if (!latest) return { message: 'No active service requests found.' };
        return { requestId: latest.id, type: latest.type, description: latest.description, status: latest.status };
      }

      return { success: true, info: 'Request processed' };
    };

    if (stream) {
      // SSE Stream response
      const encoder = new TextEncoder();
      const customReadable = new ReadableStream({
        async start(controller) {
          try {
            const streamIterator = aiProvider.streamChat(
              [{ role: 'user', content: message }],
              TOOL_DEFINITIONS,
              aiContext
            );

            let accumulatedContent = '';
            let toolCallsToExecute: any[] = [];

            for await (const chunk of streamIterator) {
              if (chunk.type === 'content' && chunk.content) {
                accumulatedContent += chunk.content;
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ type: 'content', content: chunk.content })}\n\n`)
                );
              } else if (chunk.type === 'tool_call' && chunk.toolCall) {
                toolCallsToExecute.push(chunk.toolCall);
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ type: 'tool_call', toolCall: chunk.toolCall })}\n\n`)
                );
                const toolResult = await executeToolAction(chunk.toolCall.name, chunk.toolCall.arguments);
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ type: 'tool_result', toolResult: { name: chunk.toolCall.name, result: toolResult } })}\n\n`)
                );
              }
            }

            const asstMsgId = `msg_${Date.now()}`;
            memoryStore.messages.push({
              id: asstMsgId,
              conversationId: convId!,
              role: 'ASSISTANT',
              content: accumulatedContent,
              toolCalls: toolCallsToExecute.length > 0 ? toolCallsToExecute : undefined,
              createdAt: new Date().toISOString(),
            });

            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'done', conversationId: convId, messageId: asstMsgId })}\n\n`)
            );
            controller.close();
          } catch (err: any) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'error', error: err.message })}\n\n`)
            );
            controller.close();
          }
        },
      });

      return new Response(customReadable, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
      });
    }

    // Non-streaming response
    const aiResponse = await aiProvider.chat(
      [{ role: 'user', content: message }],
      TOOL_DEFINITIONS,
      aiContext
    );

    let toolResults: any[] = [];
    if (aiResponse.toolCalls && aiResponse.toolCalls.length > 0) {
      for (const tc of aiResponse.toolCalls) {
        const result = await executeToolAction(tc.name, tc.arguments);
        toolResults.push({ name: tc.name, result });
      }
    }

    const asstMsgId = `msg_${Date.now()}`;
    memoryStore.messages.push({
      id: asstMsgId,
      conversationId: convId,
      role: 'ASSISTANT',
      content: aiResponse.content,
      toolCalls: aiResponse.toolCalls,
      toolResults: toolResults.length > 0 ? toolResults : undefined,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      successResponse({
        conversationId: convId,
        message: {
          id: asstMsgId,
          role: 'ASSISTANT',
          content: aiResponse.content,
          toolCalls: aiResponse.toolCalls,
          toolResults: toolResults.length > 0 ? toolResults : undefined,
        },
      })
    );
  } catch (error: any) {
    console.error('Chat API Error:', error);
    return NextResponse.json(
      errorResponse('INTERNAL_ERROR', error.message || 'Failed to process chat message', undefined, 500),
      { status: 500 }
    );
  }
}
