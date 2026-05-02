import { z } from "zod";
import type { ToolDefinition, ToolContext, ToolResult } from "./types";

const textEditorSchema = z.object({
  command: z.enum(["create", "update", "read", "delete", "list"]),
  path: z.string().describe("File path, e.g. 'index.html'"),
  content: z.string().optional().describe("File content (for create/update)"),
  oldText: z.string().optional().describe("Text to find for partial update"),
  newText: z.string().optional().describe("Replacement text for partial update"),
});

export const textEditorTool: ToolDefinition = {
  name: "text_editor",
  description:
    "Create, update, read, delete, or list files in the virtual filesystem. Use 'create' to make a new file, 'update' to replace content (full or partial), 'read' to get file content, 'delete' to remove a file, 'list' to see all files.",
  parameters: textEditorSchema,
  execute: async (args: unknown, ctx: ToolContext): Promise<ToolResult> => {
    const parsed = textEditorSchema.parse(args);
    const { command, path, content, oldText, newText } = parsed;

    switch (command) {
      case "create": {
        if (!content && content !== "") {
          return { success: false, output: "Content is required for create command" };
        }
        if (ctx.vfs.hasFile(path)) {
          return { success: false, output: `File already exists: ${path}. Use 'update' instead.` };
        }
        const action = ctx.vfs.writeFile(path, content);
        const html = ctx.vfs.getLatestHtml();
        if (html) {
          ctx.emit({ type: "html_update", html });
        }
        return {
          success: true,
          output: `File created: ${path}`,
          data: { action },
        };
      }

      case "update": {
        if (oldText !== undefined && newText !== undefined) {
          // Partial update
          const existing = ctx.vfs.readFile(path);
          if (!existing) {
            return { success: false, output: `File not found: ${path}` };
          }
          if (!existing.includes(oldText)) {
            return { success: false, output: `Text not found in ${path}` };
          }
          const updated = existing.replace(oldText, newText);
          ctx.vfs.writeFile(path, updated);
        } else if (content !== undefined) {
          // Full update
          ctx.vfs.writeFile(path, content);
        } else {
          return { success: false, output: "Either content or oldText/newText is required for update" };
        }
        const html = ctx.vfs.getLatestHtml();
        if (html) {
          ctx.emit({ type: "html_update", html });
        }
        return { success: true, output: `File updated: ${path}` };
      }

      case "read": {
        const fileContent = ctx.vfs.readFile(path);
        if (!fileContent) {
          return { success: false, output: `File not found: ${path}` };
        }
        return { success: true, output: fileContent };
      }

      case "delete": {
        const deleted = ctx.vfs.deleteFile(path);
        if (!deleted) {
          return { success: false, output: `File not found: ${path}` };
        }
        const html = ctx.vfs.getLatestHtml();
        if (html) {
          ctx.emit({ type: "html_update", html });
        }
        return { success: true, output: `File deleted: ${path}` };
      }

      case "list": {
        const files = ctx.vfs.listFiles();
        return {
          success: true,
          output: files.length > 0 ? files.join("\n") : "No files in workspace",
          data: { files },
        };
      }

      default:
        return { success: false, output: `Unknown command: ${command}` };
    }
  },
};
