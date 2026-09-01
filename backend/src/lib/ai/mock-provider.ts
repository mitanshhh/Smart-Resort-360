import { AIProvider, ChatMessage, ToolDefinition, AIContext, AIResponse, AIStreamChunk, ToolCall } from './types';

/**
 * Mock AI Provider for Development & Offline Demo
 * Simulates AI responses with intelligent resort hospitality knowledge
 */
export class MockAIProvider implements AIProvider {
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private getMockResponse(userMessage: string, context: AIContext): { content: string; toolCalls?: ToolCall[] } {
    const lower = userMessage.toLowerCase();
    
    // 0. Positive Resolution & Thanks Detection
    const isExplicitFixed = lower.includes('fixed') || lower.includes('resolved') || lower.includes('all good');
    const isExplicitThanks = lower.includes('thank') || lower.includes('thanks') || lower.includes('appreciate');

    if (isExplicitFixed) {
      return {
        content: `That is wonderful news, ${context.guestName}! I am so glad our team was able to resolve the issue for Room ${context.roomNumber} promptly. Please let me know if there's anything else I can assist you with to make your stay perfect!`,
      };
    }
    if (isExplicitThanks) {
      return {
        content: `You are most welcome, ${context.guestName}! It is an absolute pleasure assisting you. Have a fantastic stay at ${context.resortInfo.name}!`,
      };
    }
    // 0c. Status Inquiry & Request Check Detection
    const isStatusQuery = lower.includes('accept') || lower.includes('status') || lower.includes('update') || lower.includes('progress') || lower.includes('coming') || lower.includes('arrived') || lower.includes('fixed') || lower.includes('did u fix') || lower.includes('did you fix');
    if (isStatusQuery) {
      return {
        content: `I am checking the real-time status of your service requests for Room ${context.roomNumber}...`,
        toolCalls: [{
          id: 'call_' + Date.now(),
          name: 'get_service_request_status',
          arguments: {},
        }],
      };
    }

    // 0d. Combined Multi-Department Request Detection (e.g. "ac is not cooling and i also want to have a dinner reservation for 8pm")
    const isHk = lower.includes('towel') || lower.includes('housekeeping') || lower.includes('clean') || lower.includes('shampoo') || lower.includes('soap') || lower.includes('pillow');
    const isMaint = /\bac\b/i.test(lower) || lower.includes('air condition') || lower.includes('maintenance') || lower.includes('broken') || lower.includes('not working') || lower.includes('fix') || lower.includes('tv') || lower.includes('leak');
    const isDiningOrReservation = lower.includes('dinner') || lower.includes('reservation') || lower.includes('table') || lower.includes('dining');

    if (isMaint && isDiningOrReservation) {
      return {
        content: `I have dispatched an engineering technician for your AC in Room ${context.roomNumber} AND submitted your dinner reservation request to the dining concierge!`,
        toolCalls: [
          {
            id: 'call_maint_' + Date.now(),
            name: 'create_maintenance_request',
            arguments: { description: 'AC is not cooling properly', priority: 'HIGH' },
          },
          {
            id: 'call_rec_' + Date.now(),
            name: 'contact_reception',
            arguments: { message: userMessage, urgent: false },
          },
        ],
      };
    }

    if (isHk && isMaint) {
      return {
        content: `I have dispatched both a housekeeping work order to clean Room ${context.roomNumber} AND an engineering technician to fix your AC right away!`,
        toolCalls: [
          {
            id: 'call_hk_' + Date.now(),
            name: 'create_housekeeping_request',
            arguments: { description: 'Room cleaning requested via AI Concierge', priority: 'NORMAL' },
          },
          {
            id: 'call_maint_' + Date.now(),
            name: 'create_maintenance_request',
            arguments: { description: 'AC repair requested via AI Concierge', priority: 'HIGH' },
          },
        ],
      };
    }

    if (lower.includes('minibar') || lower.includes('mini bar') || (lower.includes('free') && (lower.includes('item') || lower.includes('drink') || lower.includes('get')))) {
      return {
        content: `Complimentary bottled spring water, artisanal tea, and espresso coffee capsules are provided in Room ${context.roomNumber} free of charge and replenished daily. Premium wines, champagne, craft beers, sodas, and gourmet snacks in the minibar refrigerator are billed to your room folio upon check-out.`,
      };
    }

    // 2. Housekeeping & Amenities Dispatch
    if (lower.includes('towel') || lower.includes('housekeeping') || lower.includes('clean') || lower.includes('shampoo') || lower.includes('soap') || lower.includes('pillow') || lower.includes('blanket') || lower.includes('robe') || lower.includes('slipper')) {
      const activeHk = (context.activeRequests || []).find(r => r.type === 'HOUSEKEEPING');
      const isConfirmed = lower.includes('yes') || lower.includes('sure') || lower.includes('open a new') || lower.includes('new request');

      if (activeHk && (activeHk.status === 'IN_PROGRESS' || activeHk.status === 'ACCEPTED' || activeHk.status === 'COMPLETED') && !isConfirmed) {
        return {
          content: `Your previous housekeeping request ("${activeHk.description}") is currently **${activeHk.status}**. Would you like me to open a new housekeeping request for "${userMessage}"?`,
        };
      }

      return {
        content: `I have updated/dispatched a housekeeping request for Room ${context.roomNumber}. Our team will deliver ${userMessage.replace(/please|can you|send|bring|i need|get/gi, '').trim() || 'your requested items'} to your room.`,
        toolCalls: [{
          id: 'call_' + Date.now(),
          name: 'create_housekeeping_request',
          arguments: { description: userMessage, priority: 'NORMAL' },
        }],
      };
    }
    
    // 3. Maintenance & Engineering Dispatch
    const hasAc = /\bac\b/i.test(lower) || lower.includes('air condition');
    if (hasAc || lower.includes('maintenance') || lower.includes('broken') || lower.includes('not working') || lower.includes('fix') || lower.includes('tv') || lower.includes('leak') || lower.includes('light')) {
      const activeMaint = (context.activeRequests || []).find(r => r.type === 'MAINTENANCE');
      const isConfirmed = lower.includes('yes') || lower.includes('sure') || lower.includes('open a new') || lower.includes('new request');

      if (activeMaint && (activeMaint.status === 'IN_PROGRESS' || activeMaint.status === 'ACCEPTED' || activeMaint.status === 'COMPLETED') && !isConfirmed) {
        return {
          content: `Your previous maintenance ticket ("${activeMaint.description}") is currently **${activeMaint.status}**. Would you like me to open a new maintenance ticket for this?`,
        };
      }

      return {
        content: `I've logged/updated a high-priority maintenance ticket for Room ${context.roomNumber}. An engineering technician has been alerted to inspect this.`,
        toolCalls: [{
          id: 'call_' + Date.now(),
          name: 'create_maintenance_request',
          arguments: { description: userMessage, priority: 'HIGH' },
        }],
      };
    }
    
    // 4. In-Room Dining & Room Service
    if (lower.includes('room service') || lower.includes('food') || lower.includes('order') || lower.includes('eat') || lower.includes('burger') || lower.includes('pizza') || lower.includes('cocktail') || lower.includes('wine') || lower.includes('coffee') || lower.includes('catch of the day')) {
      const activeRs = (context.activeRequests || []).find(r => r.type === 'ROOM_SERVICE');
      const isConfirmed = lower.includes('yes') || lower.includes('sure') || lower.includes('open a new') || lower.includes('new request');

      if (activeRs && (activeRs.status === 'IN_PROGRESS' || activeRs.status === 'ACCEPTED' || activeRs.status === 'COMPLETED') && !isConfirmed) {
        return {
          content: `Your previous in-room dining order ("${activeRs.description}") is currently **${activeRs.status}**. Would you like me to place a new food order for "${userMessage}"?`,
        };
      }

      return {
        content: `Your in-room dining request has been submitted to the kitchen. Chef and room service staff will prepare and deliver it to Room ${context.roomNumber}.`,
        toolCalls: [{
          id: 'call_' + Date.now(),
          name: 'create_room_service_request',
          arguments: {
            items: [{ name: userMessage, quantity: 1 }],
          },
        }],
      };
    }

    // 4b. Spa & Wellness Booking
    if (lower.includes('spa') || lower.includes('massage') || lower.includes('facial') || lower.includes('wellness') || lower.includes('yoga')) {
      return {
        content: `I have submitted your Serenity Spa treatment appointment request for Room ${context.roomNumber}. Our Spa Concierge will reserve your session right away!`,
        toolCalls: [{
          id: 'call_' + Date.now(),
          name: 'create_spa_booking',
          arguments: {
            serviceName: 'Serenity Spa Treatment',
            preferredTime: userMessage,
            guestsCount: 1,
          },
        }],
      };
    }
    
    // 5. Front Desk & Reception Message
    if (lower.includes('reception') || lower.includes('front desk') || lower.includes('help') || lower.includes('bill') || lower.includes('folio') || lower.includes('luggage') || lower.includes('bellhop')) {
      return {
        content: "I have notified the Front Desk team. A concierge associate will assist you right away.",
        toolCalls: [{
          id: 'call_' + Date.now(),
          name: 'contact_reception',
          arguments: { message: userMessage, urgent: false },
        }],
      };
    }
    
    // 6. Request Status Query
    if (lower.includes('status') || (lower.includes('request') && lower.includes('check'))) {
      return {
        content: 'Let me check your active service request status.',
        toolCalls: [{
          id: 'call_' + Date.now(),
          name: 'get_service_request_status',
          arguments: { requestId: 'latest' },
        }],
      };
    }
    
    // 7. Wi-Fi & Connectivity
    if (lower.includes('wifi') || lower.includes('password') || lower.includes('internet') || lower.includes('network')) {
      return {
        content: `The resort WiFi (Wi-Fi) network is "${context.resortInfo.wifi.ssid}" with password "${context.resortInfo.wifi.password}". It is accessible throughout your room, private balcony, pool deck, and beachfront.`,
      };
    }
    
    // 8. Dining & Restaurants
    if (lower.includes('breakfast') || lower.includes('dining') || lower.includes('restaurant') || lower.includes('lunch') || lower.includes('dinner') || lower.includes('menu')) {
      const dining = context.resortInfo.dining.map(d => `• ${d.name} (${d.type}): ${d.hours} — ${d.description}`).join('\n');
      return {
        content: `Here are the dining venues available at ${context.resortInfo.name}:\n\n${dining}\n\nComplimentary buffet breakfast is served daily at Sunrise Café & Bakery from 6:30 AM to 10:30 AM.`,
      };
    }
    
    // 9. Amenities, Pool, Spa & Gym
    if (lower.includes('pool') || lower.includes('spa') || lower.includes('gym') || lower.includes('fitness') || lower.includes('amenit') || lower.includes('cabana')) {
      const amenities = context.resortInfo.amenities.map(a => `• ${a.name}: ${a.hours} — ${a.description}`).join('\n');
      return {
        content: `Resort facilities and hours:\n\n${amenities}\n\nBeach towels and cabana loungers are complimentary for all staying guests.`,
      };
    }
    
    // 10. Activities, Tours & Excursions
    if (lower.includes('activity') || lower.includes('tour') || lower.includes('cruise') || lower.includes('yoga') || lower.includes('snorkeling') || lower.includes('scuba') || lower.includes('boat')) {
      const activities = context.resortInfo.activities.map(a => `• ${a.name}: ${a.schedule} — ${a.description}`).join('\n');
      return {
        content: `Daily curated resort experiences:\n\n${activities}\n\nWould you like me to reserve a spot for you on any of these excursions?`,
      };
    }
    
    // 11. Check-Out, Late Check-out & Transportation
    if (lower.includes('checkout') || lower.includes('check out') || lower.includes('leave') || lower.includes('late') || lower.includes('taxi') || lower.includes('airport') || lower.includes('shuttle')) {
      return {
        content: `Standard check-out is 11:00 AM on ${context.checkOutDate.toLocaleDateString()}. If you need late check-out or luxury airport transfer shuttle service, please let me know and I will arrange it with the Front Desk.`,
      };
    }
    
    // 12. General conversational fallback with real context
    return {
      content: `Hello ${context.guestName}! As your 24/7 Digital Concierge in Room ${context.roomNumber}, I can assist with in-room dining, fresh towels, room turnover, minibar inquiries, Wi-Fi access, spa reservations, and local recommendations. How can I make your stay at ${context.resortInfo.name} more comfortable?`,
    };
  }

