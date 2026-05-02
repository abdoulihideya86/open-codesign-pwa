import { z } from "zod";
import type { ToolDefinition, ToolContext, ToolResult } from "./types";

const doneSchema = z.object({
  summary: z.string().optional().describe("Summary of what was generated"),
});

export const doneTool: ToolDefinition = {
  name: "done",
  description:
    "Signal that the generation is complete. Call this when you have finished creating the design. The final HTML will be extracted from the virtual filesystem.",
  parameters: doneSchema,
  execute: async (_args: unknown, ctx: ToolContext): Promise<ToolResult> => {
    const html = ctx.vfs.getLatestHtml();

    if (!html) {
      return { success: false, output: "No HTML file found in workspace. Did you create an HTML file?" };
    }

    ctx.emit({ type: "done", html });

    return {
      success: true,
      output: "Generation complete. The design has been saved.",
    };
  },
};
