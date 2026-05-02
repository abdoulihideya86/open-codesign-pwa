import { z } from "zod";
import type { ToolDefinition, ToolContext, ToolResult } from "./types";

const setTodosSchema = z.object({
  items: z.array(z.string()).describe("List of todo items the agent is working on"),
});

export const setTodosTool: ToolDefinition = {
  name: "set_todos",
  description: "Set todo items the agent is currently working on. This helps the user see progress during generation.",
  parameters: setTodosSchema,
  execute: async (args: unknown, ctx: ToolContext): Promise<ToolResult> => {
    const parsed = setTodosSchema.parse(args);
    const { items } = parsed;

    ctx.emit({ type: "todos", items });

    return {
      success: true,
      output: `Set ${items.length} todo items`,
    };
  },
};