  async chat(messages: ChatMessage[], tools: ToolDefinition[], context: AIContext): Promise<AIResponse> {
    await this.delay(150);
    
    const lastUserMessage = messages.filter(m => m.role === 'user').pop();
    const userContent = lastUserMessage?.content || '';
    
    const mock = this.getMockResponse(userContent, context);
    
    return {
      content: mock.content,
      toolCalls: mock.toolCalls,
      usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
    };
  }

  async *streamChat(messages: ChatMessage[], tools: ToolDefinition[], context: AIContext): AsyncIterable<AIStreamChunk> {
    const lastUserMessage = messages.filter(m => m.role === 'user').pop();
    const userContent = lastUserMessage?.content || '';
    
    const mock = this.getMockResponse(userContent, context);
    
    // Simulate tool call if needed
    if (mock.toolCalls && mock.toolCalls.length > 0) {
      for (const toolCall of mock.toolCalls) {
        yield {
          type: 'tool_call',
          toolCall,
        };
        await this.delay(100);
        
        yield {
          type: 'tool_result',
          toolResult: {
            name: toolCall.name,
            result: this.getMockToolResult(toolCall.name, toolCall.arguments),
          },
        };
        await this.delay(100);
      }
    }
    
    // Stream content word by word
    const words = mock.content.split(' ');
    for (let i = 0; i < words.length; i++) {
      yield {
        type: 'content',
        content: words[i] + (i < words.length - 1 ? ' ' : ''),
      };
      await this.delay(20);
    }
    
    yield {
      type: 'done',
      conversationId: 'conv_' + Date.now(),
      messageId: 'msg_' + Date.now(),
    };
  }

  private getMockToolResult(toolName: string, args: Record<string, unknown>): unknown {
    switch (toolName) {
      case 'create_housekeeping_request':
        return { requestId: 'req_' + Date.now(), status: 'PENDING', message: 'Housekeeping request created' };
      case 'create_maintenance_request':
        return { requestId: 'req_' + Date.now(), status: 'PENDING', message: 'Maintenance request created - high priority' };
      case 'create_room_service_request':
        return { requestId: 'req_' + Date.now(), status: 'PENDING', message: 'Room service order placed' };
      case 'contact_reception':
        return { messageId: 'msg_' + Date.now(), message: 'Message sent to front desk' };
      case 'get_service_request_status':
        return { requestId: args.requestId, status: 'IN_PROGRESS', updatedAt: new Date().toISOString() };
      case 'get_available_services':
        return { services: ['HOUSEKEEPING', 'MAINTENANCE', 'ROOM_SERVICE', 'RECEPTION', 'TRANSPORT'] };
      case 'get_resort_information':
        return { info: 'Resort information retrieved' };
      default:
        return { success: true };
    }
  }
}
