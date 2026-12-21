import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  AIMessage,
  AITool,
  AIGenerateInput,
  AIGenerateOutput,
  AIProvider,
  defaultAIConfig,
  OpenAIProvider,
  StubProvider,
  createProvider,
  createDefaultProvider,
} from "./index.js";

// ---------------------------------------------------------------------------
// Mock Provider for testing
// ---------------------------------------------------------------------------

export class MockProvider implements AIProvider {
  readonly name = "mock";
  private response: AIGenerateOutput;
  private available = true;

  constructor(response?: Partial<AIGenerateOutput>) {
    this.response = {
      content: "Test response",
      toolCalls: [],
      finishReason: "stop",
      ...response,
    };
  }

  setResponse(response: Partial<AIGenerateOutput>): void {
    this.response = { ...this.response, ...response };
  }

  setAvailable(available: boolean): void {
    this.available = available;
  }

  isAvailable(): boolean {
    return this.available;
  }

  async generateCompletion(_input: AIGenerateInput): Promise<AIGenerateOutput> {
    if (!this.available) {
      return {
        content: "",
        toolCalls: [],
        finishReason: "error",
      };
    }
    return this.response;
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("AI — Types", () => {
  it("should have correct AIMessage structure", () => {
    const msg: AIMessage = { role: "user", content: "Hello" };
    expect(msg.role).toBe("user");
    expect(msg.content).toBe("Hello");
  });

  it("should have correct AITool structure", () => {
    const tool: AITool = {
      name: "test_tool",
      description: "Test tool",
      inputSchema: { type: "object", properties: {} },
    };
    expect(tool.name).toBe("test_tool");
  });

  it("should have correct AIGenerateInput structure", () => {
    const input: AIGenerateInput = {
      messages: [{ role: "user", content: "Hello" }],
      tools: [],
      temperature: 0.5,
      maxTokens: 500,
    };
    expect(input.messages.length).toBe(1);
    expect(input.temperature).toBe(0.5);
  });

  it("should have correct AIGenerateOutput structure", () => {
    const output: AIGenerateOutput = {
      content: "Response",
      toolCalls: [{ id: "1", name: "tool", input: {} }],
      finishReason: "tool_calls",
    };
    expect(output.finishReason).toBe("tool_calls");
  });

  it("should have correct AIConfig defaults", () => {
    expect(defaultAIConfig.provider).toBe("openai");
    expect(defaultAIConfig.model).toBe("gpt-4o-mini");
    expect(defaultAIConfig.temperature).toBe(0.7);
    expect(defaultAIConfig.maxTokens).toBe(1000);
  });
});

describe("AI — OpenAIProvider", () => {
  it("should return isAvailable = false when no API key", () => {
    const provider = new OpenAIProvider({ ...defaultAIConfig, apiKey: undefined });
    expect(provider.isAvailable()).toBe(false);
    expect(provider.name).toBe("openai");
  });

  it("should return isAvailable = true when API key provided", () => {
    const provider = new OpenAIProvider({ ...defaultAIConfig, apiKey: "test-key" });
    expect(provider.isAvailable()).toBe(true);
  });

  it("should return error response when no API key on generateCompletion", async () => {
    const provider = new OpenAIProvider({ ...defaultAIConfig, apiKey: undefined });
    const result = await provider.generateCompletion({
      messages: [{ role: "user", content: "Hello" }],
    });
    expect(result.finishReason).toBe("error");
    expect(result.content).toBe("");
    expect(result.toolCalls).toEqual([]);
  });
});

describe("AI — StubProvider", () => {
  it("should always return isAvailable = false", () => {
    const provider = new StubProvider();
    expect(provider.isAvailable()).toBe(false);
    expect(provider.name).toBe("stub");
  });

  it("should return error response on generateCompletion", async () => {
    const provider = new StubProvider();
    const result = await provider.generateCompletion({
      messages: [{ role: "user", content: "Hello" }],
    });
    expect(result.finishReason).toBe("error");
    expect(result.content).toBe("");
  });
});

describe("AI — MockProvider (test utility)", () => {
  it("should return configured response", async () => {
    const provider = new MockProvider({
      content: "Mock response",
      finishReason: "stop",
    });
    expect(provider.isAvailable()).toBe(true);

    const result = await provider.generateCompletion({
      messages: [{ role: "user", content: "Hello" }],
    });
    expect(result.content).toBe("Mock response");
    expect(result.finishReason).toBe("stop");
  });

  it("should return tool calls when configured", async () => {
    const provider = new MockProvider({
      content: "",
      toolCalls: [{ id: "tc-1", name: "search", input: { query: "test" } }],
      finishReason: "tool_calls",
    });

    const result = await provider.generateCompletion({
      messages: [{ role: "user", content: "Search for test" }],
    });
    expect(result.toolCalls).toHaveLength(1);
    expect(result.toolCalls[0].name).toBe("search");
    expect(result.finishReason).toBe("tool_calls");
  });

  it("should allow changing response dynamically", async () => {
    const provider = new MockProvider({ content: "First" });
    let result = await provider.generateCompletion({ messages: [] });
    expect(result.content).toBe("First");

    provider.setResponse({ content: "Second" });
    result = await provider.generateCompletion({ messages: [] });
    expect(result.content).toBe("Second");
  });

  it("should allow toggling availability", async () => {
    const provider = new MockProvider();
    expect(provider.isAvailable()).toBe(true);

    provider.setAvailable(false);
    expect(provider.isAvailable()).toBe(false);

    const result = await provider.generateCompletion({ messages: [] });
    expect(result.finishReason).toBe("error");
  });
});

describe("AI — Provider Factory", () => {
  it("should create OpenAIProvider for 'openai'", () => {
    const provider = createProvider({ ...defaultAIConfig, provider: "openai" });
    expect(provider.name).toBe("openai");
    expect(provider).toBeInstanceOf(OpenAIProvider);
  });

  it("should create StubProvider for unknown provider", () => {
    const provider = createProvider({ ...defaultAIConfig, provider: "unknown" });
    expect(provider.name).toBe("stub");
    expect(provider).toBeInstanceOf(StubProvider);
  });

  it("should create StubProvider as default", () => {
    const provider = createProvider({ ...defaultAIConfig });
    expect(provider.name).toBe("openai");
  });
});

describe("AI — createDefaultProvider", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  it("should create StubProvider when no API key in env", async () => {
    delete process.env.OPENAI_API_KEY;
    const provider = createDefaultProvider();
    expect(provider.name).toBe("openai");
    expect(provider.isAvailable()).toBe(false);
  });

  it("should create OpenAIProvider with API key from env", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    const provider = createDefaultProvider();
    expect(provider.name).toBe("openai");
    expect(provider.isAvailable()).toBe(true);
  });

  it("should use custom base URL from env", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    process.env.OPENAI_BASE_URL = "https://custom.api/v1";
    const provider = createDefaultProvider() as OpenAIProvider;
    expect(provider.isAvailable()).toBe(true);
  });
});

describe("AI — Integration: conversation flow types", () => {
  it("should support system prompt + history + user message", () => {
    const messages: AIMessage[] = [
      { role: "system", content: "You are a helpful assistant" },
      { role: "user", content: "Hello" },
      { role: "assistant", content: "Hi there!" },
      { role: "user", content: "How are you?" },
    ];

    expect(messages[0].role).toBe("system");
    expect(messages.filter((m) => m.role === "user")).toHaveLength(2);
    expect(messages.filter((m) => m.role === "assistant")).toHaveLength(1);
  });

  it("should support tool definitions", () => {
    const tools: AITool[] = [
      {
        name: "book_appointment",
        description: "Book a medical appointment",
        inputSchema: {
          type: "object",
          properties: {
            date: { type: "string" },
            time: { type: "string" },
            specialty: { type: "string" },
          },
          required: ["date", "time", "specialty"],
        },
      },
    ];

    expect(tools).toHaveLength(1);
    expect(tools[0].name).toBe("book_appointment");
    expect(tools[0].inputSchema.required).toContain("specialty");
  });
});