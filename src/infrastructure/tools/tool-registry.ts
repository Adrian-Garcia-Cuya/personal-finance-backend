import type {
  ToolHandler,
  ToolRegistryPort,
} from "@/application/ports/tool-handler";

export class InMemoryToolRegistry implements ToolRegistryPort {
  private tools = new Map<string, ToolHandler>();

  constructor(handlers: ToolHandler[]) {
    handlers.forEach((h) => this.tools.set(h.definition.name, h));
  }

  getDefinitions() {
    return [...this.tools.values()].map((t) => t.definition);
  }

  async execute(name: string, args: Record<string, unknown>) {
    const tool = this.tools.get(name);
    if (!tool) throw new Error(`Unknown tool: ${name}`);
    return tool.execute(args);
  }
}
