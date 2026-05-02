import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getProvider as getBuiltInProvider } from '@/lib/providers/registry';
import "@/lib/providers"; // Initialize provider registry

// GET /api/providers/[id]/models - List available models for a provider
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // First check the database
    const dbProvider = await db.provider.findUnique({ where: { id } });

    if (dbProvider) {
      // Try to dynamically fetch models from the provider's API
      try {
        const dynamicModels = await fetchModelsFromProvider(dbProvider);
        if (dynamicModels.length > 0) {
          return NextResponse.json({ models: dynamicModels, source: 'api' });
        }
      } catch {
        // Fall through to static list
      }

      // Return predefined models based on provider type
      const models = getModelsForProvider(dbProvider.provider, dbProvider.defaultModel);
      return NextResponse.json({ models, source: 'static' });
    }

    // Check the built-in registry
    const builtInProvider = getBuiltInProvider(id);
    if (builtInProvider) {
      const models = getModelsForProvider(builtInProvider.provider, builtInProvider.defaultModel);
      return NextResponse.json({ models, source: 'static' });
    }

    return NextResponse.json(
      { error: 'المزود غير موجود' },
      { status: 404 }
    );
  } catch (error) {
    console.error('Error fetching models:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب النماذج' },
      { status: 500 }
    );
  }
}

async function fetchModelsFromProvider(provider: {
  provider: string;
  apiKey: string | null;
  baseUrl: string | null;
  defaultModel: string;
}): Promise<Array<{ id: string; name: string; provider: string }>> {
  const { provider: type, apiKey, baseUrl, defaultModel } = provider;

  switch (type) {
    case 'openai': {
      const url = baseUrl
        ? `${baseUrl.replace(/\/$/, '')}/models`
        : 'https://api.openai.com/v1/models';
      const res = await fetch(url, {
        headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`OpenAI API returned ${res.status}`);
      const data = await res.json();
      return (data.data || [])
        .filter((m: { id: string }) => !m.id.startsWith('ft:') && !m.id.includes(':'))
        .map((m: { id: string }) => ({
          id: m.id,
          name: m.id,
          provider: 'openai',
        }))
        .slice(0, 50);
    }

    case 'anthropic': {
      // Anthropic doesn't have a models API, return static list
      return [];
    }

    case 'google': {
      const url = baseUrl
        ? `${baseUrl.replace(/\/$/, '')}/models`
        : 'https://generativelanguage.googleapis.com/v1beta/models';
      const separator = url.includes('?') ? '&' : '?';
      const res = await fetch(`${url}${separator}key=${apiKey || ''}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Google API returned ${res.status}`);
      const data = await res.json();
      return (data.models || [])
        .filter((m: { supportedGenerationMethods: string[] }) =>
          m.supportedGenerationMethods?.includes('generateContent')
        )
        .map((m: { name: string; displayName: string }) => ({
          id: m.name.replace('models/', ''),
          name: m.displayName || m.name.replace('models/', ''),
          provider: 'google',
        }));
    }

    case 'ollama': {
      const url = baseUrl
        ? `${baseUrl.replace(/\/$/, '')}/api/tags`
        : 'http://localhost:11434/api/tags';
      const res = await fetch(url, {
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Ollama API returned ${res.status}`);
      const data = await res.json();
      return (data.models || [])
        .map((m: { name: string; model: string; size: number }) => ({
          id: m.name || m.model,
          name: m.name || m.model,
          provider: 'ollama',
        }));
    }

    case 'openrouter': {
      const url = baseUrl
        ? `${baseUrl.replace(/\/$/, '')}/api/v1/models`
        : 'https://openrouter.ai/api/v1/models';
      const res = await fetch(url, {
        headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`OpenRouter API returned ${res.status}`);
      const data = await res.json();
      return (data.data || [])
        .map((m: { id: string; name: string; context_length?: number }) => ({
          id: m.id,
          name: m.name || m.id,
          provider: 'openrouter',
        }))
        .slice(0, 50);
    }

    default:
      return [];
  }
}

function getModelsForProvider(
  providerType: string,
  defaultModel: string
): Array<{ id: string; name: string; provider: string }> {
  const modelMap: Record<string, Array<{ id: string; name: string; provider: string }>> = {
    anthropic: [
      { id: "claude-sonnet-4-20250514", name: "Claude Sonnet 4", provider: "anthropic" },
      { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet", provider: "anthropic" },
      { id: "claude-3-5-haiku-20241022", name: "Claude 3.5 Haiku", provider: "anthropic" },
      { id: "claude-3-opus-20240229", name: "Claude 3 Opus", provider: "anthropic" },
    ],
    openai: [
      { id: "gpt-4o", name: "GPT-4o", provider: "openai" },
      { id: "gpt-4o-mini", name: "GPT-4o Mini", provider: "openai" },
      { id: "gpt-4-turbo", name: "GPT-4 Turbo", provider: "openai" },
      { id: "o1", name: "o1", provider: "openai" },
      { id: "o1-mini", name: "o1 Mini", provider: "openai" },
    ],
    google: [
      { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", provider: "google" },
      { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", provider: "google" },
      { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", provider: "google" },
    ],
    ollama: [
      { id: "llama3", name: "Llama 3", provider: "ollama" },
      { id: "llama3.1", name: "Llama 3.1", provider: "ollama" },
      { id: "mistral", name: "Mistral", provider: "ollama" },
      { id: "codellama", name: "Code Llama", provider: "ollama" },
      { id: "qwen2.5-coder", name: "Qwen 2.5 Coder", provider: "ollama" },
    ],
    openrouter: [
      { id: "anthropic/claude-sonnet-4-20250514", name: "Claude Sonnet 4", provider: "openrouter" },
      { id: "openai/gpt-4o", name: "GPT-4o", provider: "openrouter" },
      { id: "google/gemini-2.5-pro", name: "Gemini 2.5 Pro", provider: "openrouter" },
      { id: "meta-llama/llama-3.1-405b-instruct", name: "Llama 3.1 405B", provider: "openrouter" },
    ],
  };

  const models = [...(modelMap[providerType] || [])];

  // If the default model is not in the list, add it
  if (!models.find((m) => m.id === defaultModel)) {
    models.unshift({
      id: defaultModel,
      name: defaultModel,
      provider: providerType,
    });
  }

  return models;
}
