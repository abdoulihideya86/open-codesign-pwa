import type { ToolDefinition } from "./types";
import { textEditorTool } from "./text-editor";
import { tweakSchemaTool } from "./tweak-schema";
import { generateImageTool } from "./generate-image";
import { readDesignSystemTool } from "./read-design-system";
import { setTodosTool } from "./set-todos";
import { doneTool } from "./done";

export const allTools: ToolDefinition[] = [
  textEditorTool,
  tweakSchemaTool,
  generateImageTool,
  readDesignSystemTool,
  setTodosTool,
  doneTool,
];

export function getToolByName(name: string): ToolDefinition | undefined {
  return allTools.find((t) => t.name === name);
}

export { textEditorTool } from "./text-editor";
export { tweakSchemaTool } from "./tweak-schema";
export { generateImageTool } from "./generate-image";
export { readDesignSystemTool } from "./read-design-system";
export { setTodosTool } from "./set-todos";
export { doneTool } from "./done";
export type { ToolDefinition, ToolContext, ToolResult, AgentEvent, TweakSchema } from "./types";
