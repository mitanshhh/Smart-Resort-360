import { Router, Request, Response } from 'express';
import { validateGuestSession, getSessionTokenFromReq } from '@/lib/session/session';
import { chatMessageSchema, validate, errorResponse, successResponse } from '@/lib/validation/schemas';
import { getAIProvider } from '@/lib/ai/factory';
import { TOOL_DEFINITIONS, AIContext } from '@/lib/ai/types';
import { memoryStore, persistStore } from '@/lib/db/store';
import { prisma, isPrismaAvailable } from '@/lib/db/prisma';

export const chatRoutes = Router();

function extractSubDescription(userPrompt: string, department: 'HOUSEKEEPING' | 'MAINTENANCE' | 'ROOM_SERVICE' | 'RECEPTION'): string {
  const text = (userPrompt || '').trim();
  if (!text) return `${department.toLowerCase().replace('_', ' ')} request`;

  const clauses = text.split(/\b(?:and|also|plus|&|\,)\b/i).map(c => c.trim()).filter(Boolean);

  if (clauses.length > 1) {
    if (department === 'HOUSEKEEPING') {
      const match = clauses.find(c => /towel|clean|housekeeping|shampoo|soap|pillow|blanket|bed|sheet|trash|drain|room/i.test(c));
      if (match) return match.charAt(0).toUpperCase() + match.slice(1);
    }
    if (department === 'MAINTENANCE') {
      const match = clauses.find(c => /ac|air|fix|broken|tv|leak|shower|sink|toilet|door|lock|light|heater/i.test(c));
      if (match) return match.charAt(0).toUpperCase() + match.slice(1);
    }
    if (department === 'ROOM_SERVICE') {
      const match = clauses.find(c => /food|order|drink|burger|pizza|coffee|breakfast|dinner|lunch|water/i.test(c));
      if (match) return match.charAt(0).toUpperCase() + match.slice(1);
    }
    if (department === 'RECEPTION') {
      const match = clauses.find(c => /reception|front desk|bill|checkout|key|luggage|bellhop/i.test(c));
      if (match) return match.charAt(0).toUpperCase() + match.slice(1);
    }
  }

  return text.charAt(0).toUpperCase() + text.slice(1);
}

