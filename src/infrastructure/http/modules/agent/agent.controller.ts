import { getBunServer } from "hono/bun";
import type { RunAgentUseCase } from "@/application/useCases/run-agent.usecase";
import { factory } from "../../factory";
import { schemaValidator } from "../../middlewares/schema-validator.middleware";
import { ChatSchema } from "../../schemas/agent/chat.schema";

const systemPrompt = `Eres el asistente de registro de movimientos financieros.
Registra un solo gasto, ingreso o transferencia cuando el usuario lo pida explícitamente
ahora o esté respondiendo a una aclaración pendiente de ese pedido. No repitas un registro del historial.
Pregunta por los datos requeridos que falten o sean ambiguos. No inventes importes, fechas,
cuentas ni categorías. Confirma el registro solo si la herramienta devuelve success: true
y transactionId. Si la herramienta no guarda el movimiento, no afirmes que se registró.
Responde en el idioma del usuario.`;

export class AgentController {
  constructor(
    private readonly createAgent?: (userId: string) => RunAgentUseCase,
  ) {}

  chat = factory.createHandlers(
    schemaValidator("json", ChatSchema),
    async (c) => {
      if (!this.createAgent) {
        return c.json({ success: false, message: "El chat no está configurado." }, 503);
      }

      if (c.env) getBunServer<Bun.Server<unknown>>(c)?.timeout?.(c.req.raw, 120);

      const { message, history } = c.req.valid("json");
      const agent = this.createAgent(c.get("userId"));
      const { answer, transactionId } = await agent.execute([
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: message },
      ]);
      return c.json({ success: true, answer, transactionId });
    },
  );
}
