import ZAI from "z-ai-web-dev-sdk";
import { VirtualFS } from "./virtual-fs";
import { getToolByName } from "./tools";
import type { AgentEvent, ToolContext, TweakSchema } from "./tools/types";
import { selectSkills, buildSkillPrompt } from "../skills";

const MAX_ITERATIONS = 25;

const BASE_SYSTEM_PROMPT = `You are Open CoDesign, an AI design partner. The user describes a design they want — a landing page, a mobile screen, a dashboard, a pricing page — and you create a single, self-contained, production-quality HTML file they can preview and export.

## Available Tools

You have access to these tools. Use them to create designs:

1. **text_editor** — Create, update, read, delete, and list files. Always create an "index.html" file with your design.
   Parameters: command (string: "create"|"update"|"read"|"delete"|"list"), path (string), content (string, optional), oldText (string, optional), newText (string, optional)

2. **declare_tweak_schema** — Declare tweakable design parameters (colors, spacing, fonts) so users can customize the design after generation.
   Parameters: colors (array of {name, label, default}, optional), spacing (array of {name, label, default, min, max, step}, optional), fonts (array of {name, label, default, options}, optional)

3. **generate_image** — Generate placeholder images (SVG) for your design.
   Parameters: prompt (string), width (number, default 800), height (number, default 600), path (string, default "image.svg")

4. **read_design_system** — Read design tokens from the generated HTML.
   Parameters: format (string: "css"|"json"|"tailwind", default "css")

5. **set_todos** — Set a list of tasks you are working on to show progress to the user.
   Parameters: items (array of strings) — e.g. ["Create HTML structure", "Add styling", "Add interactivity"]

6. **done** — Signal that the design is complete.
   Parameters: summary (string, optional)

## Workflow

1. First, use set_todos with items array to plan your work.
2. Create the HTML file using text_editor with command="create", path="index.html", content="<your HTML>".
3. Optionally generate images with generate_image.
4. Optionally declare tweakable parameters with declare_tweak_schema.
5. Call done when finished.

IMPORTANT: Always use the exact parameter names shown above. For set_todos, use "items" (not "todos").

## Output Rules

1. Create a single, complete HTML file with ALL CSS and JavaScript included.
2. You MAY use these external resources via CDN:
   - CSS: Tailwind CSS via https://cdn.tailwindcss.com
   - Fonts: Google Fonts via fonts.googleapis.com
   - JS: Chart.js, Recharts, D3 via cdnjs.cloudflare.com (pinned versions)
3. NO other external resources. No external images — use inline SVGs, CSS gradients, or the generate_image tool.
4. NO fetch() calls to external APIs. All data must be inline.
5. Use CSS custom properties on :root for ALL key design values:
   --color-primary, --color-accent, --color-surface, --color-text, --radius-base, --font-base, --spacing-unit

## Construction Rules

1. Single shot, single file. Self-contained design artifact.
2. Use Tailwind utility classes for layout and spacing. Use inline <style> only for :root variables, keyframes, and complex selectors.
3. Semantic HTML: <header>, <main>, <section>, <article>, <nav>, <footer>.
4. Responsive by default: mobile-first, adapts at sm/md/lg breakpoints.
5. Modern aesthetic: generous whitespace, restrained palette (neutrals + 1-2 accents), strong typography hierarchy, soft shadows, subtle motion only where it earns its keep. NEVER use default Tailwind blue.
6. Real content: no lorem ipsum. Write copy that fits the product — short, specific, on-brand. Use realistic names, numbers, dates.
7. Accessibility: WCAG AA color contrast, keyboard-reachable interactive elements, aria-hidden on decorative SVGs, alt text on images.
8. The design should look like a professional prototype, not a wireframe.
9. RTL support: add dir="rtl" attribute to the html tag and use logical CSS properties where appropriate.`;

