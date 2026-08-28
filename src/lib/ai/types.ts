import { z } from 'zod';

export interface DiningInfo {
  name: string;
  type: string;
  hours: string;
  description: string;
}

export interface AmenityInfo {
  name: string;
  hours: string;
  description: string;
}

export interface ActivityInfo {
  name: string;
  schedule: string;
  description: string;
}

export interface SpaInfo {
  name: string;
  hours: string;
  description: string;
}

export interface PolicyInfo {
  title: string;
  description: string;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  type: string;
}

/**
 * AI Provider Interface
 */
export interface AIProvider {
  chat(messages: ChatMessage[], tools: ToolDefinition[], context: AIContext): Promise<AIResponse>;
  streamChat(messages: ChatMessage[], tools: ToolDefinition[], context: AIContext): AsyncIterable<AIStreamChunk>;
}

/**
 * Chat message format
 */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
  name?: string;
}

/**
 * Tool definition for function calling
 */
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: z.ZodSchema;
}

/**
 * Tool call from AI
 */
export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

/**
 * AI Context passed to provider
 */
export interface AIContext {
  stayId: string;
  roomNumber: string;
  guestName: string;
  checkOutDate: Date;
  resortInfo: ResortInfo;
  activeRequests?: any[];
}

/**
 * Resort information for AI context
 */
export interface ResortInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  wifi: { ssid: string; password: string };
  dining: DiningInfo[];
  amenities: AmenityInfo[];
  activities: ActivityInfo[];
  spa: SpaInfo[];
  policies: PolicyInfo[];
  emergencyContacts: EmergencyContact[];
}

/**
 * AI Response
 */
export interface AIResponse {
  content: string;
  toolCalls?: ToolCall[];
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
}

/**
 * Streaming chunk
 */
export interface AIStreamChunk {
  type: 'content' | 'tool_call' | 'tool_result' | 'done' | 'error';
  content?: string;
  toolCall?: ToolCall;
  toolResult?: { name: string; result: unknown };
  error?: string;
  conversationId?: string;
  messageId?: string;
}

// ============================================
// Tool Schemas (Zod)
// ============================================

export const getResortInformationSchema = z.object({
  topic: z.enum(['general', 'dining', 'amenities', 'activities', 'spa', 'policies', 'emergency', 'wifi']).describe('Topic to get information about'),
});

export const getRoomInformationSchema = z.object({});

export const getAvailableServicesSchema = z.object({
  category: z.enum(['housekeeping', 'maintenance', 'room_service', 'reception', 'transport', 'all']).optional().describe('Filter by service category'),
});

export const getDiningMenuSchema = z.object({
  category: z.enum(['all', 'breakfast', 'dining', 'beverages', 'desserts']).optional().default('all').describe('Filter menu items by category'),
});

export const createHousekeepingRequestSchema = z.object({
  description: z.string().min(1).max(500).describe('Description of what is needed'),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).optional().default('NORMAL'),
});

export const createMaintenanceRequestSchema = z.object({
  description: z.string().min(1).max(500).describe('Description of the issue'),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).optional().default('NORMAL'),
});

export const createRoomServiceRequestSchema = z.object({
  items: z.array(z.object({
    name: z.string(),
    quantity: z.number().int().positive(),
    notes: z.string().optional(),
  })).min(1),
  deliveryTime: z.string().optional().describe('ISO datetime for requested delivery'),
});

export const createTransportRequestSchema = z.object({
  destination: z.string().min(1).describe('Airport, Downtown, Marina, Beach Club, etc.'),
  pickupTime: z.string().optional().describe('Requested pickup time'),
  passengers: z.number().int().positive().optional().default(1),
  vehicleType: z.enum(['SHUTTLE', 'LUXURY_SEDAN', 'TAXI', 'GOLF_BUGGY']).optional().default('SHUTTLE'),
});

export const createSpaBookingSchema = z.object({
  serviceName: z.string().min(1).describe('Name of spa service e.g. Swedish Massage, Hydrotherapy, Facials, Beach Yoga'),
  preferredTime: z.string().optional().describe('Preferred date or time for booking'),
  guestsCount: z.number().int().positive().optional().default(1),
  specialNotes: z.string().optional(),
});

export const contactReceptionSchema = z.object({
  message: z.string().min(1).max(1000).describe('Message for front desk'),
  urgent: z.boolean().optional().default(false),
});

export const getServiceRequestStatusSchema = z.object({
  requestId: z.string().optional().describe('Optional specific request ID. If omitted, checks all recent requests for guest'),
});

// Tool definitions array
export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: 'get_resort_information',
    description: 'Get static resort information like dining hours, amenities, activities, spa services, policies, emergency contacts, or WiFi details',
    parameters: getResortInformationSchema,
  },
  {
    name: 'get_dining_menu',
    description: 'Retrieve structured resort dining and in-room food/beverage menu items with descriptions and prices',
    parameters: getDiningMenuSchema,
  },
  {
    name: 'get_room_information',
    description: 'Get current room information including room number, type, and stay dates',
    parameters: getRoomInformationSchema,
  },
  {
    name: 'get_available_services',
    description: 'Get list of available service categories the guest can request',
    parameters: getAvailableServicesSchema,
  },
  {
    name: 'create_housekeeping_request',
    description: 'Create a housekeeping service request (extra towels, room turnover, pillows, toiletries)',
    parameters: createHousekeepingRequestSchema,
  },
  {
    name: 'create_maintenance_request',
    description: 'Create a maintenance request (AC repair, plumbing, TV, electrical)',
    parameters: createMaintenanceRequestSchema,
  },
  {
    name: 'create_room_service_request',
    description: 'Create a room service order for food and beverages',
    parameters: createRoomServiceRequestSchema,
  },
  {
    name: 'create_transport_request',
    description: 'Request transportation, airport shuttle, luxury sedan, or resort buggy transfer',
    parameters: createTransportRequestSchema,
  },
  {
    name: 'create_spa_booking',
    description: 'Book a spa treatment, massage, hydrotherapy, or beach yoga session',
    parameters: createSpaBookingSchema,
  },
  {
    name: 'contact_reception',
    description: 'Send a message to the front desk/reception',
    parameters: contactReceptionSchema,
  },
  {
    name: 'get_service_request_status',
    description: 'Check the status of active or recent service requests for the guest room. Never ask guest for a request ID.',
    parameters: getServiceRequestStatusSchema,
  },
];
