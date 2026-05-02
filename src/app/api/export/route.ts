import { NextRequest, NextResponse } from 'next/server';
import archiver from 'archiver';

// POST /api/export - Export design in various formats
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { format, htmlContent, designName } = body as {
      format: 'html' | 'pdf' | 'pptx' | 'zip' | 'markdown';
      htmlContent: string;
      designName?: string;
    };

    if (!htmlContent) {
      return NextResponse.json({ error: 'محتوى HTML مطلوب' }, { status: 400 });
    }

    const name = designName || 'design';
    const timestamp = new Date().toISOString();

    switch (format) {
      case 'html':
        return exportHtml(htmlContent, name, timestamp);
      case 'pdf':
        return exportPdf(htmlContent, name, timestamp);
      case 'pptx':
        return await exportPptx(htmlContent, name, timestamp);
      case 'zip':
        return await exportZip(htmlContent, name, timestamp);
      case 'markdown':
        return exportMarkdown(htmlContent, name, timestamp);
      default:
        return NextResponse.json({ error: 'صيغة غير مدعومة' }, { status: 400 });
    }
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء التصدير' },
      { status: 500 }
    );
  }
}

function exportHtml(htmlContent: string, name: string, timestamp: string) {
  const selfContained = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="generator" content="Open CoDesign">
  <meta name="created" content="${timestamp}">
  <title>${escapeHtml(name)}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body { margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
  </style>
</head>
<body>
${htmlContent}
<!-- Exported from Open CoDesign on ${timestamp} -->
</body>
</html>`;

  return new NextResponse(selfContained, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(name)}.html"`,
    },
  });
}

function exportPdf(htmlContent: string, name: string, timestamp: string) {
  const pdfContent = generateSimplePdf(name, timestamp, htmlContent);

  return new NextResponse(pdfContent, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(name)}.pdf"`,
    },
  });
}

function generateSimplePdf(name: string, timestamp: string, htmlContent: string): Buffer {
  const pdfLines = [
    `Design: ${name}`,
    `Created: ${new Date(timestamp).toLocaleString('ar')}`,
    `Tool: Open CoDesign`,
    ``,
    `--- HTML Content ---`,
    htmlContent.substring(0, 5000),
  ];

  const objects: string[] = [];

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n');

  let streamContent = 'BT\n/F1 24 Tf\n72 720 Td\n';
  streamContent += `(${escapePdfString(`Open CoDesign - ${name}`)}) Tj\n`;
  streamContent += '/F1 12 Tf\n0 -30 Td\n';
  streamContent += `(${escapePdfString(`Date: ${new Date(timestamp).toLocaleString('ar')}`)}) Tj\n`;
  streamContent += '0 -20 Td\n';
  streamContent += `(${escapePdfString('Exported from Open CoDesign')}) Tj\n`;
  streamContent += '/F1 9 Tf\n0 -40 Td\n';

  for (const line of pdfLines.slice(4)) {
    const escaped = escapePdfString(line.substring(0, 80));
    streamContent += `(${escaped}) Tj\n0 -14 Td\n`;
  }

  streamContent += 'ET\n';

  objects.push(`4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`);
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');

  const header = '%PDF-1.4\n';
  let offset = header.length;
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(offset);
    offset += obj.length;
  }

  let pdf = header;
  for (const obj of objects) {
    pdf += obj;
  }

  pdf += 'xref\n';
  pdf += `0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (const off of offsets) {
    pdf += `${off.toString().padStart(10, '0')} 00000 n \n`;
  }

  pdf += 'trailer\n';
  pdf += `<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
  pdf += 'startxref\n';
  pdf += `${offset}\n`;
  pdf += '%%EOF\n';

  return Buffer.from(pdf, 'latin1');
}

function escapePdfString(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, '?');
}

async function exportPptx(htmlContent: string, name: string, timestamp: string) {
  const PptxGenJS = (await import('pptxgenjs')).default;

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'Open CoDesign';
  pptx.subject = name;

  // Slide 1: Title slide
  const slide1 = pptx.addSlide();
  slide1.background = { color: '1a1a2e' };
  slide1.addText('Open CoDesign', {
    x: 0.5, y: 1.5, w: 9, h: 1,
    fontSize: 36, color: 'c96442', bold: true, rtlMode: true,
  });
  slide1.addText(name, {
    x: 0.5, y: 2.5, w: 9, h: 0.8,
    fontSize: 24, color: 'FFFFFF', rtlMode: true,
  });
  slide1.addText(new Date(timestamp).toLocaleString('ar'), {
    x: 0.5, y: 3.5, w: 9, h: 0.5,
    fontSize: 14, color: '888888', rtlMode: true,
  });

  // Slide 2: Design content
  const textContent = extractTextFromHtml(htmlContent);
  const chunks = splitTextIntoChunks(textContent, 800);
  for (const chunk of chunks) {
    const slide = pptx.addSlide();
    slide.background = { color: 'FFFFFF' };
    slide.addText(chunk, {
      x: 0.5, y: 0.5, w: 9, h: 4.5,
      fontSize: 11, color: '333333', valign: 'top', rtlMode: true,
    });
  }

  slide1.addNotes(`Design: ${name}\nCreated: ${timestamp}\n\nHTML Code:\n${htmlContent.substring(0, 3000)}`);

  const pptxBuffer = await pptx.write({ outputType: 'arraybuffer' });

  return new NextResponse(pptxBuffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(name)}.pptx"`,
    },
  });
}