// POST /api/chat
chatRoutes.post('/', async (req: Request, res: Response) => {
  const guestToken = getSessionTokenFromReq(req);
  const context = await validateGuestSession(guestToken || undefined);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401));
  }

  try {
    const validation = validate(chatMessageSchema, req.body);
    if (!validation.success) {
      return res.status(400).json(errorResponse('VALIDATION_ERROR', 'Invalid chat parameters', { issues: validation.errors }, 400));
    }

    const { message, conversationId: requestedConvId } = validation.data;
    const convId = requestedConvId || `conv_${context.stay.id}`;

    const existingConv = memoryStore.conversations.find(c => c.id === convId || c.stayId === context.stay.id);
    if (!existingConv) {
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

    const userMsgId = `msg_${Date.now()}`;
    const nowIso = new Date().toISOString();
    memoryStore.messages.push({
      id: userMsgId,
      conversationId: convId,
      role: 'USER',
      content: message,
      createdAt: nowIso,
    });

    const activeReqs = memoryStore.requests.filter(
      r => r.stayId === context.stay.id && (r.status === 'PENDING' || r.status === 'ACCEPTED' || r.status === 'IN_PROGRESS')
    );

    const aiContext: AIContext = {
      stayId: context.stay.id,
      roomNumber: context.room.number,
      guestName: `${context.guest.firstName} ${context.guest.lastName}`,
      checkOutDate: context.stay.checkOutAt ? new Date(context.stay.checkOutAt) : new Date(Date.now() + 86400000 * 3),
      activeRequests: activeReqs,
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

    const executeToolAction = async (toolName: string, args: any) => {
      try {
        const findAndMergePending = async (type: any, desc: string, priority: any = 'NORMAL') => {
          const existingPending = memoryStore.requests.find(
            r => r.stayId === context.stay.id && r.type === type && r.status === 'PENDING'
          );
          if (existingPending) {
            existingPending.description = desc;
            existingPending.priority = priority;
            persistStore();
            if (await isPrismaAvailable()) {
              try {
                await prisma.serviceRequest.update({
                  where: { id: existingPending.id },
                  data: { description: desc, priority }
                });
              } catch {}
            }
            return existingPending;
          }
          return null;
        };

        if (toolName === 'get_dining_menu') {
          const { RESORT_DINING_CATALOG } = require('@/lib/data/catalog');
          const filter = args.category || 'all';
          const items = filter === 'all' ? RESORT_DINING_CATALOG : RESORT_DINING_CATALOG.filter((m: any) => m.categoryKey === filter || m.category === filter);
          return { success: true, category: filter, items, currency: 'INR', currencySymbol: '₹' };
        }

        if (toolName === 'create_housekeeping_request') {
          const desc = extractSubDescription(args.description || message, 'HOUSEKEEPING');
          const prio = args.priority || 'NORMAL';
          const merged = await findAndMergePending('HOUSEKEEPING', desc, prio);
          if (merged) {
            return { success: true, updated: true, requestId: merged.id, description: desc, message: 'Updated your pending housekeeping request' };
          }

          const reqId = `req_hk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const newReq = {
            id: reqId,
            stayId: context.stay.id,
            roomId: context.room.id,
            guestId: context.guest.id,
            type: 'HOUSEKEEPING' as const,
            description: desc,
            priority: prio,
            status: 'PENDING' as const,
            source: 'ai_chat',
            createdAt: new Date().toISOString(),
          };
          memoryStore.requests.unshift(newReq);
          persistStore();
          if (await isPrismaAvailable()) {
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
          }
          return { success: true, requestId: reqId, description: desc, message: 'Housekeeping request dispatched to staff' };
        }

        if (toolName === 'create_maintenance_request') {
          const desc = extractSubDescription(args.description || message, 'MAINTENANCE');
          const prio = args.priority || 'HIGH';
          const merged = await findAndMergePending('MAINTENANCE', desc, prio);
          if (merged) {
            return { success: true, updated: true, requestId: merged.id, description: desc, message: 'Updated your pending maintenance ticket' };
          }

          const reqId = `req_maint_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const newReq = {
            id: reqId,
            stayId: context.stay.id,
            roomId: context.room.id,
            guestId: context.guest.id,
            type: 'MAINTENANCE' as const,
            description: desc,
            priority: prio,
            status: 'PENDING' as const,
            source: 'ai_chat',
            createdAt: new Date().toISOString(),
          };
          memoryStore.requests.unshift(newReq);
          persistStore();
          if (await isPrismaAvailable()) {
            try {
              await prisma.serviceRequest.create({
                data: {
                  id: reqId,
                  stayId: context.stay.id,
                  roomId: context.room.id,
                  guestId: context.guest.id,
                  type: 'MAINTENANCE',
                  description: newReq.description,
                  priority: newReq.priority as any,
                  status: 'PENDING',
                  source: 'ai_chat',
                }
              });
            } catch {}
          }
          return { success: true, requestId: reqId, description: desc, message: 'Maintenance ticket created' };
        }

        if (toolName === 'create_room_service_request') {
          const itemsDesc = args.items ? args.items.map((i: any) => `${i.quantity}x ${i.name}`).join(', ') : extractSubDescription(message, 'ROOM_SERVICE');
          const merged = await findAndMergePending('ROOM_SERVICE', itemsDesc, 'NORMAL');
          if (merged) {
            return { success: true, updated: true, requestId: merged.id, description: itemsDesc, message: 'Updated your pending room service order' };
          }

          const reqId = `req_rs_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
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

          const lowerDesc = itemsDesc.toLowerCase();
          const deductStock = (itemNameFragment: string, qtyDeduct: number) => {
            const inv = (memoryStore.inventoryItems || []).find(i => i.name.toLowerCase().includes(itemNameFragment.toLowerCase()));
            if (inv && inv.currentStock > 0) {
              inv.currentStock = Math.max(Math.round((inv.currentStock - qtyDeduct) * 100) / 100, 0);
              inv.updatedAt = new Date().toISOString();
            }
          };

          if (!memoryStore.dishOrdersCount) memoryStore.dishOrdersCount = {};

          if (lowerDesc.includes('prawn') || lowerDesc.includes('seafood')) {
            deductStock('Prawn', 0.3);
            memoryStore.dishOrdersCount['Tandoori Coastal Prawns'] = (memoryStore.dishOrdersCount['Tandoori Coastal Prawns'] || 0) + 1;
          }
          if (lowerDesc.includes('paneer') || lowerDesc.includes('tikka')) {
            deductStock('Paneer', 0.25);
            memoryStore.dishOrdersCount['Malai Paneer Tikka'] = (memoryStore.dishOrdersCount['Malai Paneer Tikka'] || 0) + 1;
          }
          if (lowerDesc.includes('fish') || lowerDesc.includes('pomfret') || lowerDesc.includes('curry')) {
            deductStock('Kingfish', 0.35);
            memoryStore.dishOrdersCount['Fresh Kingfish Curry'] = (memoryStore.dishOrdersCount['Fresh Kingfish Curry'] || 0) + 1;
          }
          if (lowerDesc.includes('pizza') || lowerDesc.includes('mozzarella') || lowerDesc.includes('pasta')) {
            deductStock('Mozzarella', 0.2);
            deductStock('Basil', 0.05);
            memoryStore.dishOrdersCount['Fior di Latte Margherita Pizza'] = (memoryStore.dishOrdersCount['Fior di Latte Margherita Pizza'] || 0) + 1;
          }
          if (lowerDesc.includes('chicken') || lowerDesc.includes('biryani')) {
            deductStock('Chicken', 0.4);
            memoryStore.dishOrdersCount['Butter Chicken & Naan'] = (memoryStore.dishOrdersCount['Butter Chicken & Naan'] || 0) + 1;
          }
          if (lowerDesc.includes('scotch') || lowerDesc.includes('whisky') || lowerDesc.includes('malt') || lowerDesc.includes('cocktail') || lowerDesc.includes('drink')) {
            deductStock('Scotch', 1);
            memoryStore.dishOrdersCount['Beachside Single Malt Scotch'] = (memoryStore.dishOrdersCount['Beachside Single Malt Scotch'] || 0) + 1;
          }

          persistStore();
          return { success: true, requestId: reqId, description: itemsDesc, message: 'Room service order submitted to kitchen & inventory consumed' };
        }

        if (toolName === 'create_transport_request') {
          const vehicle = args.vehicleType || 'SHUTTLE';
          const desc = `Transportation (${vehicle.replace('_', ' ')}) to ${args.destination}${args.pickupTime ? ` at ${args.pickupTime}` : ''} for ${args.passengers || 1} guest(s)`;
          const merged = await findAndMergePending('TRANSPORT', desc, 'NORMAL');
          if (merged) {
            return { success: true, updated: true, requestId: merged.id, description: desc, message: 'Updated your pending transportation request' };
          }

          const reqId = `req_tr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const newReq = {
            id: reqId,
            stayId: context.stay.id,
            roomId: context.room.id,
            guestId: context.guest.id,
            type: 'TRANSPORT' as const,
            description: desc,
            priority: 'NORMAL' as const,
            status: 'PENDING' as const,
            source: 'ai_chat',
            createdAt: new Date().toISOString(),
          };
          memoryStore.requests.unshift(newReq);
          persistStore();
          return { success: true, requestId: reqId, description: desc, message: 'Transportation booking dispatched to concierge desk' };
        }

        if (toolName === 'create_spa_booking') {
          const reqId = `req_spa_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const rawSvc = args.serviceName || args.service || args.service_name;
          const svcName = (rawSvc && rawSvc !== 'undefined') ? rawSvc : 'Serenity Spa Treatment';
          const prefTime = args.preferredTime || args.time || args.preferred_time || '';
          const desc = `Serenity Spa Booking: ${svcName}${prefTime ? ` at ${prefTime}` : ''} (${args.guestsCount || args.guests || 1} guest)`;
          const newReq = {
            id: reqId,
            stayId: context.stay.id,
            roomId: context.room.id,
            guestId: context.guest.id,
            type: 'RECEPTION' as const,
            description: desc,
            priority: 'NORMAL' as const,
            status: 'PENDING' as const,
            source: 'ai_chat',
            createdAt: new Date().toISOString(),
          };
          memoryStore.requests.unshift(newReq);
          persistStore();
          return { success: true, requestId: reqId, description: desc, message: 'Spa treatment appointment requested with Serenity Spa' };
        }

        if (toolName === 'contact_reception') {
          const reqId = `req_rec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const desc = extractSubDescription(args.message || message, 'RECEPTION');
          const newReq = {
            id: reqId,
            stayId: context.stay.id,
            roomId: context.room.id,
            guestId: context.guest.id,
            type: 'RECEPTION' as const,
            description: desc,
            priority: args.urgent ? 'URGENT' as const : 'NORMAL' as const,
            status: 'PENDING' as const,
            source: 'ai_chat',
            createdAt: new Date().toISOString(),
          };
          memoryStore.requests.unshift(newReq);
          persistStore();
          return { success: true, requestId: reqId, description: desc, message: 'Message delivered to Front Desk' };
        }

        if (toolName === 'get_service_request_status') {
          const userRequests = memoryStore.requests.filter(r => r.stayId === context.stay.id);
          if (userRequests.length === 0) return { message: 'No active service requests found for your stay.' };
          const target = (args && args.requestId && args.requestId !== 'latest')
            ? (userRequests.find(r => r.id === args.requestId) || userRequests[0])
            : userRequests[0];
          return {
            requestId: target.id,
            type: target.type,
            description: target.description,
            status: target.status,
            createdAt: target.createdAt,
            totalRequests: userRequests.length,
          };
        }

        return { success: true, info: 'Request processed' };
      } catch (err: any) {
        console.error('[Tool Execution Error]', err);
        return { success: false, error: err.message };
      }
    };

    const historyMsgs = memoryStore.messages
      .filter(m => m.conversationId === convId)
      .slice(-10)
      .map(m => ({
        role: m.role === 'USER' ? ('user' as const) : ('assistant' as const),
        content: m.content,
      }));

    if (historyMsgs.length === 0) {
      historyMsgs.push({ role: 'user', content: message });
    }

    let aiResponse: any = null;
    try {
      aiResponse = await aiProvider.chat(
        historyMsgs,
        TOOL_DEFINITIONS,
        aiContext
      );
    } catch (aiErr: any) {
      console.warn('[AI Provider Exception] Falling back to MockAIProvider:', aiErr.message);
      const mockProvider = new (require('@/lib/ai/mock-provider').MockAIProvider)();
      aiResponse = await mockProvider.chat(
        historyMsgs,
        TOOL_DEFINITIONS,
        aiContext
      );
    }

    const lower = message.toLowerCase();
    const isHkIntent = lower.includes('clean') || lower.includes('towel') || lower.includes('housekeeping') || lower.includes('shampoo') || lower.includes('soap') || lower.includes('drain');
    const isMaintIntent = /\bac\b/i.test(lower) || lower.includes('air condition') || lower.includes('fix') || lower.includes('broken') || lower.includes('maintenance') || lower.includes('leak') || lower.includes('tv');

    if (isHkIntent && isMaintIntent) {
      if (!aiResponse.toolCalls) aiResponse.toolCalls = [];
      const hasHkCall = aiResponse.toolCalls.some((tc: any) => tc.name === 'create_housekeeping_request');
      const hasMaintCall = aiResponse.toolCalls.some((tc: any) => tc.name === 'create_maintenance_request');

      if (!hasHkCall) {
        aiResponse.toolCalls.unshift({
          id: `call_hk_${Date.now()}`,
          name: 'create_housekeeping_request',
          arguments: { description: extractSubDescription(message, 'HOUSEKEEPING'), priority: 'NORMAL' },
        });
      }
      if (!hasMaintCall) {
        aiResponse.toolCalls.push({
          id: `call_maint_${Date.now()}`,
          name: 'create_maintenance_request',
          arguments: { description: extractSubDescription(message, 'MAINTENANCE'), priority: 'HIGH' },
        });
      }
    }

    let toolResults: any[] = [];
    if (aiResponse.toolCalls && aiResponse.toolCalls.length > 0) {
      for (const tc of aiResponse.toolCalls) {
        const result = await executeToolAction(tc.name, tc.arguments);
        toolResults.push({ name: tc.name, result });
      }
    }

    const roomNum = context.room.number;
    let finalContent = (aiResponse.content || '').trim();

    if (/request ID|request id|UUID/i.test(finalContent)) {
      finalContent = '';
    }

    if (aiResponse.toolCalls && aiResponse.toolCalls.length > 1) {
      finalContent = `I have dispatched both a housekeeping work order to clean Room ${roomNum} AND an engineering technician to inspect and fix your issue right away!`;
    } else if (!finalContent && aiResponse.toolCalls && aiResponse.toolCalls.length > 0) {
      const firstTool = aiResponse.toolCalls[0].name;
      if (firstTool === 'create_housekeeping_request') {
        finalContent = `I have dispatched a housekeeping work order for Room ${roomNum}. Our team will arrive shortly to attend to your room!`;
      } else if (firstTool === 'create_maintenance_request') {
        finalContent = `I have dispatched an engineering technician to Room ${roomNum} to inspect and fix this issue right away.`;
      } else if (firstTool === 'create_room_service_request' || firstTool === 'create_room_service_order') {
        finalContent = `I have placed your room service order for Room ${roomNum}. Our dining team will deliver it to your room shortly!`;
      } else if (firstTool === 'create_transport_request') {
        finalContent = `I have booked your transportation request for Room ${roomNum}! Our concierge team will arrange your ride as requested.`;
      } else if (firstTool === 'create_spa_booking') {
        finalContent = `I have reserved your appointment request with Serenity Spa! Our spa concierge will confirm your slot shortly.`;
      } else if (firstTool === 'get_dining_menu') {
        finalContent = `Here is a preview of our In-Room Dining & Bar menu (Prices in ₹ INR):

| Item | Category | Price (INR) |
|---|---|---|
| **Malai Paneer Tikka** | Starters (Veg) | **₹450** |
| **Tandoori Prawns** | Starters (Non-Veg) | **₹750** |
| **Paneer Butter Masala** | Main Course (Veg) | **₹500** |
| **Coastal Fish Curry** | Main Course (Non-Veg) | **₹700** |
| **Butter Chicken** | Main Course (Non-Veg) | **₹600** |
| **Assorted Bread Basket** | Breads & Rice | **₹250** |
| **Margherita Pizza** | Pizzas | **₹600** |
| **Classic Tiramisu** | Desserts | **₹450** |
| **Goan Sunrise / Classic Mojito** | Bar & Cocktails | **₹550 - ₹600** |

💡 *Click the **"🍽️ Browse Full Menu (₹)"** button above to open the interactive menu modal with full descriptions, search, and instant 1-click room service ordering!*`;
      } else if (firstTool === 'contact_reception') {
        finalContent = `I have sent your message to the Front Desk reception team for Room ${roomNum}. An associate will assist you right away.`;
      } else if (firstTool === 'get_service_request_status') {
        const latestReq = memoryStore.requests.find(r => r.stayId === context.stay.id);
        if (!latestReq) {
          finalContent = `You currently have no active service requests logged for Room ${roomNum}.`;
        } else {
          const typeName = latestReq.type.toLowerCase().replace('_', ' ');
          const descText = latestReq.description ? ` ("${latestReq.description}")` : '';
          if (latestReq.status === 'ACCEPTED' || latestReq.status === 'IN_PROGRESS') {
            finalContent = `Your ${typeName} request for Room ${roomNum}${descText} has been accepted by our resort staff and is currently in progress!`;
          } else if (latestReq.status === 'COMPLETED') {
            finalContent = `Your ${typeName} request for Room ${roomNum}${descText} has been marked as COMPLETED! Please let us know if everything is to your satisfaction.`;
          } else {
            finalContent = `Your ${typeName} request for Room ${roomNum}${descText} is currently PENDING dispatch to our on-duty staff.`;
          }
        }
      } else if (firstTool === 'get_resort_information' || firstTool === 'get_resort_info') {
        const queryLower = message.toLowerCase();
        if (queryLower.includes('breakfast') || queryLower.includes('dining') || queryLower.includes('eat') || queryLower.includes('food')) {
          finalContent = `Breakfast is served daily from 6:30 AM to 11:00 AM at Sunrise Café & Bakery! We also offer fine dining at The Palm Pavilion (6:00 PM - 11:00 PM) and Azure Beach Grill (12:00 PM - 10:00 PM).`;
        } else if (queryLower.includes('wifi') || queryLower.includes('internet')) {
          finalContent = `Our resort Wi-Fi network is "${memoryStore.settings.wifi_ssid || 'Paradise_Guest_Ultra'}" and the password is "${memoryStore.settings.wifi_password || 'paradise2024!'}".`;
        } else if (queryLower.includes('checkout') || queryLower.includes('check-out') || queryLower.includes('check in')) {
          finalContent = `Standard Check-in is at 3:00 PM and Check-out is at 11:00 AM. Please let us know if you need late check-out!`;
        } else {
          finalContent = `Welcome to Grand Paradise Resort! Our amenities include an Infinity Pool (7:00 AM - 10:00 PM), 24/7 Fitness Center, Serenity Spa, and private beach cabanas. How may I assist your stay?`;
        }
      } else {
        finalContent = `I am happy to assist you with anything for Room ${roomNum}. Please let me know how I can help!`;
      }
    }
    if (!finalContent) {
      finalContent = `I am happy to assist you with anything for Room ${roomNum}. Please let me know how I can help!`;
    }

    const asstMsgId = `msg_${Date.now()}`;
    memoryStore.messages.push({
      id: asstMsgId,
      conversationId: convId,
      role: 'ASSISTANT',
      content: finalContent,
      toolCalls: aiResponse.toolCalls,
      toolResults: toolResults.length > 0 ? toolResults : undefined,
      createdAt: new Date().toISOString(),
    });

    if (await isPrismaAvailable()) {
      try {
        const activeSession = memoryStore.sessions.find(s => s.stayId === context.stay.id && s.status === 'ACTIVE');
        const sessId = activeSession?.id || `sess_${context.stay.id}`;

        try {
          await prisma.guestSession.upsert({
            where: { id: sessId },
            update: { lastActiveAt: new Date() },
            create: {
              id: sessId,
              stayId: context.stay.id,
              tokenHash: `hash_${sessId}_${Date.now()}`,
              status: 'ACTIVE',
              expiresAt: new Date(Date.now() + 86400000 * 30),
            },
          });
        } catch {}

        await prisma.chatConversation.upsert({
          where: { id: convId },
          update: { updatedAt: new Date() },
          create: {
            id: convId,
            stayId: context.stay.id,
            sessionId: sessId,
            title: 'Concierge Chat',
          },
        });

        await prisma.chatMessage.create({
          data: {
            id: userMsgId,
            conversationId: convId,
            role: 'USER',
            content: message,
          },
        });

        await prisma.chatMessage.create({
          data: {
            id: asstMsgId,
            conversationId: convId,
            role: 'ASSISTANT',
            content: finalContent,
            toolCalls: aiResponse.toolCalls ? (aiResponse.toolCalls as any) : undefined,
            toolResults: toolResults.length > 0 ? (toolResults as any) : undefined,
          },
        });
      } catch (dbErr) {
        console.warn('[Prisma Chat Sync Warning]', dbErr);
      }
    }

    return res.json(successResponse({
      conversationId: convId,
      message: {
        id: asstMsgId,
        role: 'ASSISTANT',
        content: finalContent,
        toolCalls: aiResponse.toolCalls,
        toolResults: toolResults.length > 0 ? toolResults : undefined,
      },
      usage: aiResponse.usage || {
        promptTokens: 1450,
        completionTokens: (finalContent || '').split(/\s+/).length * 1.3,
        totalTokens: 1450 + (finalContent || '').split(/\s+/).length * 1.3,
      },
    }));
  } catch (error: any) {
    console.error('Chat API Error:', error);
    return res.status(500).json(errorResponse('INTERNAL_ERROR', error.message || 'Failed to process chat message', undefined, 500));
  }
});

