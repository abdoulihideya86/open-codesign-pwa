import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/import/codex - Import Codex configuration
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { config } = body as { config: string };

    if (!config) {
      return NextResponse.json({ error: 'محتوى الإعدادات مطلوب' }, { status: 400 });
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(config);
    } catch {
      return NextResponse.json({ error: 'تنسيق JSON غير صالح' }, { status: 400 });
    }

    const importedProviders: Array<{ name: string; provider: string; defaultModel: string }> = [];

    // Parse Codex/OpenAI config format
    // Common formats:
    // 1. { "apiKey": "sk-...", "model": "gpt-4o" }
    // 2. { "openai_api_key": "sk-...", "model": "..." }
    // 3. { "api_key": "sk-...", "base_url": "...", "model": "..." }
    // 4. { "providers": { "openai": { "apiKey": "..." } } }

    const apiKey = (parsed.apiKey || parsed.openai_api_key || parsed.api_key || parsed.OPENAI_API_KEY) as string | undefined;
    const baseUrl = (parsed.baseUrl || parsed.base_url || parsed.BASE_URL) as string | undefined;
    const model = (parsed.model || parsed.defaultModel || parsed.MODEL) as string | undefined;

    if (apiKey && typeof apiKey === 'string') {
      let providerType = 'openai';
      let wire = 'openai';
      let defaultModel = model || 'gpt-4o';

      if (apiKey.startsWith('sk-ant-')) {
        providerType = 'anthropic';
        wire = 'anthropic';
        defaultModel = model || 'claude-sonnet-4-20250514';
      } else if (baseUrl && (baseUrl as string).includes('google')) {
        providerType = 'google';
        wire = 'google';
        defaultModel = model || 'gemini-2.5-pro';
      } else if (baseUrl && (baseUrl as string).includes('openrouter')) {
        providerType = 'openrouter';
        wire = 'openai';
        defaultModel = model || 'openai/gpt-4o';
      }

      const provider = await db.provider.create({
        data: {
          name: `Codex (مستورد)`,
          provider: providerType,
          apiKey,
          baseUrl: baseUrl || null,
          defaultModel,
          wire,
          isActive: true,
          isBuiltIn: false,
        },
      });
      importedProviders.push({
        name: provider.name,
        provider: provider.provider,
        defaultModel: provider.defaultModel,
      });
    }

    // Check for nested providers format
    if (parsed.providers && typeof parsed.providers === 'object') {
      const providers = parsed.providers as Record<string, Record<string, unknown>>;
      for (const [key, value] of Object.entries(providers)) {
        const pApiKey = (value.apiKey || value.api_key) as string | undefined;
        const pBaseUrl = (value.baseUrl || value.base_url) as string | undefined;
        const pModel = (value.model || value.defaultModel) as string | undefined;

        if (pApiKey) {
          let providerType = 'openai';
          let wire = 'openai';
          if (key.toLowerCase().includes('anthropic') || pApiKey.startsWith('sk-ant-')) {
            providerType = 'anthropic';
            wire = 'anthropic';
          } else if (key.toLowerCase().includes('google')) {
            providerType = 'google';
            wire = 'google';
          }

          const provider = await db.provider.create({
            data: {
              name: `${key} (مستورد)`,
              provider: providerType,
              apiKey: pApiKey,
              baseUrl: pBaseUrl || null,
              defaultModel: pModel || (providerType === 'anthropic' ? 'claude-sonnet-4-20250514' : providerType === 'google' ? 'gemini-2.5-pro' : 'gpt-4o'),
              wire,
              isActive: true,
              isBuiltIn: false,
            },
          });
          importedProviders.push({
            name: provider.name,
            provider: provider.provider,
            defaultModel: provider.defaultModel,
          });
        }
      }
    }

    // Check for environment-style keys
    if (!apiKey && parsed.OPENAI_API_KEY && typeof parsed.OPENAI_API_KEY === 'string') {
      const provider = await db.provider.create({
        data: {
          name: 'OpenAI (مستورد)',
          provider: 'openai',
          apiKey: parsed.OPENAI_API_KEY,
          baseUrl: (parsed.OPENAI_BASE_URL as string) || null,
          defaultModel: model || 'gpt-4o',
          wire: 'openai',
          isActive: true,
          isBuiltIn: false,
        },
      });
      importedProviders.push({
        name: provider.name,
        provider: provider.provider,
        defaultModel: provider.defaultModel,
      });
    }

    if (importedProviders.length === 0) {
      return NextResponse.json(
        { error: 'لم يتم العثور على إعدادات صالحة للاستيراد' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      imported: importedProviders,
      count: importedProviders.length,
    });
  } catch (error) {
    console.error('Import Codex config error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء استيراد الإعدادات' },
      { status: 500 }
    );
  }
}
