import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/designs/[id]/snapshots - List snapshots for a design
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const snapshots = await db.snapshot.findMany({
      where: { designId: id },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(snapshots);
  } catch (error) {
    console.error('Error fetching snapshots:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب اللقطات' },
      { status: 500 }
    );
  }
}

// POST /api/designs/[id]/snapshots - Create a snapshot
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { htmlContent, label } = body;

    if (!htmlContent) {
      return NextResponse.json(
        { error: 'htmlContent is required' },
        { status: 400 }
      );
    }

    const snapshot = await db.snapshot.create({
      data: {
        designId: id,
        htmlContent,
        label: label || null,
      },
    });

    return NextResponse.json(snapshot, { status: 201 });
  } catch (error) {
    console.error('Error creating snapshot:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إنشاء اللقطة' },
      { status: 500 }
    );
  }
}
