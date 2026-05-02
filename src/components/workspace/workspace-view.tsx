'use client';

import { useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/design-store';
import {
  fetchDesignMessages,
  generateDesign,
  createDesign,
} from '@/lib/api';
import { ChatPanel } from './chat-panel';
import { PreviewPane } from './preview-pane';
import { PromptInput } from './prompt-input';
import { Button } from '@/components/ui/button';
import { ArrowRight, MessageSquare, X } from 'lucide-react';

export function WorkspaceView() {
  const {
    activeDesignId,
    designs,
    setDesigns,
    setActiveDesignId,
    setCurrentView,
    chatMessages,
    setChatMessages,
    addChatMessage,
    isGenerating,
    setIsGenerating,
    generationStatus,
    setGenerationStatus,
    previewHtml,
    setPreviewHtml,
    showMobileChat,
    setShowMobileChat,
  } = useAppStore();

  const activeDesign = designs.find((d) => d.id === activeDesignId);

  useEffect(() => {
    if (activeDesignId) {
      loadMessages();
      const design = designs.find((d) => d.id === activeDesignId);
      if (design?.htmlContent) {
        setPreviewHtml(design.htmlContent);
      } else {
        setPreviewHtml('');
      }
    } else {
      setChatMessages([]);
      setPreviewHtml('');
    }
  }, [activeDesignId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMessages = async () => {
    if (!activeDesignId) return;
    try {
      const messages = await fetchDesignMessages(activeDesignId);
      setChatMessages(messages);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const handleGenerate = useCallback(
    async (prompt: string) => {
      const state = useAppStore.getState();
      let currentDesignId = state.activeDesignId;
      let currentDesigns = state.designs;

      // Create design if none active
      if (!currentDesignId) {
        try {
          const design = await createDesign({
            name: prompt.slice(0, 40) + (prompt.length > 40 ? '...' : ''),
            prompt,
          });
          currentDesigns = [design, ...currentDesigns];
          setDesigns(currentDesigns);
          setActiveDesignId(design.id);
          currentDesignId = design.id;
        } catch (error) {
          console.error('Failed to create design:', error);
          return;
        }
      }

      // Add user message
      const userMsg = {
        id: `temp-${Date.now()}`,
        designId: currentDesignId,
        role: 'user' as const,
        content: prompt,
        createdAt: new Date().toISOString(),
      };
      addChatMessage(userMsg);

      // Start generation
      setIsGenerating(true);
      setGenerationStatus('جاري التحليل...');

      try {
        // Brief status animation
        await new Promise((r) => setTimeout(r, 500));
        setGenerationStatus('يتم إنشاء التصميم...');

        const result = await generateDesign({
          prompt,
          designId: currentDesignId,
        });

        setPreviewHtml(result.html);
        setGenerationStatus('');

        // Add assistant message
        const assistantMsg = {
          id: `temp-assistant-${Date.now()}`,
          designId: currentDesignId,
          role: 'assistant' as const,
          content: result.html,
          createdAt: new Date().toISOString(),
        };
        addChatMessage(assistantMsg);

        // Update design in list
        const updatedDesigns = useAppStore.getState().designs.map((d) =>
          d.id === currentDesignId
            ? { ...d, htmlContent: result.html, updatedAt: new Date().toISOString() }
            : d
        );
        setDesigns(updatedDesigns);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'حدث خطأ أثناء التوليد';
        setGenerationStatus(`خطأ: ${message}`);
        const errorMsg = {
          id: `temp-error-${Date.now()}`,
          designId: currentDesignId!,
          role: 'assistant' as const,
          content: `خطأ: ${message}`,
          createdAt: new Date().toISOString(),
        };
        addChatMessage(errorMsg);
      } finally {
        setIsGenerating(false);
        setTimeout(() => setGenerationStatus(''), 2000);
      }
    },
    [setDesigns, setActiveDesignId, addChatMessage, setIsGenerating, setGenerationStatus, setPreviewHtml]
  );

  const handleBack = () => {
    setActiveDesignId(null);
    setCurrentView('hub');
  };

  return (
    <div className="h-full flex flex-col md:flex-row">
      {/* Chat Panel - Desktop */}
      <div className="hidden md:flex md:w-[360px] md:flex-col md:border-l md:border-border/50 bg-background/50">
        {/* Chat Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleBack}
            >
              <ArrowRight className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium truncate max-w-[180px]" dir="rtl">
              {activeDesign?.name || 'تصميم جديد'}
            </span>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-hidden">
          <ChatPanel />
        </div>

        {/* Prompt Input */}
        <PromptInput onSubmit={handleGenerate} isGenerating={isGenerating} />
      </div>

      {/* Preview Area */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between px-3 py-2 border-b border-border/50 bg-background/80 backdrop-blur-sm">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 text-muted-foreground"
            onClick={handleBack}
          >
            <ArrowRight className="w-4 h-4" />
            رجوع
          </Button>
          <span className="text-sm font-medium truncate max-w-[200px]" dir="rtl">
            {activeDesign?.name || 'تصميم جديد'}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setShowMobileChat(!showMobileChat)}
          >
            <MessageSquare className="w-4 h-4" />
          </Button>
        </div>

        {/* Preview */}
        <div className="flex-1 min-h-0">
          <PreviewPane />
        </div>

        {/* Mobile Prompt Input */}
        <div className="md:hidden">
          <PromptInput onSubmit={handleGenerate} isGenerating={isGenerating} />
        </div>
      </div>

      {/* Mobile Chat Overlay */}
      {showMobileChat && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col bg-background">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
            <h3 className="text-sm font-semibold">الدردشة</h3>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setShowMobileChat(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex-1 overflow-hidden">
            <ChatPanel />
          </div>
        </div>
      )}
    </div>
  );
}