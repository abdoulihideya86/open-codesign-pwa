import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/import/claude-code - Import Claude Code configuration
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

    // Parse Claude Code config format
    // Common formats:
    // 1. { "apiKey": "sk-ant-...", "model": "claude-..." }
    // 2. { "apiKeys": { "anthropic": "sk-ant-..." }, "models": { ... } }
    // 3. { "providers": [{ "name": "...", "apiKey": "...", "model": "..." }] }

    if (parsed.apiKey && typeof parsed.apiKey === 'string') {
      // Simple format with single API key
      const model = (parsed.model as string) || 'claude-sonnet-4-20250514';
      const provider = await db.provider.create({
        data: {
          name: 'Claude (مستورد)',
          provider: 'anthropic',
          apiKey: parsed.apiKey,
          defaultModel: model,
          wire: 'anthropic',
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

    if (parsed.apiKeys && typeof parsed.apiKeys === 'object') {
      const apiKeys = parsed.apiKeys as Record<string, string>;
      for (const [key, value] of Object.entries(apiKeys)) {
        if (typeof value === 'string' && value.startsWith('sk-')) {
          let providerType = 'openai';
          let wire = 'openai';
          let model = 'gpt-4o';

          if (key.toLowerCase().includes('anthropic') || value.startsWith('sk-ant-')) {
            providerType = 'anthropic';
            wire = 'anthropic';
            model = 'claude-sonnet-4-20250514';
          } else if (key.toLowerCase().includes('google')) {
            providerType = 'google';
            wire = 'google';
            model = 'gemini-2.5-pro';
          }

          const provider = await db.provider.create({
            data: {
              name: `${key} (مستورد)`,
              provider: providerType,
              apiKey: value,
              defaultModel: model,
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

    if (parsed.providers && Array.isArray(parsed.providers)) {
      for (const p of parsed.providers as Array<Record<string, unknown>>) {
        if (p.apiKey || p.baseUrl) {
          const providerType = (p.provider as string) || (p.type as string) || 'openai';
          const wire = providerType === 'anthropic' ? 'anthropic' : providerType === 'google' ? 'google' : 'openai';
          const provider = await db.provider.create({
            data: {
              name: (p.name as string) || `مزود مستورد`,
              provider: providerType,
              apiKey: (p.apiKey as string) || null,
              baseUrl: (p.baseUrl as string) || null,
              defaultModel: (p.model as string) || (p.defaultModel as string) || 'gpt-4o',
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
    console.error('Import Claude Code config error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء استيراد الإعدادات' },
      { status: 500 }
    );
  }
}
