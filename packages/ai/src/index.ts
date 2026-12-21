// AI provider interface and implementation — PHASE 09
// Interchangeable AI provider abstraction. The LLM never has direct access
// to Prisma, SQL, Redis, or environment variables. All operations go through
// explicitly authorized backend tools.

// Node.js global declarations (tsconfig has "types": [])
declare const fetch: (input: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; text: () => Promise<string>; json: () => Promise<any> }>;
declare const process: { env: Record<string, string | undefined> };

export interface AIMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
}

export interface AITool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface AIGenerateInput {
  messages: AIMessage[];
  tools?: AITool[];
  temperature?: number;
  maxTokens?: number;
}

export interface AIGenerateOutput {
  content: string;
  toolCalls: Array<{
    id: string;
    name: string;
    input: Record<string, unknown>;
  }>;
  finishReason: "stop" | "tool_calls" | "length" | "error";
}

export interface AIConfig {
  provider: string;
  model: string;
  temperature: number;
  maxTokens: number;
  apiKey?: string;
  baseUrl?: string;
}

export interface AIProvider {
  readonly name: string;
  generateCompletion(input: AIGenerateInput): Promise<AIGenerateOutput>;
  isAvailable(): boolean;
}

export const defaultAIConfig: AIConfig = {
  provider: "openai",
  model: "gpt-4o-mini",
  temperature: 0.7,
  maxTokens: 1000,
};

// ---------------------------------------------------------------------------
// OpenAI provider (native fetch, no SDK dependency)
// ---------------------------------------------------------------------------

export class OpenAIProvider implements AIProvider {
  readonly name = "openai";
  private readonly apiKey: string | undefined;
  private readonly model: string;
  private readonly baseUrl: string;

  constructor(config: AIConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
    this.baseUrl = config.baseUrl ?? "https://api.openai.com/v1";
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async generateCompletion(input: AIGenerateInput): Promise<AIGenerateOutput> {
    if (!this.apiKey) {
      return {
        content: "",
        toolCalls: [],
        finishReason: "error",
      };
    }

    const systemMessages = input.messages.filter((m) => m.role === "system");
    const nonSystemMessages = input.messages.filter((m) => m.role !== "system");

    const body: Record<string, unknown> = {
      model: this.model,
      messages: [
        ...systemMessages.map((m) => ({ role: m.role, content: m.content })),
        ...nonSystemMessages.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: input.temperature ?? 0.7,
      max_tokens: input.maxTokens ?? 1000,
    };

    if (input.tools && input.tools.length > 0) {
      body["tools"] = input.tools.map((t) => ({
        type: "function",
        function: {
          name: t.name,
          description: t.description,
          parameters: t.inputSchema,
        },
      }));
      body["tool_choice"] = "auto";
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(`OpenAI API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const choice = data.choices?.[0];
    const message = choice?.message;

    const toolCalls: AIGenerateOutput["toolCalls"] = [];
    if (message?.tool_calls) {
      for (const tc of message.tool_calls) {
        toolCalls.push({
          id: tc.id,
          name: tc.function?.name ?? "",
          input: tc.function?.arguments
            ? (JSON.parse(tc.function.arguments) as Record<string, unknown>)
            : {},
        });
      }
    }

    return {
      content: message?.content ?? "",
      toolCalls,
      finishReason: choice?.finish_reason === "tool_calls" ? "tool_calls" : "stop",
    };
  }
}

// ---------------------------------------------------------------------------
// Stub provider (no API key — fails gracefully, never simulates AI)
// ---------------------------------------------------------------------------

export class StubProvider implements AIProvider {
  readonly name = "stub";

  isAvailable(): boolean {
    return false;
  }

  async generateCompletion(): Promise<AIGenerateOutput> {
    return {
      content: "",
      toolCalls: [],
      finishReason: "error",
    };
  }
}

// ---------------------------------------------------------------------------
// Provider factory
// ---------------------------------------------------------------------------

export function createProvider(config: AIConfig): AIProvider {
  switch (config.provider) {
    case "openai":
      return new OpenAIProvider(config);
    default:
      return new StubProvider();
  }
}

// ---------------------------------------------------------------------------
// Default provider (from env, fails gracefully without key)
// ---------------------------------------------------------------------------

export function createDefaultProvider(): AIProvider {
  const apiKey = process.env.OPENAI_API_KEY;
  const config: AIConfig = {
    provider: defaultAIConfig.provider,
    model: defaultAIConfig.model,
    temperature: defaultAIConfig.temperature,
    maxTokens: defaultAIConfig.maxTokens,
  };
  if (apiKey) {
    config.apiKey = apiKey;
  }
  const baseUrl = process.env.OPENAI_BASE_URL;
  if (baseUrl) {
    config.baseUrl = baseUrl;
  }
  return createProvider(config);
}

export * from "./agent.js";
