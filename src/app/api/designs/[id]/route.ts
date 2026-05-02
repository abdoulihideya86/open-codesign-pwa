import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/designs/[id] - Get a single design
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const design = await db.design.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });

    if (!design) {
      return NextResponse.json(
        { error: 'التصميم غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json(design);
  } catch (error) {
    console.error('Error fetching design:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب التصميم' },
      { status: 500 }
    );
  }
}

// PUT /api/designs/[id] - Update a design
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, htmlContent, isStarred, thumbnail } = body;

    const design = await db.design.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(htmlContent !== undefined && { htmlContent }),
        ...(isStarred !== undefined && { isStarred }),
        ...(thumbnail !== undefined && { thumbnail }),
      },
    });

    return NextResponse.json(design);
  } catch (error) {
    console.error('Error updating design:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء تحديث التصميم' },
      { status: 500 }
    );
  }
}

// DELETE /api/designs/[id] - Delete a design
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.chatMessage.deleteMany({ where: { designId: id } });
    await db.design.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting design:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء حذف التصميم' },
      { status: 500 }
    );
  }
}