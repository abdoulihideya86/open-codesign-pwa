import { z } from "zod";
import type { ToolDefinition, ToolContext, ToolResult } from "./types";

const readDesignSystemSchema = z.object({
  format: z.enum(["css", "json", "tailwind"]).default("css").describe("Output format for design tokens"),
});

export const readDesignSystemTool: ToolDefinition = {
  name: "read_design_system",
  description:
    "Read the current design system tokens (CSS custom properties, colors, spacing, fonts) from the generated HTML.",
  parameters: readDesignSystemSchema,
  execute: async (args: unknown, ctx: ToolContext): Promise<ToolResult> => {
    const parsed = readDesignSystemSchema.parse(args);
    const { format } = parsed;

    const html = ctx.vfs.getLatestHtml();
    if (!html) {
      return { success: false, output: "No HTML file found in workspace" };
    }

    // Extract CSS custom properties from the HTML
    const rootVars: Record<string, string> = [];
    const varRegex = /(--[\w-]+)\s*:\s*([^;]+)/g;
    let match;
    while ((match = varRegex.exec(html)) !== null) {
      rootVars[match[1]] = match[2].trim();
    }

    if (format === "json") {
      return {
        success: true,
        output: JSON.stringify(rootVars, null, 2),
        data: { tokens: rootVars },
      };
    }

    if (format === "tailwind") {
      const lines = Object.entries(rootVars).map(
        ([key, value]) => `  "${key.replace(/^--/, "")}": "${value}",`
      );
      return {
        success: true,
        output: lines.length > 0 ? `{\n${lines.join("\n")}\n}` : "No CSS custom properties found",
      };
    }

    // Default: CSS format
    const lines = Object.entries(rootVars).map(
      ([key, value]) => `  ${key}: ${value};`
    );
    return {
      success: true,
      output: lines.length > 0 ? `:root {\n${lines.join("\n")}\n}` : "No CSS custom properties found",
    };
  },
};
