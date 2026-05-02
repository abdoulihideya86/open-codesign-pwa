import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/import/gemini - Import Gemini CLI configuration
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

    // Parse Gemini CLI config format
    // Common formats:
    // 1. { "apiKey": "AIza...", "model": "gemini-2.5-pro" }
    // 2. { "api_key": "AIza...", "model": "..." }
    // 3. { "GOOGLE_API_KEY": "AIza...", "model": "..." }
    // 4. { "gemini": { "apiKey": "AIza...", "model": "..." } }

    const apiKey = (parsed.apiKey || parsed.api_key || parsed.GOOGLE_API_KEY || parsed.key) as string | undefined;
    const model = (parsed.model || parsed.defaultModel || parsed.MODEL) as string | undefined;

    if (apiKey && typeof apiKey === 'string') {
      const provider = await db.provider.create({
        data: {
          name: 'Gemini (مستورد)',
          provider: 'google',
          apiKey,
          defaultModel: model || 'gemini-2.5-pro',
          wire: 'google',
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

    // Check for nested gemini key
    if (parsed.gemini && typeof parsed.gemini === 'object') {
      const gemini = parsed.gemini as Record<string, unknown>;
      const gApiKey = (gemini.apiKey || gemini.api_key || gemini.key) as string | undefined;
      const gModel = (gemini.model || gemini.defaultModel) as string | undefined;

      if (gApiKey) {
        const provider = await db.provider.create({
          data: {
            name: 'Gemini (مستورد)',
            provider: 'google',
            apiKey: gApiKey,
            defaultModel: gModel || 'gemini-2.5-pro',
            wire: 'google',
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

    // Check for Vertex AI format
    if (parsed.vertexAI && typeof parsed.vertexAI === 'object') {
      const vertex = parsed.vertexAI as Record<string, unknown>;
      const vApiKey = (vertex.apiKey || vertex.api_key) as string | undefined;
      const vModel = (vertex.model || vertex.defaultModel) as string | undefined;
      const vBaseUrl = (vertex.baseUrl || vertex.endpoint) as string | undefined;

      if (vApiKey) {
        const provider = await db.provider.create({
          data: {
            name: 'Vertex AI (مستورد)',
            provider: 'google',
            apiKey: vApiKey,
            baseUrl: vBaseUrl || null,
            defaultModel: vModel || 'gemini-2.5-pro',
            wire: 'google',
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
    console.error('Import Gemini config error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء استيراد الإعدادات' },
      { status: 500 }
    );
  }
}
