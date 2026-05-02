import { create } from 'zustand';

export type ViewMode = 'hub' | 'workspace' | 'settings';
export type ViewportSize = 'desktop' | 'tablet' | 'mobile';

export interface Design {
  id: string;
  name: string;
  htmlContent: string;
  prompt: string;
  thumbnail: string | null;
  isStarred: boolean;
  createdAt: string;
  updatedAt: string;
  messages?: ChatMessage[];
}

export interface ChatMessage {
  id: string;
  designId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface AppConfig {
  id: string;
  apiKey: string | null;
  model: string;
  theme: string;
  language: string;
  provider: string;
  hasApiKey: boolean;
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

  // Preview
  viewportSize: ViewportSize;
  setViewportSize: (size: ViewportSize) => void;
  previewHtml: string;
  setPreviewHtml: (html: string) => void;

  // Config
  config: AppConfig | null;
  setConfig: (config: AppConfig) => void;

  // Mobile chat toggle
  showMobileChat: boolean;
  setShowMobileChat: (show: boolean) => void;

  // PWA install
  installPrompt: unknown;
  setInstallPrompt: (prompt: unknown) => void;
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

  // Preview
  viewportSize: 'desktop',
  setViewportSize: (size) => set({ viewportSize: size }),
  previewHtml: '',
  setPreviewHtml: (html) => set({ previewHtml: html }),

  // Config
  config: null,
  setConfig: (config) => set({ config }),

  // Mobile chat toggle
  showMobileChat: false,
  setShowMobileChat: (show) => set({ showMobileChat: show }),

  // PWA install
  installPrompt: null,
  setInstallPrompt: (prompt) => set({ installPrompt: prompt }),
}));