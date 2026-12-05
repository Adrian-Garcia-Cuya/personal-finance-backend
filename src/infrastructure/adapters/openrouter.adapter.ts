import z from "zod";
import type { LLMPort, LLMResponse } from "@/application/ports/LLM";
import type { Message } from "@/application/ports/types";

const responseSchema = z.object({
  choices: z.array(
    z.object({
      finish_reason: z.string().nullable(),
      message: z.object({
        content: z.string().nullish(),
        tool_calls: z
          .array(
            z.object({
              id: z.string().min(1),
              function: z.object({
                name: z.string().min(1),
                arguments: z.string(),
              }),
            }),
          )
          .nullish(),
      }),
    }),
  ),
});

const toolArgumentsSchema = z.record(z.string(), z.unknown());

export class OpenRouterAdapter implements LLMPort {
  constructor(
    private readonly apiKey: string,
    private readonly defaultModel = "anthropic/claude-sonnet-4.5",
    private readonly baseUrl = "https://openrouter.ai/api/v1",
  ) {}

  async chat({
    messages,
    tools,
    model,
    temperature,
  }: Parameters<LLMPort["chat"]>[0]): Promise<LLMResponse> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(20_000),
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model ?? this.defaultModel,
        temperature,
        messages: messages.map(this.toProviderMessage),
        tools: tools?.length
          ? tools.map((t) => ({
              type: "function",
              function: {
                name: t.name,
                description: t.description,
                parameters: t.parameters,
              },
            }))
          : undefined,
      }),
    });

    if (!res.ok) throw new Error(`OpenRouter returned HTTP ${res.status}`);

    const parsed = responseSchema.safeParse(await res.json());
    const choice = parsed.success ? parsed.data.choices[0] : undefined;
    if (!choice)
      throw new Error("OpenRouter returned an invalid chat response");

    return {
      content: choice.message.content ?? null,
      toolCalls: (choice.message.tool_calls ?? []).map((call) => ({
        id: call.id,
        name: call.function.name,
        arguments: parseToolArguments(call.function.arguments),
      })),
      finishReason: this.mapFinishReason(choice.finish_reason),
    };
  }

  private toProviderMessage(m: Message) {
    switch (m.role) {
      case "assistant":
        return {
          role: "assistant",
          content: m.content,
          tool_calls: m.toolCalls?.map((tc) => ({
            id: tc.id,
            type: "function",
            function: {
              name: tc.name,
              arguments: JSON.stringify(tc.arguments),
            },
          })),
        };
      case "tool":
        return { role: "tool", tool_call_id: m.toolCallId, content: m.content };
      default:
        return { role: m.role, content: m.content };
    }
  }

  private mapFinishReason(r: string | null): LLMResponse["finishReason"] {
    if (r === "tool_calls") return "tool_calls";
    if (r === "length") return "length";
    if (r === "stop") return "stop";
    return "error";
  }
}

function parseToolArguments(value: string): Record<string, unknown> {
  let data: unknown;
  try {
    data = JSON.parse(value);
  } catch {
    throw new Error("OpenRouter returned invalid JSON in tool arguments");
  }

  const parsed = toolArgumentsSchema.safeParse(data);
  if (!parsed.success)
    throw new Error("OpenRouter tool arguments must be an object");
  return parsed.data;
}
