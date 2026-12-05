import type { ToolDefinition } from "./types";

export interface ToolHandler {
  definition: ToolDefinition;
  execute(args: Record<string, unknown>): Promise<unknown>;
}

export interface ToolRegistryPort {
  getDefinitions(): ToolDefinition[];
  execute(name: string, args: Record<string, unknown>): Promise<unknown>;
}
