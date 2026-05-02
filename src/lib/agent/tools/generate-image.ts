import { z } from "zod";
import type { ToolDefinition, ToolContext, ToolResult } from "./types";

const generateImageSchema = z.object({
  prompt: z.string().describe("Description of the image to generate"),
  width: z.number().default(800).describe("Image width in pixels"),
  height: z.number().default(600).describe("Image height in pixels"),
  path: z.string().default("image.svg").describe("File path to save the image"),
});

function generatePlaceholderSvg(
  prompt: string,
  width: number,
  height: number
): string {
  const hue = Math.abs(hashCode(prompt) % 360);
  const bgColor = `hsl(${hue}, 45%, 85%)`;
  const fgColor = `hsl(${hue}, 55%, 40%)`;
  const iconColor = `hsl(${hue}, 40%, 60%)`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg-${hue}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${bgColor};stop-opacity:1" />
      <stop offset="100%" style="stop-color:${fgColor};stop-opacity:0.3" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg-${hue})" rx="8"/>
  <g transform="translate(${width / 2}, ${height / 2 - 20})">
    <circle cx="0" cy="-10" r="20" fill="${iconColor}" opacity="0.6"/>
    <path d="M-15 10 Q0 -5 15 10" fill="${iconColor}" opacity="0.4"/>
  </g>
  <text x="${width / 2}" y="${height / 2 + 30}" text-anchor="middle" fill="${fgColor}" font-family="system-ui, sans-serif" font-size="14" opacity="0.8">${escapeXml(prompt.slice(0, 50))}</text>
  <text x="${width / 2}" y="${height / 2 + 50}" text-anchor="middle" fill="${fgColor}" font-family="system-ui, sans-serif" font-size="10" opacity="0.5">${width}x${height}</text>
</svg>`;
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

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const generateImageTool: ToolDefinition = {
  name: "generate_image",
  description:
    "Generate a placeholder image (SVG) for the design. Returns a colored SVG based on the prompt description.",
  parameters: generateImageSchema,
  execute: async (args: unknown, ctx: ToolContext): Promise<ToolResult> => {
    const parsed = generateImageSchema.parse(args);
    const { prompt, width, height, path } = parsed;

    // Try to use the real image generation API via the SDK
    try {
      const ZAI = (await import("z-ai-web-dev-sdk")).default;
      const zai = await ZAI.create();

      const response = await zai.images.generations.create({
        model: "dall-e-3",
        prompt,
        n: 1,
        size: "1024x1024",
        response_format: "b64_json",
      });

      const imageData = response.data?.[0];
      if (imageData) {
        const base64 = (imageData as { b64_json?: string }).b64_json;
        if (base64) {
          // Real AI-generated image - embed as base64 data URL
          const dataUrl = `data:image/png;base64,${base64}`;
          // Store reference in VFS
          const imgHtml = `<img src="${dataUrl}" alt="${escapeXml(prompt)}" width="${width}" height="${height}" style="max-width:100%;height:auto;" />`;
          ctx.vfs.writeFile(path, imgHtml);

          return {
            success: true,
            output: `Generated AI image: ${path} (${width}x${height}) - embedded as data URL`,
            data: { path, width, height, isAI: true },
          };
        }
      }
    } catch (error) {
      // Fall back to placeholder SVG
      console.log("Image API fallback:", error instanceof Error ? error.message : "unknown error");
    }

    // Fallback: generate placeholder SVG locally
    const svg = generatePlaceholderSvg(prompt, width, height);
    ctx.vfs.writeFile(path, svg);

    return {
      success: true,
      output: `Generated placeholder image: ${path} (${width}x${height})`,
      data: { path, width, height },
    };
  },
};
