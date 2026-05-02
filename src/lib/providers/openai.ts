import type { ProviderConfig } from "./types";
import { registerProvider } from "./registry";

const openaiProvider: ProviderConfig = {
  id: "openai",
  name: "OpenAI (GPT)",
  provider: "openai",
  wire: "openai",
  baseUrl: "https://api.openai.com/v1",
  defaultModel: "gpt-4o",
  isBuiltIn: true,
  description: "GPT models by OpenAI — powerful and versatile",
  validateApiKey: (key: string) => key.startsWith("sk-"),
};

registerProvider(openaiProvider);
export { openaiProvider };