async function exportZip(htmlContent: string, name: string, timestamp: string) {
  const readme = `# ${name}

> Exported from Open CoDesign

## Information

- **Name**: ${name}
- **Created**: ${new Date(timestamp).toLocaleString('ar')}
- **Tool**: Open CoDesign

## Files

- \`index.html\` - The design HTML file
- \`README.md\` - This file

## How to use

Open \`index.html\` in any web browser to view the design.

---
*Generated by Open CoDesign*
`;

  const selfContainedHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="generator" content="Open CoDesign">
  <title>${escapeHtml(name)}</title>
</head>
<body>
${htmlContent}
</body>
</html>`;

  const archive = archiver('zip', { zlib: { level: 9 } });
  const chunks: Buffer[] = [];

  archive.on('data', (chunk: Buffer) => chunks.push(chunk));

  const zipPromise = new Promise<Buffer>((resolve, reject) => {
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    archive.on('error', reject);
  });

  archive.append(selfContainedHtml, { name: 'index.html' });
  archive.append(readme, { name: 'README.md' });

  // Extract base64 images
  const imgMatches = htmlContent.matchAll(/src=["'](data:image\/([^;]+);base64,([^"']+))["']/gi);
  let imgIndex = 0;
  for (const match of imgMatches) {
    const mimeType = match[2];
    const base64Data = match[3];
    try {
      const imgBuffer = Buffer.from(base64Data, 'base64');
      const ext = mimeType === 'jpeg' || mimeType === 'jpg' ? 'jpg' : mimeType === 'png' ? 'png' : mimeType === 'gif' ? 'gif' : 'webp';
      archive.append(imgBuffer, { name: `assets/image-${imgIndex + 1}.${ext}` });
      imgIndex++;
    } catch {
      // Skip invalid base64 data
    }
  }

  await archive.finalize();
  const zipBuffer = await zipPromise;

  return new NextResponse(zipBuffer, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(name)}.zip"`,
    },
  });
}

function exportMarkdown(htmlContent: string, name: string, timestamp: string) {
  const markdown = `# ${name}

> تم التصدير من Open CoDesign

**التاريخ**: ${new Date(timestamp).toLocaleString('ar')}

---

## محتوى التصميم

${htmlToMarkdown(htmlContent)}

---

*تم الإنشاء بواسطة Open CoDesign*
`;

  return new NextResponse(markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(name)}.md"`,
    },
  });
}

function htmlToMarkdown(html: string): string {
  let md = html;
  md = md.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  md = md.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  md = md.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n');
  md = md.replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n');
  md = md.replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n');
  md = md.replace(/<h4[^>]*>(.*?)<\/h4>/gi, '#### $1\n\n');
  md = md.replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n');
  md = md.replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**');
  md = md.replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**');
  md = md.replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*');
  md = md.replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*');
  md = md.replace(/<a[^>]*href=["']([^"']*)["'][^>]*>(.*?)<\/a>/gi, '[$2]($1)');
  md = md.replace(/<img[^>]*src=["']([^"']*)["'][^>]*alt=["']([^"']*)["'][^>]*\/?>/gi, '![$2]($1)');
  md = md.replace(/<img[^>]*src=["']([^"']*)["'][^>]*\/?>/gi, '![]($1)');
  md = md.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');
  md = md.replace(/<\/?[uo]l[^>]*>/gi, '\n');
  md = md.replace(/<br\s*\/?>/gi, '\n');
  md = md.replace(/<[^>]+>/g, '');
  md = md.replace(/\n{3,}/g, '\n\n');
  md = md.trim();
  if (md.length > 10000) {
    md = md.substring(0, 10000) + '\n\n... (تم القطع بسبب الطول)';
  }
  return md;
}

function extractTextFromHtml(html: string): string {
  let text = html;
  text = text.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  text = text.replace(/<[^>]+>/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

function splitTextIntoChunks(text: string, maxLen: number): string[] {
  if (text.length <= maxLen) return [text];
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += maxLen) {
    chunks.push(text.substring(i, i + maxLen));
  }
  return chunks;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