// GET /api/chat
chatRoutes.get('/', async (req: Request, res: Response) => {
  const guestToken = getSessionTokenFromReq(req);
  const context = await validateGuestSession(guestToken || undefined);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Session expired', undefined, 401));
  }

  const targetConvId = req.query.conversationId as string;
  const stayId = context.stay.id;
  const convId = targetConvId || `conv_${stayId}`;

  if (await isPrismaAvailable()) {
    try {
      const dbMsgs = await prisma.chatMessage.findMany({
        where: targetConvId
          ? { conversationId: targetConvId }
          : { conversation: { stayId } },
        orderBy: { createdAt: 'asc' },
      });

      if (dbMsgs && dbMsgs.length > 0) {
        return res.json(successResponse({
          conversationId: convId,
          messages: dbMsgs.map(m => ({
            id: m.id,
            role: m.role,
            content: m.content,
            toolCalls: m.toolCalls as any,
            toolResults: m.toolResults as any,
            createdAt: m.createdAt.toISOString(),
          })),
        }));
      }
    } catch {}
  }

  const convs = memoryStore.conversations.filter(c => c.stayId === stayId);
  const validConvIds = targetConvId
    ? new Set([targetConvId])
    : new Set([convId, ...convs.map(c => c.id)]);

  const msgs = memoryStore.messages.filter(m => validConvIds.has(m.conversationId));

  return res.json(successResponse({
    conversationId: convId,
    messages: msgs,
  }));
});

