import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/designs - List all designs
export async function GET() {
  try {
    const designs = await db.design.findMany({
      orderBy: { updatedAt: 'desc' },
      include: { messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    return NextResponse.json(designs);
  } catch (error) {
    console.error('Error fetching designs:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب التصاميم' },
      { status: 500 }
    );
  }
}

// POST /api/designs - Create a new design
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, prompt, htmlContent } = body;

    const design = await db.design.create({
      data: {
        name: name || 'تصميم جديد',
        prompt: prompt || '',
        htmlContent: htmlContent || '',
      },
    });

    return NextResponse.json(design, { status: 201 });
  } catch (error) {
    console.error('Error creating design:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إنشاء التصميم' },
      { status: 500 }
    );
  }
}