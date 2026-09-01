import { describe, it, expect } from 'vitest';
import { TOOL_DEFINITIONS } from '@/lib/ai/types';

describe('AI Engine Tool Definitions', () => {
  it('includes core service dispatch tools for Groq LLM', () => {
    const toolNames = TOOL_DEFINITIONS.map(t => t.name);

    expect(toolNames).toContain('get_resort_information');
    expect(toolNames).toContain('create_housekeeping_request');
    expect(toolNames).toContain('create_maintenance_request');
    expect(toolNames).toContain('create_room_service_request');
    expect(toolNames).toContain('get_service_request_status');
  });

  it('validates get_service_request_status tool schema', () => {
    const statusTool = TOOL_DEFINITIONS.find(t => t.name === 'get_service_request_status');
    expect(statusTool).toBeDefined();
    expect(statusTool?.description).toContain('Never ask guest for a request ID');
  });
});
