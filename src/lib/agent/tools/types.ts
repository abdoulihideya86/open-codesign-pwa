import { z } from "zod";

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: z.ZodType<unknown>;
  execute: (args: unknown, context: ToolContext) => Promise<ToolResult>;
}

export interface ToolContext {
  designId: string;
  vfs: import("./virtual-fs").VirtualFS;
  emit: (event: AgentEvent) => void;
  abortSignal?: AbortSignal;
}

export interface ToolResult {
  success: boolean;
  output: string;
  data?: Record<string, unknown>;
}

export type AgentEvent =
  | { type: "thinking"; content: string }
  | { type: "tool_call_start"; toolName: string; args: Record<string, unknown> }
  | { type: "tool_call_result"; toolName: string; result: string; success: boolean }
  | { type: "text_delta"; text: string }
  | { type: "html_update"; html: string }
  | { type: "tweak_schema"; schema: TweakSchema }
  | { type: "todos"; items: string[] }
  | { type: "done"; html: string }
  | { type: "error"; message: string };

export interface TweakSchema {
  colors?: Array<{ name: string; label: string; default: string }>;
  spacing?: Array<{ name: string; label: string; default: string; min: number; max: number; step: number }>;
  fonts?: Array<{ name: string; label: string; default: string; options: string[] }>;
}
