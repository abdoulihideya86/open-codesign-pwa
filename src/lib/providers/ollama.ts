import type { ProviderConfig } from "./types";
import { registerProvider } from "./registry";

const ollamaProvider: ProviderConfig = {
  id: "ollama",
  name: "Ollama (Local)",
  provider: "ollama",
  wire: "openai",
  baseUrl: "http://localhost:11434/v1",
  defaultModel: "llama3",
  isBuiltIn: true,
  description: "Run models locally with Ollama — no API key needed",
  validateApiKey: () => true, // Ollama doesn't need an API key
};

registerProvider(ollamaProvider);
export { ollamaProvider };
