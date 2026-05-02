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

    return NextResponse.json(config);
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
    const { model, theme, language } = body;

    const config = await db.appConfig.upsert({
      where: { id: 'default' },
      update: {
        ...(model !== undefined && { model }),
        ...(theme !== undefined && { theme }),
        ...(language !== undefined && { language }),
      },
      create: {
        id: 'default',
        model: model || 'default',
        theme: theme || 'dark',
        language: language || 'ar',
      },
    });

    return NextResponse.json(config);
  } catch (error) {
    console.error('Error updating config:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء تحديث الإعدادات' },
      { status: 500 }
    );
  }
}
