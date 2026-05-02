import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/providers/[id] - Get a single provider
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const provider = await db.provider.findUnique({ where: { id } });

    if (!provider) {
      return NextResponse.json(
        { error: 'المزود غير موجود' },
        { status: 404 }
      );
    }

    const safe = {
      ...provider,
      apiKey: provider.apiKey
        ? `${provider.apiKey.slice(0, 4)}...${provider.apiKey.slice(-4)}`
        : null,
      hasApiKey: !!provider.apiKey,
    };

    return NextResponse.json(safe);
  } catch (error) {
    console.error('Error fetching provider:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب المزود' },
      { status: 500 }
    );
  }
}

// PUT /api/providers/[id] - Update a provider
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, apiKey, baseUrl, defaultModel, isActive, wire, httpHeaders, queryParams } = body;

    // Get current provider to check API key update
    const current = await db.provider.findUnique({ where: { id } });
    if (!current) {
      return NextResponse.json(
        { error: 'المزود غير موجود' },
        { status: 404 }
      );
    }

    const shouldUpdateApiKey = apiKey && !apiKey.includes('...');
    const resolvedApiKey = shouldUpdateApiKey ? apiKey : current.apiKey;

    const provider = await db.provider.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(apiKey !== undefined && { apiKey: resolvedApiKey }),
        ...(baseUrl !== undefined && { baseUrl }),
        ...(defaultModel !== undefined && { defaultModel }),
        ...(isActive !== undefined && { isActive }),
        ...(wire !== undefined && { wire }),
        ...(httpHeaders !== undefined && { httpHeaders: JSON.stringify(httpHeaders) }),
        ...(queryParams !== undefined && { queryParams: JSON.stringify(queryParams) }),
      },
    });

    const safe = {
      ...provider,
      apiKey: provider.apiKey
        ? `${provider.apiKey.slice(0, 4)}...${provider.apiKey.slice(-4)}`
        : null,
      hasApiKey: !!provider.apiKey,
    };

    return NextResponse.json(safe);
  } catch (error) {
    console.error('Error updating provider:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء تحديث المزود' },
      { status: 500 }
    );
  }
}

// DELETE /api/providers/[id] - Delete a provider
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const provider = await db.provider.findUnique({ where: { id } });
    if (!provider) {
      return NextResponse.json(
        { error: 'المزود غير موجود' },
        { status: 404 }
      );
    }

    if (provider.isBuiltIn) {
      return NextResponse.json(
        { error: 'لا يمكن حذف مزود مدمج' },
        { status: 400 }
      );
    }

    await db.provider.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting provider:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء حذف المزود' },
      { status: 500 }
    );
  }
}
