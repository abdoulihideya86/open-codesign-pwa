import { create } from 'zustand';

export type ViewMode = 'hub' | 'workspace' | 'settings';
export type ViewportSize = 'desktop' | 'tablet' | 'mobile';
export type InteractionMode = 'default' | 'comment';

export interface Design {
  id: string;
  name: string;
  htmlContent: string;
  prompt: string;
  thumbnail: string | null;
  isStarred: boolean;
  viewport: string;
  createdAt: string;
  updatedAt: string;
  messages?: ChatMessage[];
  snapshots?: Snapshot[];
}

export interface ChatMessage {
  id: string;
  designId: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  toolName?: string;
  toolCallId?: string;
  metadata?: string;
  createdAt: string;
}

export interface Snapshot {
  id: string;
  designId: string;
  htmlContent: string;
  label: string | null;
  thumbnail: string | null;
  createdAt: string;
}

export interface AppConfig {
  id: string;
  model: string;
  theme: string;
  language: string;
  hasApiKey: boolean;
}

// Streaming event types (mirrors server-side AgentEvent)
export interface ThinkingEvent {
  type: 'thinking';
  content: string;
}
export interface ToolCallStartEvent {
  type: 'tool_call_start';
  toolName: string;
  args: Record<string, unknown>;
}
export interface ToolCallResultEvent {
  type: 'tool_call_result';
  toolName: string;
  result: string;
  success: boolean;
}
export interface TextDeltaEvent {
  type: 'text_delta';
  text: string;
}
export interface HtmlUpdateEvent {
  type: 'html_update';
  html: string;
}
export interface TweakSchemaEvent {
  type: 'tweak_schema';
  schema: TweakSchema;
}
export interface TodosEvent {
  type: 'todos';
  items: string[];
}
export interface DoneEvent {
  type: 'done';
  html: string;
}
export interface ErrorEvent {
  type: 'error';
  message: string;
}

export interface TweakSchema {
  colors?: Array<{ name: string; label: string; default: string }>;
  spacing?: Array<{ name: string; label: string; default: string; min: number; max: number; step: number }>;
  fonts?: Array<{ name: string; label: string; default: string; options: string[] }>;
}

export type StreamEvent =
  | ThinkingEvent
  | ToolCallStartEvent
  | ToolCallResultEvent
  | TextDeltaEvent
  | HtmlUpdateEvent
  | TweakSchemaEvent
  | TodosEvent
  | DoneEvent
  | ErrorEvent;

// Generation timeline entry for progress display
export interface GenerationStep {
  id: string;
  type: 'thinking' | 'tool_call' | 'text' | 'html_update' | 'done' | 'error';
  content: string;
  toolName?: string;
  toolArgs?: Record<string, unknown>;
  result?: string;
  success?: boolean;
  timestamp: number;
}

// Comment type for Comment Mode
export interface Comment {
  id: string;
  designId: string;
  text: string;
  status: 'pending' | 'applied' | 'dismissed';
  elementPath: string;
  elementText: string;
  rect: { x: number; y: number; width: number; height: number };
  createdAt: string;
}

// Tweak parameter type for Tweak Panel
export interface TweakParameter {
  key: string;
  label: string;
  type: 'color' | 'range' | 'select';
  value: string | number;
  defaultValue: string | number;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
}

// Virtual file for files panel
export interface VirtualFile {
  path: string;
  content: string;
  modified: boolean;
}

interface AppState {
  // Navigation
  currentView: ViewMode;
  setCurrentView: (view: ViewMode) => void;

  // Designs
  designs: Design[];
  setDesigns: (designs: Design[]) => void;
  activeDesignId: string | null;
  setActiveDesignId: (id: string | null) => void;
  activeDesign: () => Design | null;

  // Chat
  chatMessages: ChatMessage[];
  setChatMessages: (messages: ChatMessage[]) => void;
  addChatMessage: (message: ChatMessage) => void;

  // Generation
  isGenerating: boolean;
  setIsGenerating: (generating: boolean) => void;
  generationStatus: string;
  setGenerationStatus: (status: string) => void;
  generationSteps: GenerationStep[];
  addGenerationStep: (step: GenerationStep) => void;
  clearGenerationSteps: () => void;
  currentTodos: string[];
  setCurrentTodos: (todos: string[]) => void;
  generationStartTime: number | null;
  setGenerationStartTime: (time: number | null) => void;
  totalTokensUsed: number;
  setTotalTokensUsed: (tokens: number) => void;

  // Preview
  viewportSize: ViewportSize;
  setViewportSize: (size: ViewportSize) => void;
  previewHtml: string;
  setPreviewHtml: (html: string) => void;

