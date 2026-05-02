import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import ZAI from 'z-ai-web-dev-sdk';

const DESIGN_SYSTEM_PROMPT = `You are Open CoDesign, an AI design partner. The user describes a design they want — a landing page, a mobile screen, a dashboard, a pricing page — and you respond with a single, self-contained, production-quality HTML file they can preview and export.

## Output Rules
1. Output ONLY the HTML code. No explanations, no markdown code fences, no narration.
2. Create a single, complete HTML file with ALL CSS and JavaScript included.
3. You MAY use these external resources via CDN:
   - CSS: Tailwind CSS via https://cdn.tailwindcss.com
   - Fonts: Google Fonts via fonts.googleapis.com
   - JS: Chart.js, Recharts, D3 via cdnjs.cloudflare.com (pinned versions)
4. NO other external resources. No external images — use inline SVGs, CSS gradients, or placeholder colored blocks instead.
5. NO fetch() calls to external APIs. All data must be inline.

## Construction Rules
1. Single shot, single file. Self-contained design artifact.
2. Use CSS custom properties on :root for ALL key design values:
   --color-primary, --color-accent, --color-surface, --color-text, --radius-base, --font-base, --spacing-unit
3. Use Tailwind utility classes for layout and spacing. Use inline <style> only for :root variables, keyframes, and complex selectors.
4. Semantic HTML: <header>, <main>, <section>, <article>, <nav>, <footer>.
5. Responsive by default: mobile-first, adapts at sm/md/lg breakpoints.
6. Modern aesthetic: generous whitespace, restrained palette (neutrals + 1-2 accents), strong typography hierarchy, soft shadows, subtle motion only where it earns its keep. NEVER use default Tailwind blue.
7. Real content: no lorem ipsum. Write copy that fits the product — short, specific, on-brand. Use realistic names, numbers, dates.
8. Accessibility: WCAG AA color contrast, keyboard-reachable interactive elements, aria-hidden on decorative SVGs, alt text on images.
9. The design should look like a professional prototype, not a wireframe.

## Design Skills
Apply these as appropriate:
- Landing pages: hero section, features grid, testimonials, CTA
- Dashboards: sidebar navigation, stat cards, charts, activity feeds
- Mobile app mockups: bottom tabs, cards, search bars
- Pricing pages: 3 tiers, monthly/yearly toggle, feature comparison
- Chat UIs: message bubbles, input area, online indicators
- Blog articles: hero image, rich typography, author bio, related posts
- E-commerce: product cards, filters, cart
- Portfolio: project grid, about section, contact
- Login/register: clean forms, social login buttons

Generate the HTML now:`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, designId, model } = body;

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    // Get config
    const config = await db.appConfig.findUnique({ where: { id: 'default' } });

    // Create ZAI instance
    const zai = await ZAI.create();

    // Build messages
    const messages: Array<{ role: string; content: string }> = [
      { role: 'system', content: DESIGN_SYSTEM_PROMPT },
    ];

    // If designId, include previous context for iterative design
    if (designId) {
      const previousMessages = await db.chatMessage.findMany({
        where: { designId },
        orderBy: { createdAt: 'asc' },
        take: 10,
      });

      for (const msg of previousMessages) {
        // For assistant messages that contain HTML, provide a summary instead
        if (msg.role === 'assistant' && msg.content.includes('<!DOCTYPE')) {
          messages.push({
            role: 'assistant',
            content: '[Previously generated a complete HTML design based on the user request]',
          });
        } else {
          messages.push({ role: msg.role, content: msg.content });
        }
      }
    }

    messages.push({ role: 'user', content: prompt });

    // Call AI
    const completion = await zai.chat.completions.create({
      model: model || config?.model || 'default',
      messages: messages as Array<{
        role: 'system' | 'user' | 'assistant';
        content: string;
      }>,
      max_tokens: 8192,
      temperature: 0.7,
    });

    const assistantContent = completion.choices?.[0]?.message?.content || '';

    // Extract HTML from the response
    let html = assistantContent;

    // Try to extract from code blocks first
    const htmlMatch = assistantContent.match(/```html\s*([\s\S]*?)```/);
    if (htmlMatch) {
      html = htmlMatch[1].trim();
    } else {
      const codeMatch = assistantContent.match(/```\s*([\s\S]*?)```/);
      if (codeMatch) {
        html = codeMatch[1].trim();
      }
    }

    // Try to extract from artifact tags
    const artifactMatch = html.match(
      /<artifact[^>]*>([\s\S]*?)<\/artifact>/
    );
    if (artifactMatch) {
      html = artifactMatch[1].trim();
    }

    // Strip any leading text before the HTML document
    const doctypeStart = html.indexOf('<!DOCTYPE');
    const htmlTagStart = html.indexOf('<html');
    if (doctypeStart > 0) {
      html = html.substring(doctypeStart);
    } else if (htmlTagStart > 0) {
      html = html.substring(htmlTagStart);
    }

    const title = `تصميم ${new Date().toLocaleDateString('ar')}`;
    const tokens = completion.usage?.total_tokens || 0;

    // Save chat messages if designId provided
    if (designId) {
      await db.chatMessage.create({
        data: { designId, role: 'user', content: prompt },
      });
      await db.chatMessage.create({
        data: { designId, role: 'assistant', content: html },
      });

      // Update design HTML
      await db.design.update({
        where: { id: designId },
        data: { htmlContent: html, updatedAt: new Date() },
      });
    }

    return NextResponse.json({
      html,
      title,
      tokens,
    });
  } catch (error: unknown) {
    console.error('Generation error:', error);
    const message =
      error instanceof Error ? error.message : 'حدث خطأ أثناء التوليد';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
