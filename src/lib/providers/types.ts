export type WireApi = "openai" | "anthropic" | "google";

export interface ProviderConfig {
  id: string;
  name: string;
  provider: string; // "anthropic" | "openai" | "google" | "ollama" | "openrouter" | "custom"
  wire: WireApi;
  baseUrl?: string;
  defaultModel: string;
  isBuiltIn: boolean;
  description?: string;
  validateApiKey?: (key: string) => boolean;
}

export interface ProviderInstance {
  id: string;
  name: string;
  provider: string;
  apiKey: string | null;
  baseUrl: string | null;
  defaultModel: string;
  isActive: boolean;
  isBuiltIn: boolean;
  wire: WireApi;
  httpHeaders: string | null;
  queryParams: string | null;
}

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
}