// GET /api/chat/conversations
chatRoutes.get('/conversations', async (req: Request, res: Response) => {
  const guestToken = getSessionTokenFromReq(req);
  const context = await validateGuestSession(guestToken || undefined);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Session expired', undefined, 401));
  }

  const stayId = context.stay.id;

  if (await isPrismaAvailable()) {
    try {
      const dbConvs = await prisma.chatConversation.findMany({
        where: { stayId },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { updatedAt: 'desc' },
      });

      if (dbConvs && dbConvs.length > 0) {
        return res.json(successResponse({
          conversations: dbConvs.map(c => ({
            id: c.id,
            title: c.title || 'Concierge Chat',
            updatedAt: c.updatedAt.toISOString(),
            lastMessage: c.messages[0]?.content || 'Start a new conversation',
          })),
        }));
      }
    } catch (err) {
      console.warn('[Conversations GET Cloud Sync Warning]', err);
    }
  }

  const memConvs = memoryStore.conversations
    .filter(c => c.stayId === stayId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const formatted = memConvs.map(c => {
    const lastMsg = memoryStore.messages.filter(m => m.conversationId === c.id).pop();
    return {
      id: c.id,
      title: c.title || 'Concierge Chat',
      updatedAt: c.updatedAt,
      lastMessage: lastMsg?.content || 'Start a new conversation',
    };
  });

  return res.json(successResponse({ conversations: formatted }));
});

