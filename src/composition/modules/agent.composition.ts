import type { ToolRegistryPort } from "@/application/ports/tool-handler";
import { RunAgentUseCase } from "@/application/useCases/run-agent.usecase";
import { OpenRouterAdapter } from "@/infrastructure/adapters/openrouter.adapter";
import { AgentController } from "@/infrastructure/http/modules/agent/agent.controller";

export const buildAgentComposition = (deps: {
  createTransactionToolRegistry: (userId: string) => ToolRegistryPort;
}) => {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return new AgentController();

  const llm = new OpenRouterAdapter(apiKey, process.env.OPENROUTER_MODEL?.trim() || undefined);
  return new AgentController((userId) =>
    new RunAgentUseCase(llm, deps.createTransactionToolRegistry(userId)),
  );
};