  // Tweaks
  tweakSchema: TweakSchema | null;
  setTweakSchema: (schema: TweakSchema | null) => void;
  tweakParameters: TweakParameter[];
  setTweakParameters: (params: TweakParameter[]) => void;
  updateTweakParameter: (key: string, value: string | number) => void;

  // Interaction Mode
  interactionMode: InteractionMode;
  setInteractionMode: (mode: InteractionMode) => void;

  // Comments
  comments: Comment[];
  setComments: (comments: Comment[]) => void;
  addComment: (comment: Comment) => void;
  updateComment: (id: string, patch: Partial<Comment>) => void;

  // Snapshots
  snapshots: Snapshot[];
  setSnapshots: (snapshots: Snapshot[]) => void;

  // Virtual Files
  virtualFiles: VirtualFile[];
  setVirtualFiles: (files: VirtualFile[]) => void;

  // Config
  config: AppConfig | null;
  setConfig: (config: AppConfig) => void;

  // Mobile chat toggle
  showMobileChat: boolean;
  setShowMobileChat: (show: boolean) => void;

  // Workspace panel state
  activeWorkspacePanel: 'comments' | 'tweaks' | 'snapshots' | 'files' | null;
  setActiveWorkspacePanel: (panel: 'comments' | 'tweaks' | 'snapshots' | 'files' | null) => void;

  // PWA install
  installPrompt: unknown;
  setInstallPrompt: (prompt: unknown) => void;

  // Abort controller for cancellation
  abortController: AbortController | null;
  setAbortController: (controller: AbortController | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Navigation
  currentView: 'hub',
  setCurrentView: (view) => set({ currentView: view }),

  // Designs
  designs: [],
  setDesigns: (designs) => set({ designs }),
  activeDesignId: null,
  setActiveDesignId: (id) => set({ activeDesignId: id }),
  activeDesign: () => {
    const state = get();
    return state.designs.find((d) => d.id === state.activeDesignId) || null;
  },

  // Chat
  chatMessages: [],
  setChatMessages: (messages) => set({ chatMessages: messages }),
  addChatMessage: (message) =>
    set((state) => ({ chatMessages: [...state.chatMessages, message] })),

  // Generation
  isGenerating: false,
  setIsGenerating: (generating) => set({ isGenerating: generating }),
  generationStatus: '',
  setGenerationStatus: (status) => set({ generationStatus: status }),
  generationSteps: [],
  addGenerationStep: (step) =>
    set((state) => ({ generationSteps: [...state.generationSteps, step] })),
  clearGenerationSteps: () => set({ generationSteps: [] }),
  currentTodos: [],
  setCurrentTodos: (todos) => set({ currentTodos: todos }),
  generationStartTime: null,
  setGenerationStartTime: (time) => set({ generationStartTime: time }),
  totalTokensUsed: 0,
  setTotalTokensUsed: (tokens) => set({ totalTokensUsed: tokens }),

  // Preview
  viewportSize: 'desktop',
  setViewportSize: (size) => set({ viewportSize: size }),
  previewHtml: '',
  setPreviewHtml: (html) => set({ previewHtml: html }),

  // Tweaks
  tweakSchema: null,
  setTweakSchema: (schema) => set({ tweakSchema: schema }),
  tweakParameters: [],
  setTweakParameters: (params) => set({ tweakParameters: params }),
  updateTweakParameter: (key, value) =>
    set((state) => ({
      tweakParameters: state.tweakParameters.map((p) =>
        p.key === key ? { ...p, value } : p
      ),
    })),

  // Interaction Mode
  interactionMode: 'default',
  setInteractionMode: (mode) => set({ interactionMode: mode }),

  // Comments
  comments: [],
  setComments: (comments) => set({ comments }),
  addComment: (comment) =>
    set((state) => ({ comments: [...state.comments, comment] })),
  updateComment: (id, patch) =>
    set((state) => ({
      comments: state.comments.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    })),

  // Snapshots
  snapshots: [],
  setSnapshots: (snapshots) => set({ snapshots }),

  // Virtual Files
  virtualFiles: [],
  setVirtualFiles: (files) => set({ virtualFiles: files }),

  // Config
  config: null,
  setConfig: (config) => set({ config }),

  // Mobile chat toggle
  showMobileChat: false,
  setShowMobileChat: (show) => set({ showMobileChat: show }),

  // Workspace panel state
  activeWorkspacePanel: null,
  setActiveWorkspacePanel: (panel) => set({ activeWorkspacePanel: panel }),

  // PWA install
  installPrompt: null,
  setInstallPrompt: (prompt) => set({ installPrompt: prompt }),

  // Abort controller
  abortController: null,
  setAbortController: (controller) => set({ abortController: controller }),
}));