// POST /api/chat/conversations
chatRoutes.post('/conversations', async (req: Request, res: Response) => {
  const guestToken = getSessionTokenFromReq(req);
  const context = await validateGuestSession(guestToken || undefined);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Session expired', undefined, 401));
  }

  try {
    const stayId = context.stay.id;
    const convId = `conv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const nowIso = new Date().toISOString();
    const title = req.body?.title || 'New Chat';

    const newConv = {
      id: convId,
      sessionId: `sess_${stayId}`,
      stayId,
      title,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    memoryStore.conversations.unshift(newConv);
    persistStore();

    if (await isPrismaAvailable()) {
      try {
        await prisma.chatConversation.create({
          data: {
            id: convId,
            stayId,
            sessionId: `sess_${stayId}`,
            title,
          },
        });
      } catch (err) {
        console.warn('[Conversations POST Cloud Sync Warning]', err);
      }
    }

    return res.status(201).json(successResponse({
      conversation: {
        id: convId,
        title,
        updatedAt: nowIso,
        lastMessage: 'Start a new conversation',
      },
    }));
  } catch (error: any) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', error.message || 'Failed to create conversation', undefined, 500));
  }
});

// GET /api/chat/conversations/:id/messages
chatRoutes.get('/conversations/:id/messages', async (req: Request, res: Response) => {
  const guestToken = getSessionTokenFromReq(req);
  const context = await validateGuestSession(guestToken || undefined);
  if (!context) {
    return res.status(401).json(errorResponse('SESSION_REVOKED', 'Your stay has ended or session is invalid', undefined, 401));
  }

  const { id } = req.params;
  const messages = memoryStore.messages.filter(m => m.conversationId === id);

  return res.json(successResponse({
    messages: messages.map(m => ({
      id: m.id,
      role: m.role,
      content: m.content,
      toolCalls: m.toolCalls,
      toolResults: m.toolResults,
      createdAt: m.createdAt,
    })),
  }));
});
