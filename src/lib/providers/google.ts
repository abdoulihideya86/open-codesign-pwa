import type { ProviderConfig } from "./types";
import { registerProvider } from "./registry";

const googleProvider: ProviderConfig = {
  id: "google",
  name: "Google (Gemini)",
  provider: "google",
  wire: "google",
  baseUrl: "https://generativelanguage.googleapis.com",
  defaultModel: "gemini-2.5-pro",
  isBuiltIn: true,
  description: "Gemini models by Google — multimodal AI capabilities",
  validateApiKey: (key: string) => key.length >= 20,
};

registerProvider(googleProvider);
export { googleProvider };
