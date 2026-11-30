// AI interfaces and contracts
// PHASE 02: No provider integration yet.
// Provider integration will be added in a future phase.

export interface AIProvider {
  readonly name: string;
  generateCompletion(input: { messages: Array<{ role: string; content: string }> }): Promise<string>;
}

export interface AIConfig {
  provider: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

export const defaultAIConfig: AIConfig = {
  provider: "openai",
  model: "gpt-4o-mini",
  temperature: 0.7,
  maxTokens: 1000,
};
