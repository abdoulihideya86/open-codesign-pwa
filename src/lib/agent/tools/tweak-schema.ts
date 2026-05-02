import { z } from "zod";
import type { ToolDefinition, ToolContext, ToolResult, TweakSchema } from "./types";

const tweakSchemaParams = z.object({
  colors: z
    .array(
      z.object({
        name: z.string(),
        label: z.string(),
        default: z.string(),
      })
    )
    .optional()
    .describe("Tweakable color parameters"),
  spacing: z
    .array(
      z.object({
        name: z.string(),
        label: z.string(),
        default: z.string(),
        min: z.number(),
        max: z.number(),
        step: z.number(),
      })
    )
    .optional()
    .describe("Tweakable spacing parameters"),
  fonts: z
    .array(
      z.object({
        name: z.string(),
        label: z.string(),
        default: z.string(),
        options: z.array(z.string()),
      })
    )
    .optional()
    .describe("Tweakable font parameters"),
});

export const tweakSchemaTool: ToolDefinition = {
  name: "declare_tweak_schema",
  description:
    "Declare tweakable design parameters (colors, spacing, fonts) so the user can adjust them via sliders/pickers.",
  parameters: tweakSchemaParams,
  execute: async (args: unknown, ctx: ToolContext): Promise<ToolResult> => {
    const parsed = tweakSchemaParams.parse(args);
    const schema: TweakSchema = {};

    if (parsed.colors && parsed.colors.length > 0) {
      schema.colors = parsed.colors;
    }
    if (parsed.spacing && parsed.spacing.length > 0) {
      schema.spacing = parsed.spacing;
    }
    if (parsed.fonts && parsed.fonts.length > 0) {
      schema.fonts = parsed.fonts;
    }

    ctx.emit({ type: "tweak_schema", schema });

    return {
      success: true,
      output: `Declared tweak schema with ${schema.colors?.length ?? 0} colors, ${schema.spacing?.length ?? 0} spacing values, ${schema.fonts?.length ?? 0} fonts`,
    };
  },
};
