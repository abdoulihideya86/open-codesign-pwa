import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { apiKey } = body;

    if (!apiKey) {
      return NextResponse.json(
        { error: 'مفتاح API مطلوب' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    // Test the key by making a simple completion request
    const completion = await zai.chat.completions.create({
      model: 'default',
      messages: [{ role: 'user', content: 'Say "valid" in one word.' }],
      max_tokens: 10,
    });

    const isValid = completion.choices?.length > 0;

    return NextResponse.json({ valid: isValid });
  } catch (error: unknown) {
    console.error('Key validation error:', error);
    const message = error instanceof Error ? error.message : 'مفتاح API غير صالح';
    return NextResponse.json(
      { valid: false, error: message },
      { status: 200 }
    );
  }
}
