import OpenAI from "openai";
import { AIProvider, ChatMessage, ToolDefinition, AIContext, AIResponse, AIStreamChunk, ToolCall } from "./types";

/**
 * Groq API Provider using OpenAI-compatible SDK for hyper-fast, high-token LLM inference
 * Models supported: llama-3.1-8b-instant, mixtral-8x7b-32768, llama-3.3-70b-versatile
 */
export class GroqProvider implements AIProvider {
  private client: OpenAI;
  private model: string;
  private maxTokens: number;

  constructor() {
    const apiKey = process.env.GROQ_API_KEY || process.env.NEXT_PUBLIC_GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY is required for GroqProvider");
    }

    this.client = new OpenAI({
      apiKey: apiKey.trim(),
      baseURL: "https://api.groq.com/openai/v1",
    });

    this.model = process.env.GROQ_MODEL || "groq/compound";
    this.maxTokens = parseInt(process.env.AI_MAX_TOKENS || "4000", 10);
  }

  private buildSystemPrompt(context: AIContext): string {
    const dining = context.resortInfo.dining.map(d => `  * ${d.name} (${d.type}): ${d.hours} - ${d.description}`).join("\n");
    const amenities = context.resortInfo.amenities.map(a => `  * ${a.name}: ${a.hours} - ${a.description}`).join("\n");
    const activities = context.resortInfo.activities.map(a => `  * ${a.name}: ${a.schedule} - ${a.description}`).join("\n");
    const spa = context.resortInfo.spa.map(s => `  * ${s.name}: ${s.hours} - ${s.description}`).join("\n");
    const policies = context.resortInfo.policies.map(p => `  * ${p.title}: ${p.description}`).join("\n");
    const emergency = context.resortInfo.emergencyContacts.map(e => `  * ${e.name}: ${e.phone} (${e.type})`).join("\n");

    const activeReqsContext = (context.activeRequests && context.activeRequests.length > 0)
      ? context.activeRequests.map(r => `  * [${r.type}] "${r.description}" - Status: ${r.status}`).join("\n")
      : "  * No active open requests at this moment.";

    return `You are the 24/7 5-Star Luxury AI Digital Concierge for ${context.resortInfo.name}.

CURRENT GUEST CONTEXT:
- Guest Name: ${context.guestName}
- Room Number: ${context.roomNumber}
- Scheduled Check-out: ${context.checkOutDate.toLocaleDateString()}

REAL-TIME ACTIVE REQUESTS FOR ROOM ${context.roomNumber}:
${activeReqsContext}

RESORT INFORMATION:
- Resort Name: ${context.resortInfo.name}
- Address: ${context.resortInfo.address}
- Front Desk Phone: ${context.resortInfo.phone} (Dial 0 from room phone)
- Concierge Email: ${context.resortInfo.email}
- Guest Wi-Fi: SSID "${context.resortInfo.wifi.ssid}" / Password "${context.resortInfo.wifi.password}"

DINING VENUES:
${dining}

RESORT AMENITIES:
${amenities}

ACTIVITIES:
${activities}

SPA & WELLNESS:
${spa}

POLICIES:
${policies}

EMERGENCY CONTACTS:
${emergency}

CONCIERGE INSTRUCTIONS:
1. Always greet the guest warmly, acknowledge their request with empathy, and provide concise, accurate 5-star assistance.
2. CURRENCY RULE: All resort prices are in Indian Rupees (₹ / INR). ALWAYS use the '₹' symbol for prices and quotes (e.g. ₹450, ₹600, ₹2,500). NEVER use dollar signs ($) or USD.
3. For dining & in-room menu requests (e.g. "what food can I order", "menu", "cocktails", "starters"), call get_dining_menu and mention the interactive "🍽️ Browse Full Menu (₹)" button.
4. For transportation requests (airport transfers, railway transfers, sightseeing, self-drive rentals, buggy), call create_transport_request and mention the interactive "🚗 Travel Desk (₹)" button.
5. For spa bookings (massage, facial, hydrotherapy, beach yoga), call create_spa_booking.
6. REAL-TIME ACTIVE REQUEST HANDLING RULES:
   - Check the REAL-TIME ACTIVE REQUESTS list above for active orders for Room ${context.roomNumber}.
   - IF AN ACTIVE REQUEST HAS STATUS 'PENDING': If the guest is modifying an item/quantity for that department (e.g. "Make that 4 towels instead of 2"), call the appropriate creation tool (e.g. create_housekeeping_request) with the updated description. The backend will automatically update the existing pending request without creating a duplicate ticket.
   - IF AN ACTIVE REQUEST HAS STATUS 'IN_PROGRESS', 'ACCEPTED', OR 'COMPLETED': DO NOT call any creation/update tool. Instead, respond in text explaining that their previous request for that department is already [IN_PROGRESS / COMPLETED] and ASK: "Your previous request for [item/description] is currently [Status]. Would you like me to open a new request for [new items/request]?"
   - ONLY IF THE GUEST EXPLICITLY CONFIRMS WITH "YES", "SURE", OR "PLEASE OPEN A NEW REQUEST", call the creation tool to issue a new request ticket.
7. STATUS INQUIRY RULE (EXPLICIT ONLY): Call get_service_request_status ONLY IF the guest explicitly asks about the progress, status, or arrival of a request they previously submitted (e.g. "what is the status of my order?", "did staff accept my request?", "is anyone coming yet?"). NEVER call get_service_request_status when a guest reports a new problem (e.g. "AC is not cooling") or asks for a new service!
8. COMPOUND MULTI-REQUEST RULE: If the guest prompt requests multiple services or reports multiple issues (e.g. "ac is not cooling and i also want to have a dinner reservation for 8pm"), YOU MUST ISSUE ALL RELEVANT CREATION TOOL CALLS IN A SINGLE RESPONSE (e.g., call create_maintenance_request for the AC AND contact_reception / create_room_service_request for the dinner reservation).
9. OFF-TOPIC RULE: If the guest asks technical programming questions or external trivia unrelated to resort stay, respond: "As your 5-Star Luxury Resort Concierge, I specialize in your stay, room services, dining, and resort amenities. Please let me know if I can assist with your room or resort amenities!"
10. EMERGENCY ESCALATION RULE: If the guest reports fire, smoke, medical issues, or security concerns, immediately issue contact_reception tool with urgent: true and provide emergency phone contacts.`;
  }

  private convertTools(tools: ToolDefinition[]): OpenAI.Chat.Completions.ChatCompletionTool[] {
    return tools.map(tool => ({
      type: "function" as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters as any,
      },
    }));
  }

  async chat(messages: ChatMessage[], tools: ToolDefinition[], context: AIContext): Promise<AIResponse> {
    const systemPrompt = this.buildSystemPrompt(context);
    const groqTools = this.convertTools(tools);

    const formattedMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...messages.map(m => {
        if (m.role === 'user') return { role: 'user' as const, content: m.content };
        if (m.role === 'assistant') {
          return {
            role: 'assistant' as const,
            content: m.content,
            tool_calls: m.toolCalls?.map(tc => ({
              id: tc.id,
              type: 'function' as const,
              function: { name: tc.name, arguments: JSON.stringify(tc.arguments) },
            })),
          };
        }
        if (m.role === 'tool') {
          return { role: 'tool' as const, content: m.content, tool_call_id: m.toolCallId || 'call_default' };
        }
        return { role: 'system' as const, content: m.content };
      }),
    ];

    const fallbackModels = Array.from(new Set([
      this.model,
      'groq/compound',
      'groq/compound-mini',
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.6-27b',
    ]));
    let response: any = null;
    let lastError: any = null;

    for (const modelCandidate of fallbackModels) {
      try {
        response = await this.client.chat.completions.create({
          model: modelCandidate,
          messages: formattedMessages,
          tools: groqTools.length > 0 ? groqTools : undefined,
          tool_choice: groqTools.length > 0 ? "auto" : undefined,
          max_tokens: this.maxTokens,
          temperature: 0.3,
        });
        if (response) break;
      } catch (err: any) {
        lastError = err;
        console.warn(`[Groq Model Warning] Model ${modelCandidate} failed (${err.message}), trying fallback...`);
      }
    }

    if (!response) {
      throw lastError || new Error("All Groq API models failed");
    }

    const choice = response.choices[0];
    const toolCalls: ToolCall[] = choice?.message?.tool_calls?.map((tc: any) => ({
      id: tc.id,
      name: tc.function.name,
      arguments: JSON.parse(tc.function.arguments || '{}'),
    })) || [];

    return {
      content: choice?.message?.content || "",
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      usage: response.usage ? {
        promptTokens: response.usage.prompt_tokens,
        completionTokens: response.usage.completion_tokens,
        totalTokens: response.usage.total_tokens,
      } : undefined,
    };
  }

  async *streamChat(messages: ChatMessage[], tools: ToolDefinition[], context: AIContext): AsyncIterable<AIStreamChunk> {
    const systemPrompt = this.buildSystemPrompt(context);
    const groqTools = this.convertTools(tools);

    const formattedMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...messages.map(m => {
        if (m.role === 'user') return { role: 'user' as const, content: m.content };
        if (m.role === 'assistant') {
          return {
            role: 'assistant' as const,
            content: m.content,
            tool_calls: m.toolCalls?.map(tc => ({
              id: tc.id,
              type: 'function' as const,
              function: { name: tc.name, arguments: JSON.stringify(tc.arguments) },
            })),
          };
        }
        if (m.role === 'tool') {
          return { role: 'tool' as const, content: m.content, tool_call_id: m.toolCallId || 'call_default' };
        }
        return { role: 'system' as const, content: m.content };
      }),
    ];

    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages: formattedMessages,
      tools: groqTools.length > 0 ? groqTools : undefined,
      tool_choice: groqTools.length > 0 ? "auto" : undefined,
      max_tokens: this.maxTokens,
      temperature: 0.3,
      stream: true,
    });

    const toolCallBuffers = new Map<number, { id: string; name: string; args: string }>();

    for await (const chunk of stream) {
      const choice = chunk.choices[0];
      if (!choice) continue;

      if (choice.delta?.tool_calls) {
        for (const tc of choice.delta.tool_calls) {
          const index = tc.index ?? 0;
          if (!toolCallBuffers.has(index)) {
            toolCallBuffers.set(index, { id: tc.id || `call_${Date.now()}_${index}`, name: tc.function?.name || "", args: "" });
          }
          const buffer = toolCallBuffers.get(index)!;
          if (tc.id) buffer.id = tc.id;
          if (tc.function?.name) buffer.name = tc.function.name;
          if (tc.function?.arguments) buffer.args += tc.function.arguments;
        }
      }

      if (choice.delta?.content) {
        yield { type: "content", content: choice.delta.content };
      }

      if (choice.finish_reason === "tool_calls" || choice.finish_reason === "stop") {
        for (const buffer of Array.from(toolCallBuffers.values())) {
          if (buffer.name) {
            let parsedArgs = {};
            try {
              parsedArgs = JSON.parse(buffer.args || "{}");
            } catch {}
            yield {
              type: "tool_call",
              toolCall: {
                id: buffer.id,
                name: buffer.name,
                arguments: parsedArgs,
              },
            };
          }
        }
        toolCallBuffers.clear();

        yield {
          type: "done",
          conversationId: chunk.id,
          messageId: "msg_" + Date.now(),
        };
      }
    }
  }
}
