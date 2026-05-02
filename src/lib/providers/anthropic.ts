import type { ProviderConfig } from "./types";
import { registerProvider } from "./registry";

const anthropicProvider: ProviderConfig = {
  id: "anthropic",
  name: "Anthropic (Claude)",
  provider: "anthropic",
  wire: "anthropic",
  baseUrl: "https://api.anthropic.com",
  defaultModel: "claude-sonnet-4-20250514",
  isBuiltIn: true,
  description: "Claude models by Anthropic — excellent for design and code generation",
  validateApiKey: (key: string) => key.startsWith("sk-ant-"),
};

registerProvider(anthropicProvider);
export { anthropicProvider };
