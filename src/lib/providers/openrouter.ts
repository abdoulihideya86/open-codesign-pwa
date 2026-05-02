import type { ProviderConfig } from "./types";
import { registerProvider } from "./registry";

const openrouterProvider: ProviderConfig = {
  id: "openrouter",
  name: "OpenRouter",
  provider: "openrouter",
  wire: "openai",
  baseUrl: "https://openrouter.ai/api/v1",
  defaultModel: "anthropic/claude-sonnet-4-20250514",
  isBuiltIn: true,
  description: "Access multiple AI providers through OpenRouter",
  validateApiKey: (key: string) => key.startsWith("sk-or-"),
};

registerProvider(openrouterProvider);
export { openrouterProvider };
