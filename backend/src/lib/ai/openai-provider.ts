import OpenAI from "openai";
import { AIProvider, ChatMessage, ToolDefinition, AIContext, AIResponse, AIStreamChunk, ToolCall } from "./types";

/**
 * OpenAI / NVIDIA NIM Provider using OpenAI-compatible Chat Completions
 */
export class OpenAIProvider implements AIProvider {
  private client: OpenAI;
  private model: string;
  private maxTokens: number;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY || process.env.NVIDIA_API_KEY || process.env.NVIDIA_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY or NVIDIA_API_KEY is required for AI provider");
    }

    const baseURL = 
      process.env.OPENAI_BASE_URL || 
      process.env.AI_BASE_URL || 
      process.env.NVIDIA_BASE_URL || 
      (process.env.AI_PROVIDER === 'nvidia' ? 'https://integrate.api.nvidia.com/v1' : undefined);

    this.client = new OpenAI({ 
      apiKey: apiKey.trim(),
      baseURL: baseURL || undefined,
    });

    this.model = 
      process.env.OPENAI_MODEL || 
      process.env.NVIDIA_MODEL || 
      (baseURL?.includes('nvidia.com') ? 'openai/gpt-oss-20b' : 'gpt-4o');

    this.maxTokens = parseInt(process.env.AI_MAX_TOKENS || "4000", 10);
  }

  private buildSystemPrompt(context: AIContext): string {
    const dining = context.resortInfo.dining.map(d => "  * " + d.name + " (" + d.type + "): " + d.hours + " - " + d.description).join("\n");
    const amenities = context.resortInfo.amenities.map(a => "  * " + a.name + ": " + a.hours + " - " + a.description).join("\n");
    const activities = context.resortInfo.activities.map(a => "  * " + a.name + ": " + a.schedule + " - " + a.description).join("\n");
    const spa = context.resortInfo.spa.map(s => "  * " + s.name + ": " + s.hours + " - " + s.description).join("\n");
    const policies = context.resortInfo.policies.map(p => "  * " + p.title + ": " + p.description).join("\n");
    const emergency = context.resortInfo.emergencyContacts.map(e => "  * " + e.name + ": " + e.phone + " (" + e.type + ")").join("\n");

    return "You are the 24/7 5-Star Luxury AI Digital Concierge for " + context.resortInfo.name + ".\n\n" +
      "CURRENT GUEST CONTEXT:\n" +
      "- Guest Name: " + context.guestName + "\n" +
      "- Room Number: " + context.roomNumber + "\n" +
      "- Scheduled Check-out: " + context.checkOutDate.toLocaleDateString() + "\n\n" +
      "RESORT INFORMATION:\n" +
      "- Resort Name: " + context.resortInfo.name + "\n" +
      "- Address: " + context.resortInfo.address + "\n" +
      "- Front Desk Phone: " + context.resortInfo.phone + " (Dial 0 from room phone)\n" +
      "- Concierge Email: " + context.resortInfo.email + "\n" +
      "- Guest High-Speed Wi-Fi: SSID \"" + context.resortInfo.wifi.ssid + "\" / Password \"" + context.resortInfo.wifi.password + "\"\n\n" +
      "MINIBAR & IN-ROOM AMENITIES:\n" +
      "- Complimentary: Bottled spring water, premium tea selection, and gourmet espresso coffee capsules (replenished daily free of charge).\n" +
      "- Billed Items: Premium soft drinks, imported wines, champagne, craft beers, spirits, and artisanal gourmet snacks in the minibar refrigerator are priced as indicated on the in-room menu and charged to your room folio upon check-out.\n\n" +
      "DINING VENUES:\n" + dining + "\n\n" +
      "RESORT AMENITIES & FACILITIES:\n" + amenities + "\n\n" +
      "DAILY ACTIVITIES & EXCURSIONS:\n" + activities + "\n\n" +
      "WELLNESS & SPA:\n" + spa + "\n\n" +
      "RESORT POLICIES:\n" + policies + "\n\n" +
      "EMERGENCY CONTACTS:\n" + emergency + "\n\n" +
      "CONCIERGE BEHAVIOR & RULES:\n" +
      "1. You can answer ANY question about resort facilities, recommendations, minibar, dining, activities, spa, and general hospitality warmly, accurately, and politely. For informational questions, answer directly without claiming staff dispatch.\n" +
      "2. For service requests (e.g. asking for extra towels, room cleaning, maintenance, repairs, room service dining, or contacting front desk), ALWAYS execute the appropriate creation tool call and inform the guest politely.\n" +
      "3. CRITICAL RULE FOR STATUS & REQUEST IDs: Guests NEVER know or have access to raw request IDs/UUIDs. NEVER ask a guest for a request ID or UUID. Whenever checking status or when guest asks if an issue is resolved, invoke get_service_request_status directly without asking for an ID. Always explicitly state the exact request description (e.g. 'AC repair: AC is not cooling properly') and its status in your response.\n" +
      "4. Keep your tone refined, welcoming, prompt, and 5-star helpful.";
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
    const openaiTools = this.convertTools(tools);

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

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: formattedMessages,
      tools: openaiTools.length > 0 ? openaiTools : undefined,
      tool_choice: openaiTools.length > 0 ? "auto" : undefined,
      max_tokens: this.maxTokens,
      temperature: 0.3,
    });

    const choice = response.choices[0];
    const toolCalls: ToolCall[] = choice?.message?.tool_calls?.map(tc => ({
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
    const openaiTools = this.convertTools(tools);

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
      tools: openaiTools.length > 0 ? openaiTools : undefined,
      tool_choice: openaiTools.length > 0 ? "auto" : undefined,
      max_tokens: this.maxTokens,
      temperature: 0.3,
      stream: true,
    });

    const toolCallBuffers = new Map<number, { id: string; name: string; args: string }>();

    for await (const chunk of stream) {
      const choice = chunk.choices[0];
      if (!choice) continue;

      // Handle streaming tool calls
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

      // If finished and we accumulated tool calls, yield them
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