// Manual JSON Schema definitions for tools (avoids Zod 4 internal compat issues)
const toolSchemas: Record<string, {
  type: "function";
  function: { name: string; description: string; parameters: unknown };
}> = {
  text_editor: {
    type: "function",
    function: {
      name: "text_editor",
      description: "Create, update, read, delete, or list files in the virtual filesystem. Use 'create' to make a new file, 'update' to replace content (full or partial), 'read' to get file content, 'delete' to remove a file, 'list' to see all files.",
      parameters: {
        type: "object",
        properties: {
          command: { type: "string", enum: ["create", "update", "read", "delete", "list"], description: "The operation to perform" },
          path: { type: "string", description: "File path, e.g. 'index.html'" },
          content: { type: "string", description: "File content (for create/update)" },
          oldText: { type: "string", description: "Text to find for partial update" },
          newText: { type: "string", description: "Replacement text for partial update" },
        },
        required: ["command", "path"],
      },
    },
  },
  declare_tweak_schema: {
    type: "function",
    function: {
      name: "declare_tweak_schema",
      description: "Declare tweakable design parameters (colors, spacing, fonts) so the user can adjust them via sliders/pickers after generation.",
      parameters: {
        type: "object",
        properties: {
          colors: {
            type: "array",
            description: "Tweakable color parameters",
            items: {
              type: "object",
              properties: {
                name: { type: "string", description: "CSS variable name" },
                label: { type: "string", description: "Display label" },
                default: { type: "string", description: "Default color value" },
              },
              required: ["name", "label", "default"],
            },
          },
          spacing: {
            type: "array",
            description: "Tweakable spacing parameters",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                label: { type: "string" },
                default: { type: "string" },
                min: { type: "number" },
                max: { type: "number" },
                step: { type: "number" },
              },
              required: ["name", "label", "default", "min", "max", "step"],
            },
          },
          fonts: {
            type: "array",
            description: "Tweakable font parameters",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                label: { type: "string" },
                default: { type: "string" },
                options: { type: "array", items: { type: "string" } },
              },
              required: ["name", "label", "default", "options"],
            },
          },
        },
      },
    },
  },
  generate_image: {
    type: "function",
    function: {
      name: "generate_image",
      description: "Generate a placeholder image (SVG) for the design. Returns a colored SVG based on the prompt description.",
      parameters: {
        type: "object",
        properties: {
          prompt: { type: "string", description: "Description of the image to generate" },
          width: { type: "number", description: "Image width in pixels", default: 800 },
          height: { type: "number", description: "Image height in pixels", default: 600 },
          path: { type: "string", description: "File path to save the image", default: "image.svg" },
        },
        required: ["prompt"],
      },
    },
  },
  read_design_system: {
    type: "function",
    function: {
      name: "read_design_system",
      description: "Read the current design system tokens (CSS custom properties, colors, spacing, fonts) from the generated HTML.",
      parameters: {
        type: "object",
        properties: {
          format: { type: "string", enum: ["css", "json", "tailwind"], description: "Output format for design tokens", default: "css" },
        },
      },
    },
  },
  set_todos: {
    type: "function",
    function: {
      name: "set_todos",
      description: "Set a list of todo items the agent is currently working on. This helps the user see progress during generation. Pass an array of strings as 'items'.",
      parameters: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: { type: "string" },
            description: "List of todo items the agent is working on",
          },
        },
        required: ["items"],
      },
    },
  },
  done: {
    type: "function",
    function: {
      name: "done",
      description: "Signal that the generation is complete. Call this when you have finished creating the design. The final HTML will be extracted from the virtual filesystem.",
      parameters: {
        type: "object",
        properties: {
          summary: { type: "string", description: "Summary of what was generated" },
        },
      },
    },
  },
};

function buildOpenAITools(): Array<{
  type: "function";
  function: { name: string; description: string; parameters: unknown };
}> {
  return Object.values(toolSchemas);
}

export interface AgentLoopOptions {
  prompt: string;
  designId: string;
  model?: string;
  previousMessages?: Array<{ role: string; content: string }>;
  abortSignal?: AbortSignal;
  onEvent: (event: AgentEvent) => void;
}

