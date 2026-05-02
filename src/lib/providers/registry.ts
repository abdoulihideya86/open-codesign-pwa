import type { ProviderConfig } from "./types";

const registry = new Map<string, ProviderConfig>();

export function registerProvider(config: ProviderConfig): void {
  registry.set(config.id, config);
}

export function getProvider(id: string): ProviderConfig | undefined {
  return registry.get(id);
}

export function listProviders(): ProviderConfig[] {
  return Array.from(registry.values());
}

export function clearRegistry(): void {
  registry.clear();
}

export function findProviderByType(type: string): ProviderConfig | undefined {
  return Array.from(registry.values()).find((p) => p.provider === type);
}
