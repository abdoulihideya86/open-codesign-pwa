import type { Design, ChatMessage, AppConfig, StreamEvent, TweakSchema } from './design-store';

// Designs API
export async function fetchDesigns(): Promise<Design[]> {
  const res = await fetch('/api/designs');
  if (!res.ok) throw new Error('Failed to fetch designs');
  return res.json();
}

export async function createDesign(data: {
  name?: string;
  prompt?: string;
  htmlContent?: string;
}): Promise<Design> {
  const res = await fetch('/api/designs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create design');
  return res.json();
}

export async function updateDesign(
  id: string,
  data: { name?: string; htmlContent?: string; isStarred?: boolean; thumbnail?: string }
): Promise<Design> {
  const res = await fetch(`/api/designs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update design');
  return res.json();
}

export async function deleteDesign(id: string): Promise<void> {
  const res = await fetch(`/api/designs/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete design');
}

export async function fetchDesignMessages(
  id: string
): Promise<ChatMessage[]> {
  const res = await fetch(`/api/designs/${id}/messages`);
  if (!res.ok) throw new Error('Failed to fetch messages');
  return res.json();
}

// Generation API (non-streaming fallback)
export async function generateDesign(data: {
  prompt: string;
  designId?: string;
  model?: string;
}): Promise<{ html: string; title: string; tokens: number }> {
  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Generation failed');
  }
  return res.json();
}

// Streaming Generation API
export async function* streamGenerate(data: {
  prompt: string;
  designId?: string;
  model?: string;
}, abortSignal?: AbortSignal): AsyncGenerator<StreamEvent> {
  const res = await fetch('/api/generate-stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: abortSignal,
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Generation failed');
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error('No response body');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // Parse SSE data lines
    const lines = buffer.split('\n');
    buffer = lines.pop() || ''; // Keep incomplete line in buffer

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const jsonStr = line.slice(6).trim();
        if (!jsonStr) continue;

        try {
          const event = JSON.parse(jsonStr) as StreamEvent;
          yield event;
        } catch {
          // Skip malformed JSON
        }
      }
    }
  }

  // Process any remaining buffer
  if (buffer.startsWith('data: ')) {
    const jsonStr = buffer.slice(6).trim();
    if (jsonStr) {
      try {
        const event = JSON.parse(jsonStr) as StreamEvent;
        yield event;
      } catch {
        // Skip malformed JSON
      }
    }
  }
}

// Config API
export async function fetchConfig(): Promise<AppConfig> {
  const res = await fetch('/api/config');
  if (!res.ok) throw new Error('Failed to fetch config');
  return res.json();
}

export async function updateConfig(data: {
  model?: string;
  theme?: string;
  language?: string;
}): Promise<AppConfig> {
  const res = await fetch('/api/config', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update config');
  return res.json();
}

// Validate API Key
export async function validateApiKey(
  apiKey: string
): Promise<{ valid: boolean; error?: string }> {
  const res = await fetch('/api/validate-key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey }),
  });
  return res.json();
}

// Providers API
export async function fetchProviders(): Promise<{
  builtIn: Array<{
    id: string;
    name: string;
    provider: string;
    wire: string;
    baseUrl: string | null;
    defaultModel: string;
    isBuiltIn: boolean;
    description?: string;
  }>;
  custom: Array<{
    id: string;
    name: string;
    provider: string;
    apiKey: string | null;
    baseUrl: string | null;
    defaultModel: string;
    isActive: boolean;
    isBuiltIn: boolean;
    wire: string;
    httpHeaders: string | null;
    queryParams: string | null;
    hasApiKey: boolean;
  }>;
}> {
  const res = await fetch('/api/providers');
  if (!res.ok) throw new Error('Failed to fetch providers');
  return res.json();
}

export async function createProvider(data: {
  name: string;
  provider: string;
  apiKey?: string;
  baseUrl?: string;
  defaultModel: string;
  wire?: string;
  httpHeaders?: Record<string, string>;
  queryParams?: Record<string, string>;
}): Promise<unknown> {
  const res = await fetch('/api/providers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create provider');
  return res.json();
}

export async function updateProvider(
  id: string,
  data: {
    name?: string;
    apiKey?: string;
    baseUrl?: string;
    defaultModel?: string;
    isActive?: boolean;
    wire?: string;
  }
): Promise<unknown> {
  const res = await fetch(`/api/providers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update provider');
  return res.json();
}

export async function deleteProvider(id: string): Promise<void> {
  const res = await fetch(`/api/providers/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete provider');
}

export async function testProvider(id: string): Promise<{
  valid: boolean;
  message: string;
}> {
  const res = await fetch(`/api/providers/${id}/test`, { method: 'POST' });
  return res.json();
}

export async function fetchProviderModels(id: string): Promise<{
  models: Array<{ id: string; name: string; provider: string }>;
}> {
  const res = await fetch(`/api/providers/${id}/models`);
  if (!res.ok) throw new Error('Failed to fetch models');
  return res.json();
}

// Apply Comment API
export async function applyComment(data: {
  designId: string;
  html: string;
  comment: string;
  selection: {
    elementPath: string;
    elementText: string;
    rect: { x: number; y: number; width: number; height: number };
  };
  model?: string;
}): Promise<{ html: string }> {
  const res = await fetch('/api/apply-comment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to apply comment');
  }
  return res.json();
}

// Image Generation API
export async function generateImage(data: {
  prompt: string;
  size?: string;
}): Promise<{ base64: string; url: string; isPlaceholder?: boolean }> {
  const res = await fetch('/api/generate-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to generate image');
  }
  return res.json();
}

// Snapshots API
export async function fetchSnapshots(designId: string): Promise<Array<{
  id: string;
  designId: string;
  htmlContent: string;
  label: string | null;
  createdAt: string;
}>> {
  const res = await fetch(`/api/designs/${designId}/snapshots`);
  if (!res.ok) throw new Error('Failed to fetch snapshots');
  return res.json();
}

export async function createSnapshot(data: {
  designId: string;
  htmlContent: string;
  label?: string;
}): Promise<{
  id: string;
  designId: string;
  htmlContent: string;
  label: string | null;
  createdAt: string;
}> {
  const res = await fetch(`/api/designs/${data.designId}/snapshots`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ htmlContent: data.htmlContent, label: data.label }),
  });
  if (!res.ok) throw new Error('Failed to create snapshot');
  return res.json();
}

export async function deleteSnapshot(id: string): Promise<void> {
  const res = await fetch(`/api/snapshots/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete snapshot');
}

// Duplicate Design API
export async function duplicateDesign(id: string): Promise<Design> {
  const res = await fetch(`/api/designs/${id}`);
  if (!res.ok) throw new Error('Failed to fetch design');
  const design = await res.json();
  const newDesign = await createDesign({
    name: `${design.name} (نسخة)`,
    prompt: design.prompt,
    htmlContent: design.htmlContent,
  });
  return newDesign;
}