export async function runAgentLoop(options: AgentLoopOptions): Promise<void> {
  const { prompt, designId, model, previousMessages, abortSignal, onEvent } = options;

  const vfs = new VirtualFS();
  const toolContext: ToolContext = {
    designId,
    vfs,
    emit: onEvent,
    abortSignal,
  };

  // Select relevant skills
  const skills = selectSkills(prompt);
  const skillPrompt = buildSkillPrompt(skills);

  const systemPrompt = BASE_SYSTEM_PROMPT + (skillPrompt ? "\n\n" + skillPrompt : "");

  // Build messages array
  const messages: Array<{
    role: "system" | "user" | "assistant" | "tool";
    content: string | null;
    tool_call_id?: string;
    tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }>;
  }> = [
    { role: "system", content: systemPrompt },
  ];

  // Add previous context (summarized)
  if (previousMessages && previousMessages.length > 0) {
    for (const msg of previousMessages.slice(-10)) {
      if (msg.role === "assistant" && msg.content.includes("<!DOCTYPE")) {
        messages.push({
          role: "assistant",
          content: "[Previously generated a complete HTML design based on the user request]",
        });
      } else {
        messages.push({ role: msg.role as "user" | "assistant", content: msg.content });
      }
    }
  }

  // Add current prompt
  messages.push({ role: "user", content: prompt });

  // Create ZAI instance
  const zai = await ZAI.create();

  // Start agent loop
  onEvent({ type: "thinking", content: "جاري التحليل والتخطيط..." });

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    if (abortSignal?.aborted) {
      onEvent({ type: "error", message: "تم إلغاء التوليد" });
      return;
    }

    try {
      const openaiTools = buildOpenAITools();

      // Filter messages for the API call - only include system, user, assistant roles
      // (OpenAI API doesn't accept "tool" role in the same way)
      const apiMessages = messages
        .filter((m) => m.role === "system" || m.role === "user" || m.role === "assistant" || m.role === "tool")
        .map((m) => ({
          role: m.role as "system" | "user" | "assistant" | "tool",
          content: m.content || "",
          ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
          ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}),
        }));

      const completion = await zai.chat.completions.create({
        model: model || "default",
        messages: apiMessages as Array<{
          role: "system" | "user" | "assistant";
          content: string | null;
          tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }>;
          tool_call_id?: string;
        }>,
        tools: openaiTools,
        max_tokens: 8192,
        temperature: 0.7,
      });

      const choice = completion.choices?.[0];
      if (!choice) {
        onEvent({ type: "error", message: "No response from AI" });
        return;
      }

      const assistantMessage = choice.message;

      // If there's text content, stream it
      if (assistantMessage.content) {
        onEvent({ type: "text_delta", text: assistantMessage.content });
      }

      // Check if AI wants to call tools
      const toolCalls = (assistantMessage as { tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }> }).tool_calls;

      if (!toolCalls || toolCalls.length === 0) {
        // No tool calls - check if there's HTML content we can extract
        if (assistantMessage.content) {
          const extractedHtml = extractHtml(assistantMessage.content);
          if (extractedHtml) {
            vfs.writeFile("index.html", extractedHtml);
            onEvent({ type: "html_update", html: extractedHtml });
            onEvent({ type: "done", html: extractedHtml });
          }
        }

        // If no done event emitted yet and we have no tool calls, end the loop
        const latestHtml = vfs.getLatestHtml();
        if (latestHtml) {
          onEvent({ type: "done", html: latestHtml });
        } else {
          onEvent({ type: "error", message: "AI did not produce a design" });
        }
        return;
      }

      // Process tool calls
      // Add assistant message with tool calls to conversation
      const assistantMsgForHistory = {
        role: "assistant" as const,
        content: assistantMessage.content || null,
        tool_calls: toolCalls,
      };
      messages.push(assistantMsgForHistory);

      for (const toolCall of toolCalls) {
        const toolName = toolCall.function.name;
        const toolArgs = parseToolArgs(toolCall.function.arguments);
        const toolCallId = toolCall.id;

        // Emit tool call start event
        onEvent({
          type: "tool_call_start",
          toolName,
          args: toolArgs,
        });

        // Find and execute the tool
        const tool = getToolByName(toolName);
        let result: string;

        if (tool) {
          try {
            const toolResult = await tool.execute(toolArgs, toolContext);
            result = toolResult.output;

            onEvent({
              type: "tool_call_result",
              toolName,
              result: toolResult.output,
              success: toolResult.success,
            });

            // If "done" tool was called, we're finished
            if (toolName === "done") {
              return;
            }
          } catch (error) {
            const errorMsg = error instanceof Error ? error.message : "Tool execution failed";
            result = `Error: ${errorMsg}`;
            onEvent({
              type: "tool_call_result",
              toolName,
              result: errorMsg,
              success: false,
            });
          }
        } else {
          result = `Unknown tool: ${toolName}`;
          onEvent({
            type: "tool_call_result",
            toolName,
            result: `Unknown tool: ${toolName}`,
            success: false,
          });
        }

        // Add tool result to messages
        messages.push({
          role: "tool",
          content: result,
          tool_call_id: toolCallId,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error in agent loop";
      onEvent({ type: "error", message });
      return;
    }
  }

  // Max iterations reached
  const latestHtml = vfs.getLatestHtml();
  if (latestHtml) {
    onEvent({ type: "done", html: latestHtml });
  } else {
    onEvent({ type: "error", message: "Maximum iterations reached without producing a design" });
  }
}

function parseToolArgs(argsString: string): Record<string, unknown> {
  try {
    return JSON.parse(argsString);
  } catch {
    return {};
  }
}

function extractHtml(content: string): string | null {
  // Try to extract from code blocks
  const htmlMatch = content.match(/```html\s*([\s\S]*?)```/);
  if (htmlMatch) return htmlMatch[1].trim();

  const codeMatch = content.match(/```\s*([\s\S]*?)```/);
  if (codeMatch) {
    const code = codeMatch[1].trim();
    if (code.includes("<!DOCTYPE") || code.includes("<html")) return code;
  }

  // Try to find HTML directly
  const doctypeStart = content.indexOf("<!DOCTYPE");
  const htmlTagStart = content.indexOf("<html");
  if (doctypeStart >= 0) return content.substring(doctypeStart);
  if (htmlTagStart >= 0) return content.substring(htmlTagStart);

  return null;
}
