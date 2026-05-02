'use client';

import { useEffect, useCallback, useRef, useState } from 'react';
import { useAppStore, type GenerationStep, type Comment, type Snapshot, type VirtualFile } from '@/lib/design-store';
import {
  fetchDesignMessages,
  streamGenerate,
  createDesign,
  createSnapshot,
  applyComment,
} from '@/lib/api';
import { ChatPanel } from './chat-panel';
import { PreviewPane } from './preview-pane';
import { PromptInput } from './prompt-input';
import { GenerationProgress } from './generation-progress';
import { TweakPanel } from './tweak-panel';
import { CommentsPanel } from './comment/comments-panel';
import { SnapshotPanel } from './snapshot-panel';
import { FilesPanel } from './files-panel';
import { ModelPicker } from './model-picker';
import { Button } from '@/components/ui/button';
import { ArrowRight, MessageSquare, X, Bot, MessageCircle, SlidersHorizontal, History, FolderOpen, XCircle } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

type WorkspacePanel = 'comments' | 'tweaks' | 'snapshots' | 'files';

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
    generationSteps,
    addGenerationStep,
    clearGenerationSteps,
    currentTodos,
    setCurrentTodos,
    previewHtml,
    setPreviewHtml,
    tweakSchema,
    setTweakSchema,
    tweakParameters,
    updateTweakParameter,
    showMobileChat,
    setShowMobileChat,
    abortController,
    setAbortController,
    interactionMode,
    comments,
    updateComment,
    snapshots,
    setSnapshots,
    setVirtualFiles,
    generationStartTime,
    setGenerationStartTime,
    totalTokensUsed: _totalTokensUsed,
    setTotalTokensUsed,
    activeWorkspacePanel,
    setActiveWorkspacePanel,
  } = useAppStore();

  const activeDesign = designs.find((d) => d.id === activeDesignId);
  const streamRef = useRef<AbortController | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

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
      clearGenerationSteps();
      setTweakSchema(null);
      setGenerationStartTime(Date.now());

      // Create abort controller
      const controller = new AbortController();
      streamRef.current = controller;
      setAbortController(controller);

      try {
        let accumulatedText = '';

        // Use streaming generation
        const stream = streamGenerate(
          {
            prompt,
            designId: currentDesignId,
          },
          controller.signal
        );

        for await (const event of stream) {
          // Check if aborted
          if (controller.signal.aborted) break;

          switch (event.type) {
            case 'thinking':
              setGenerationStatus(event.content || 'جاري التفكير...');
              addGenerationStep({
                id: `step-${Date.now()}-think`,
                type: 'thinking',
                content: event.content,
                timestamp: Date.now(),
              });
              break;

            case 'tool_call_start':
              setGenerationStatus(getToolStatusMessage(event.toolName));
              addGenerationStep({
                id: `step-${Date.now()}-tool-${event.toolName}`,
                type: 'tool_call',
                content: event.toolName,
                toolName: event.toolName,
                toolArgs: event.args,
                timestamp: Date.now(),
              });
              break;

            case 'tool_call_result':
              addGenerationStep({
                id: `step-${Date.now()}-result-${event.toolName}`,
                type: 'tool_call',
                content: event.toolName,
                toolName: event.toolName,
                result: event.result,
                success: event.success,
                timestamp: Date.now(),
              });
              break;

            case 'text_delta':
              accumulatedText += event.text;
              break;

            case 'html_update':
              setPreviewHtml(event.html);
              // Update virtual files
              updateVirtualFilesFromHtml(event.html);
              break;

            case 'tweak_schema':
              setTweakSchema(event.schema);
              break;

            case 'todos':
              setCurrentTodos(event.items);
              break;

            case 'done':
              setPreviewHtml(event.html);
              setGenerationStatus('');
              setTotalTokensUsed(useAppStore.getState().totalTokensUsed + event.html.length);
              // Add assistant message
              const assistantMsg = {
                id: `temp-assistant-${Date.now()}`,
                designId: currentDesignId!,
                role: 'assistant' as const,
                content: accumulatedText || 'تم إنشاء التصميم بنجاح ✨',
                createdAt: new Date().toISOString(),
              };
              addChatMessage(assistantMsg);

              // Update design in list
              const updatedDesigns = useAppStore.getState().designs.map((d) =>
                d.id === currentDesignId
                  ? { ...d, htmlContent: event.html, updatedAt: new Date().toISOString() }
                  : d
              );
              setDesigns(updatedDesigns);

              // Auto-create snapshot
              try {
                await createSnapshot({
                  designId: currentDesignId!,
                  htmlContent: event.html,
                  label: `توليد تلقائي - ${new Date().toLocaleTimeString('ar')}`,
                });
              } catch (e) {
                // Non-critical
              }

              // Update virtual files
              updateVirtualFilesFromHtml(event.html);
              break;

            case 'error':
              setGenerationStatus(`خطأ: ${event.message}`);
              const errorMsg = {
                id: `temp-error-${Date.now()}`,
                designId: currentDesignId!,
                role: 'assistant' as const,
                content: `❌ خطأ: ${event.message}`,
                createdAt: new Date().toISOString(),
              };
              addChatMessage(errorMsg);
              break;
          }
        }
      } catch (error: unknown) {
        if (error instanceof Error && error.name === 'AbortError') {
          setGenerationStatus('تم إلغاء التوليد');
          const cancelMsg = {
            id: `temp-cancel-${Date.now()}`,
            designId: currentDesignId!,
            role: 'assistant' as const,
            content: '⏹️ تم إلغاء التوليد',
            createdAt: new Date().toISOString(),
          };
          addChatMessage(cancelMsg);
        } else {
          const message = error instanceof Error ? error.message : 'حدث خطأ أثناء التوليد';
          setGenerationStatus(`خطأ: ${message}`);
          const errorMsg = {
            id: `temp-error-${Date.now()}`,
            designId: currentDesignId!,
            role: 'assistant' as const,
            content: `❌ خطأ: ${message}`,
            createdAt: new Date().toISOString(),
          };
          addChatMessage(errorMsg);
        }
      } finally {
        setIsGenerating(false);
        streamRef.current = null;
        setAbortController(null);
        setGenerationStartTime(null);
        setTimeout(() => {
          setGenerationStatus('');
          clearGenerationSteps();
          setCurrentTodos([]);
        }, 3000);
      }
    },
    [setDesigns, setActiveDesignId, addChatMessage, setIsGenerating, setGenerationStatus, addGenerationStep, clearGenerationSteps, setCurrentTodos, setPreviewHtml, setTweakSchema, setAbortController, setGenerationStartTime, setTotalTokensUsed, setVirtualFiles]
  );

  const handleCancel = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.abort();
    }
  }, []);

  const handleBack = () => {
    setActiveDesignId(null);
    setCurrentView('hub');
  };

  // Handle tweak changes - apply CSS custom property changes to preview
  const handleTweakChange = useCallback((key: string, value: string | number) => {
    // The PreviewPane already handles tweak parameters via processedHtml
    // This is a no-op as the preview updates automatically from the store
  }, []);

  // Handle comment highlight
  const handleHighlightComment = useCallback((comment: Comment) => {
    // Scroll to or highlight the comment in the preview
    // For now, just toggle interaction mode to comment
  }, []);

  // Handle comment apply via panel
  const handleApplyComment = useCallback(
    async (comment: Comment) => {
      if (!activeDesignId || !previewHtml) return;

      try {
        const result = await applyComment({
          designId: activeDesignId,
          html: previewHtml,
          comment: comment.text,
          selection: {
            elementPath: comment.elementPath,
            elementText: comment.elementText,
            rect: comment.rect,
          },
        });

        setPreviewHtml(result.html);
        updateComment(comment.id, { status: 'applied' });

        const updatedDesigns = designs.map((d) =>
          d.id === activeDesignId
            ? { ...d, htmlContent: result.html, updatedAt: new Date().toISOString() }
            : d
        );
        setDesigns(updatedDesigns);
      } catch (error) {
        console.error('Failed to apply comment:', error);
      }
    },
    [activeDesignId, previewHtml, updateComment, designs, setDesigns, setPreviewHtml]
  );

  // Handle snapshot restore
  const handleRestoreSnapshot = useCallback(
    (snapshot: Snapshot) => {
      setPreviewHtml(snapshot.htmlContent);
      const updatedDesigns = designs.map((d) =>
        d.id === activeDesignId
          ? { ...d, htmlContent: snapshot.htmlContent, updatedAt: new Date().toISOString() }
          : d
      );
      setDesigns(updatedDesigns);
    },
    [activeDesignId, designs, setDesigns, setPreviewHtml]
  );

  // Handle snapshot preview
  const handlePreviewSnapshot = useCallback((snapshot: Snapshot) => {
    setPreviewHtml(snapshot.htmlContent);
  }, [setPreviewHtml]);

  // Update virtual files from HTML content
  const updateVirtualFilesFromHtml = useCallback(
    (html: string) => {
      const files: VirtualFile[] = [];

      // Extract HTML
      if (html) {
        files.push({
          path: 'index.html',
          content: html,
          modified: true,
        });
      }

      // Try to extract inline CSS
      const styleMatch = html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
      if (styleMatch) {
        const cssContent = styleMatch.map((s) => s.replace(/<\/?style[^>]*>/gi, '')).join('\n\n');
        if (cssContent.trim()) {
          files.push({
            path: 'styles.css',
            content: cssContent,
            modified: true,
          });
        }
      }

      // Try to extract inline JS
      const scriptMatch = html.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
      if (scriptMatch) {
        const jsContent = scriptMatch
          .filter((s) => !s.includes('src='))
          .map((s) => s.replace(/<\/?script[^>]*>/gi, ''))
          .join('\n\n');
        if (jsContent.trim()) {
          files.push({
            path: 'script.js',
            content: jsContent,
            modified: true,
          });
        }
      }

      setVirtualFiles(files);
    },
    [setVirtualFiles]
  );

  const togglePanel = (panel: WorkspacePanel) => {
    if (activeWorkspacePanel === panel && panelOpen) {
      setPanelOpen(false);
      setActiveWorkspacePanel(null);
    } else {
      setActiveWorkspacePanel(panel);
      setPanelOpen(true);
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setActiveWorkspacePanel(null);
  };

  const getPanelTitle = () => {
    switch (activeWorkspacePanel) {
      case 'comments': return 'التعليقات';
      case 'tweaks': return 'تعديل المعلمات';
      case 'snapshots': return 'اللقطات';
      case 'files': return 'الملفات';
      default: return '';
    }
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
            <span className="text-sm font-medium truncate max-w-[140px]" dir="rtl">
              {activeDesign?.name || 'تصميم جديد'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ModelPicker />
            {isGenerating && (
              <div className="flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-[#c96442] animate-pulse" />
                <span className="text-[10px] text-[#c96442] font-medium">يعمل</span>
              </div>
            )}
          </div>
        </div>

        {/* Generation Progress */}
        <GenerationProgress />

        {/* Chat Messages */}
        <div className="flex-1 overflow-hidden">
          <ChatPanel />
        </div>

        {/* Prompt Input */}
        <PromptInput
          onSubmit={handleGenerate}
          onCancel={handleCancel}
          isGenerating={isGenerating}
        />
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

        {/* Mobile progress */}
        <div className="md:hidden">
          <GenerationProgress />
        </div>

        {/* Preview + Panel area */}
        <div className="flex-1 min-h-0 flex">
          {/* Preview */}
          <div className="flex-1 min-h-0">
            <PreviewPane />
          </div>

          {/* Side Panel - Desktop */}
          {panelOpen && activeWorkspacePanel && (
            <div className="hidden md:flex w-[300px] flex-col border-r border-border/50 bg-background/50">
              {/* Panel Header */}
              <div className="flex items-center justify-between px-3 py-2 border-b border-border/50">
                <span className="text-sm font-medium" dir="rtl">{getPanelTitle()}</span>
                <button onClick={closePanel} className="p-1 rounded hover:bg-muted/50">
                  <XCircle className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              {/* Panel Content */}
              <div className="flex-1 min-h-0 overflow-hidden">
                {activeWorkspacePanel === 'comments' && (
                  <CommentsPanel
                    onHighlightComment={handleHighlightComment}
                    onApplyComment={handleApplyComment}
                  />
                )}
                {activeWorkspacePanel === 'tweaks' && (
                  <TweakPanel onTweakChange={handleTweakChange} />
                )}
                {activeWorkspacePanel === 'snapshots' && (
                  <SnapshotPanel
                    onRestore={handleRestoreSnapshot}
                    onPreview={handlePreviewSnapshot}
                  />
                )}
                {activeWorkspacePanel === 'files' && (
                  <FilesPanel />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Panel toolbar - Desktop */}
        <div className="hidden md:flex items-center gap-1 px-3 py-1.5 border-t border-border/50 bg-muted/10">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={activeWorkspacePanel === 'comments' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7 gap-1.5 text-[11px]"
                  onClick={() => togglePanel('comments')}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  التعليقات
                  {comments.filter((c) => c.status === 'pending').length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-[#c96442] text-white text-[9px] flex items-center justify-center">
                      {comments.filter((c) => c.status === 'pending').length}
                    </span>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>التعليقات</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={activeWorkspacePanel === 'tweaks' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7 gap-1.5 text-[11px]"
                  onClick={() => togglePanel('tweaks')}
                  disabled={!tweakSchema}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  المعلمات
                </Button>
              </TooltipTrigger>
              <TooltipContent>تعديل المعلمات</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={activeWorkspacePanel === 'snapshots' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7 gap-1.5 text-[11px]"
                  onClick={() => togglePanel('snapshots')}
                >
                  <History className="w-3.5 h-3.5" />
                  اللقطات
                </Button>
              </TooltipTrigger>
              <TooltipContent>اللقطات</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={activeWorkspacePanel === 'files' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7 gap-1.5 text-[11px]"
                  onClick={() => togglePanel('files')}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  الملفات
                </Button>
              </TooltipTrigger>
              <TooltipContent>الملفات</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Mobile Prompt Input */}
        <div className="md:hidden">
          <PromptInput
            onSubmit={handleGenerate}
            onCancel={handleCancel}
            isGenerating={isGenerating}
          />
        </div>
      </div>

      {/* Mobile Chat Overlay */}
      {showMobileChat && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col bg-background">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">الدردشة</h3>
              {isGenerating && (
                <span className="text-[10px] text-[#c96442] font-medium flex items-center gap-1">
                  <Bot className="w-3 h-3 animate-pulse" />
                  يعمل
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setShowMobileChat(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <GenerationProgress />
          <div className="flex-1 overflow-hidden">
            <ChatPanel />
          </div>
          <PromptInput
            onSubmit={handleGenerate}
            onCancel={handleCancel}
            isGenerating={isGenerating}
          />
        </div>
      )}
    </div>
  );
}

function getToolStatusMessage(toolName: string): string {
  switch (toolName) {
    case 'text_editor':
      return '✏️ تعديل الملفات...';
    case 'declare_tweak_schema':
      return '🎨 إعداد معلمات التصميم...';
    case 'generate_image':
      return '🖼️ إنشاء صورة...';
    case 'read_design_system':
      return '🎨 قراءة نظام التصميم...';
    case 'set_todos':
      return '📋 تحديث خطة العمل...';
    case 'done':
      return '✅ اكتمل!';
    default:
      return `🔧 ${toolName}...`;
  }
}
