import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { designId, html, comment, selection, model } = body;

    if (!designId || !html || !comment || !selection) {
      return NextResponse.json(
        { error: 'Missing required fields: designId, html, comment, selection' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    const prompt = `You are a design editor. The user has selected an element in their HTML design and left a comment about it. Your job is to modify ONLY the selected region of the HTML based on the comment, keeping everything else exactly the same.

Selected element info:
- CSS Path: ${selection.elementPath || 'unknown'}
- Text content: "${selection.elementText || ''}"
- Bounding rect: x=${selection.rect?.x || 0}, y=${selection.rect?.y || 0}, width=${selection.rect?.width || 0}, height=${selection.rect?.height || 0}

User's comment: ${comment}

IMPORTANT RULES:
1. Return the COMPLETE HTML file with ONLY the commented region modified
2. Do NOT change anything outside the selected region
3. Keep the same structure, just modify the part the user commented on
4. Make sure the HTML is valid and complete
5. Return ONLY the HTML code, no explanations

Here is the current HTML:

${html}`;

    const completion = await zai.chat.completions.create({
      model: model || 'default',
      messages: [
        {
          role: 'system',
          content: 'You are a precise HTML editor. You modify only the specific parts of HTML that the user requests. You always return a complete, valid HTML file.',
        },
        { role: 'user', content: prompt },
      ],
      max_tokens: 8192,
      temperature: 0.3,
    });

    const content = completion.choices?.[0]?.message?.content || '';

    // Extract HTML from the response
    let updatedHtml = content;

    // Try to extract from code blocks
    const htmlMatch = content.match(/```html\s*([\s\S]*?)```/);
    if (htmlMatch) {
      updatedHtml = htmlMatch[1].trim();
    } else {
      const codeMatch = content.match(/```\s*([\s\S]*?)```/);
      if (codeMatch) {
        const code = codeMatch[1].trim();
        if (code.includes('<!DOCTYPE') || code.includes('<html')) {
          updatedHtml = code;
        }
      } else {
        const doctypeStart = content.indexOf('<!DOCTYPE');
        const htmlTagStart = content.indexOf('<html');
        if (doctypeStart >= 0) {
          updatedHtml = content.substring(doctypeStart);
        } else if (htmlTagStart >= 0) {
          updatedHtml = content.substring(htmlTagStart);
        }
      }
    }

    // If we couldn't extract HTML, return the original with a note
    if (!updatedHtml.includes('<html') && !updatedHtml.includes('<!DOCTYPE')) {
      return NextResponse.json(
        { error: 'Failed to generate updated HTML', html: html },
        { status: 500 }
      );
    }

    return NextResponse.json({ html: updatedHtml });
  } catch (error) {
    console.error('Apply comment error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to apply comment' },
      { status: 500 }
    );
  }
}
