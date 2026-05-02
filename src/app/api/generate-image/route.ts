import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, size } = body;

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    // Determine image size
    const imageSize = size === '1024x1024' ? '1024x1024' :
                      size === '512x512' ? '512x512' : '1024x1024';

    const response = await zai.images.generations.create({
      model: 'dall-e-3',
      prompt,
      n: 1,
      size: imageSize as '1024x1024',
      response_format: 'b64_json',
    });

    const imageData = response.data?.[0];
    if (!imageData) {
      return NextResponse.json(
        { error: 'No image generated' },
        { status: 500 }
      );
    }

    const base64 = (imageData as { b64_json?: string }).b64_json || '';
    const url = (imageData as { url?: string }).url || '';

    return NextResponse.json({
      base64,
      url,
      prompt,
    });
  } catch (error) {
    console.error('Image generation error:', error);
    // Fallback: return a placeholder SVG
    const hue = Math.abs(hashCode('fallback') % 360);
    const placeholderSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:hsl(${hue},45%,85%);stop-opacity:1" />
      <stop offset="100%" style="stop-color:hsl(${hue},55%,60%);stop-opacity:0.3" />
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)" rx="8"/>
  <text x="400" y="280" text-anchor="middle" fill="hsl(${hue},55%,40%)" font-family="system-ui,sans-serif" font-size="16" opacity="0.8">Image placeholder</text>
  <text x="400" y="320" text-anchor="middle" fill="hsl(${hue},55%,40%)" font-family="system-ui,sans-serif" font-size="12" opacity="0.5">AI-generated image</text>
</svg>`;
    const base64Svg = Buffer.from(placeholderSvg).toString('base64');

    return NextResponse.json({
      base64: base64Svg,
      url: '',
      prompt: 'fallback',
      isPlaceholder: true,
    });
  }
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return hash;
}
