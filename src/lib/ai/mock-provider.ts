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
    
    // 1. Minibar & Complimentary Amenities
    if (lower.includes('minibar') || lower.includes('mini bar') || (lower.includes('free') && (lower.includes('item') || lower.includes('drink') || lower.includes('get')))) {
      return {
        content: `Complimentary bottled spring water, artisanal tea, and espresso coffee capsules are provided in Room ${context.roomNumber} free of charge and replenished daily. Premium wines, champagne, craft beers, sodas, and gourmet snacks in the minibar refrigerator are billed to your room folio upon check-out.`,
      };
    }

    // 2. Housekeeping & Amenities Dispatch
    if (lower.includes('towel') || lower.includes('housekeeping') || lower.includes('clean') || lower.includes('shampoo') || lower.includes('soap') || lower.includes('pillow') || lower.includes('blanket') || lower.includes('robe') || lower.includes('slipper')) {
      return {
        content: `I have dispatched a housekeeping work order for Room ${context.roomNumber}. Our team will deliver ${userMessage.replace(/please|can you|send|bring|i need|get/gi, '').trim() || 'your requested items'} to your room promptly.`,
        toolCalls: [{
          id: 'call_' + Date.now(),
          name: 'create_housekeeping_request',
          arguments: { description: userMessage, priority: 'NORMAL' },
        }],
      };
    }
    
    // 3. Maintenance & Engineering Dispatch
    if (lower.includes('ac') || lower.includes('air condition') || lower.includes('maintenance') || lower.includes('broken') || lower.includes('not working') || lower.includes('fix') || lower.includes('tv') || lower.includes('leak') || lower.includes('light')) {
      return {
        content: `I've logged a high-priority maintenance ticket for Room ${context.roomNumber}. An engineering technician has been alerted to inspect this.`,
        toolCalls: [{
          id: 'call_' + Date.now(),
          name: 'create_maintenance_request',
          arguments: { description: userMessage, priority: 'HIGH' },
        }],
      };
    }
    
    // 4. In-Room Dining & Room Service
    if (lower.includes('room service') || lower.includes('food') || lower.includes('order') || lower.includes('eat') || lower.includes('burger') || lower.includes('pizza') || lower.includes('cocktail') || lower.includes('wine') || lower.includes('coffee')) {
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
