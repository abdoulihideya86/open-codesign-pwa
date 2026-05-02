import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/config - Get app configuration
export async function GET() {
  try {
    let config = await db.appConfig.findUnique({ where: { id: 'default' } });

    if (!config) {
      config = await db.appConfig.create({
        data: { id: 'default' },
      });
    }

    // Don't expose the full API key
    const safeConfig = {
      ...config,
      apiKey: config.apiKey
        ? `${config.apiKey.slice(0, 4)}...${config.apiKey.slice(-4)}`
        : null,
      hasApiKey: !!config.apiKey,
    };

    return NextResponse.json(safeConfig);
  } catch (error) {
    console.error('Error fetching config:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب الإعدادات' },
      { status: 500 }
    );
  }
}

// PUT /api/config - Update app configuration
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { apiKey, model, theme, language, provider } = body;

    // Get current config to check if API key should be updated
    const currentConfig = await db.appConfig.findUnique({ where: { id: 'default' } });

    // Only update API key if it's a new full key (not masked)
    const shouldUpdateApiKey = apiKey && !apiKey.includes('...');
    const resolvedApiKey = shouldUpdateApiKey
      ? apiKey
      : currentConfig?.apiKey || null;

    const config = await db.appConfig.upsert({
      where: { id: 'default' },
      update: {
        ...(apiKey !== undefined && { apiKey: resolvedApiKey }),
        ...(model !== undefined && { model }),
        ...(theme !== undefined && { theme }),
        ...(language !== undefined && { language }),
        ...(provider !== undefined && { provider }),
      },
      create: {
        id: 'default',
        apiKey: resolvedApiKey,
        model: model || 'default',
        theme: theme || 'dark',
        language: language || 'ar',
        provider: provider || 'openai',
      },
    });

    const safeConfig = {
      ...config,
      apiKey: config.apiKey
        ? `${config.apiKey.slice(0, 4)}...${config.apiKey.slice(-4)}`
        : null,
      hasApiKey: !!config.apiKey,
    };

    return NextResponse.json(safeConfig);
  } catch (error) {
    console.error('Error updating config:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء تحديث الإعدادات' },
      { status: 500 }
    );
  }
}