import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/snapshots/[id] - Get a specific snapshot
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const snapshot = await db.snapshot.findUnique({
      where: { id },
    });

    if (!snapshot) {
      return NextResponse.json(
        { error: 'اللقطة غير موجودة' },
        { status: 404 }
      );
    }

    return NextResponse.json(snapshot);
  } catch (error) {
    console.error('Error fetching snapshot:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب اللقطة' },
      { status: 500 }
    );
  }
}

// DELETE /api/snapshots/[id] - Delete a snapshot
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.snapshot.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting snapshot:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء حذف اللقطة' },
      { status: 500 }
    );
  }
}
