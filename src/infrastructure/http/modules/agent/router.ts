import { Hono } from "hono";
import type { AgentController } from "./agent.controller";

export const createAgentRouter = (controller: AgentController) => {
  const agentRouter = new Hono();
  agentRouter.post("/chat", ...controller.chat);
  return agentRouter;
};
