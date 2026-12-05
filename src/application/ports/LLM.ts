import type { Message, ToolCall, ToolDefinition } from "./types";

export type LLMResponse = {
  content: string | null;
  toolCalls: ToolCall[];
  finishReason: "stop" | "tool_calls" | "length" | "error";
};

export interface LLMPort {
  chat(params: {
    messages: Message[];
    tools?: ToolDefinition[];
    model?: string;
    temperature?: number;
  }): Promise<LLMResponse>;
}
