import type { LLMPort } from "../ports/LLM";
import type { ToolRegistryPort } from "../ports/tool-handler";
import type { Message } from "../ports/types";

export class RunAgentUseCase {
  constructor(
    private readonly llm: LLMPort,
    private readonly tools: ToolRegistryPort,
    private readonly maxIterations = 5,
  ) {}

  async execute(
    history: Message[],
  ): Promise<{
    answer: string;
    messages: Message[];
    transactionId: string | null;
  }> {
    const messages = [...history];
    const tools = this.tools.getDefinitions();
    let transactionId: string | null = null;

    try {
      for (let i = 0; i < this.maxIterations; i++) {
        const res = await this.llm.chat({ messages, tools });

        if (
          res.finishReason === "stop" &&
          res.toolCalls.length === 0 &&
          res.content?.trim()
        ) {
          messages.push({ role: "assistant", content: res.content });
          return { answer: res.content, messages, transactionId };
        }
        if (res.finishReason !== "tool_calls" || res.toolCalls.length === 0) {
          throw new Error("El modelo no devolvió una respuesta completa.");
        }

        messages.push({
          role: "assistant",
          content: res.content,
          toolCalls: res.toolCalls,
        });
        for (const call of res.toolCalls) {
          let output: unknown;
          if (transactionId !== null) {
            output = {
              success: false,
              message: "Ya se registró un movimiento en esta petición.",
            };
          } else {
            try {
              output = await this.tools.execute(call.name, call.arguments);
              transactionId = getTransactionId(output);
            } catch {
              output = {
                success: false,
                message:
                  "No se pudo registrar el movimiento. Comprueba los datos.",
              };
            }
          }

          messages.push({
            role: "tool",
            toolCallId: call.id,
            name: call.name,
            content: JSON.stringify(output),
          });
        }
      }

      throw new Error("Se alcanzó el límite de iteraciones del agente.");
    } catch (error) {
      if (transactionId === null) throw error;

      const answer = `Movimiento registrado correctamente. ID: ${transactionId}.`;
      messages.push({ role: "assistant", content: answer });
      return { answer, messages, transactionId };
    }
  }
}

function getTransactionId(result: unknown): string | null {
  if (
    typeof result === "object" &&
    result !== null &&
    "success" in result &&
    result.success === true &&
    "transactionId" in result &&
    typeof result.transactionId === "string" &&
    result.transactionId.length > 0
  ) {
    return result.transactionId;
  }
  return null;
}
