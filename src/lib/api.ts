import type { Design, ChatMessage, AppConfig } from './design-store';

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

// Generation API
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

// Config API
export async function fetchConfig(): Promise<AppConfig> {
  const res = await fetch('/api/config');
  if (!res.ok) throw new Error('Failed to fetch config');
  return res.json();
}

export async function updateConfig(data: {
  apiKey?: string;
  model?: string;
  theme?: string;
  language?: string;
  provider?: string;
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