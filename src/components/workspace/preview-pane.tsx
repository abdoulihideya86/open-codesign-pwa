'use client';

import { useAppStore, type ViewportSize, type Comment, type InteractionMode } from '@/lib/design-store';
import { ViewportSwitcher } from './viewport-switcher';
import { PinOverlay } from './comment/pin-overlay';
import { CommentBubble } from './comment/comment-bubble';
import { ExportDialog } from './export-dialog';
import { AlertCircle, Code, Download, Maximize2, RefreshCw, ZoomIn, ZoomOut, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import { applyComment } from '@/lib/api';
import { toast } from 'sonner';

const viewportWidths: Record<ViewportSize, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
};

// Script to inject into iframe for click detection
const IFRAME_CLICK_SCRIPT = `
<script>
(function() {
  document.addEventListener('click', function(e) {
    e.preventDefault();
    e.stopPropagation();

    var el = e.target;
    var path = [];
    while (el && el !== document) {
      var selector = el.tagName.toLowerCase();
      if (el.id) {
        selector += '#' + el.id;
      } else if (el.className && typeof el.className === 'string') {
        var classes = el.className.trim().split(/\\s+/).slice(0, 2).join('.');
        if (classes) selector += '.' + classes;
      }
      path.unshift(selector);
      el = el.parentElement;
    }

    var rect = e.target.getBoundingClientRect();
    var text = e.target.textContent || '';
    if (text.length > 100) text = text.substring(0, 100);

    window.parent.postMessage({
      type: 'iframe-element-click',
      elementPath: path.join(' > '),
      elementText: text,
      rect: {
        x: Math.round(rect.left),
        y: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      }
    }, '*');
  }, true);
})();
</script>
`;

export function PreviewPane() {
  const {
    previewHtml,
    viewportSize,
    activeDesignId,
    isGenerating,
    interactionMode,
    setInteractionMode,
    comments,
    addComment,
    updateComment,
    setPreviewHtml,
    tweakParameters,
    activeDesign,
    setDesigns,
    designs,
  } = useAppStore();

  const [zoom, setZoom] = useState(100);
  const [iframeKey, setIframeKey] = useState(0);
  const [commentBubble, setCommentBubble] = useState<{
    position: { x: number; y: number };
    elementInfo: {
      elementPath: string;
      elementText: string;
      rect: { x: number; y: number; width: number; height: number };
    };
  } | null>(null);
  const [applyingComment, setApplyingComment] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  // Apply tweak parameters to the HTML
  const processedHtml = useCallback(() => {
    if (!previewHtml || tweakParameters.length === 0) return previewHtml;

    let html = previewHtml;
    // Replace CSS custom properties with tweaked values
    for (const param of tweakParameters) {
      if (param.value !== param.defaultValue) {
        // Replace in :root or anywhere the CSS variable is defined
        const varName = param.key.startsWith('--') ? param.key : `--${param.key}`;
        const regex = new RegExp(`${varName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*[^;]+`, 'g');
        const unit = param.type === 'range' ? 'px' : '';
        html = html.replace(regex, `${varName}: ${param.value}${unit}`);
      }
    }
    return html;
  }, [previewHtml, tweakParameters]);

  // Inject click listener script into iframe content
  const iframeSrcDoc = useCallback(() => {
    const html = processedHtml();
    if (!html) return '';
    if (interactionMode !== 'comment') return html;

    // Inject the click script before </body> or at the end
    if (html.includes('</body>')) {
      return html.replace('</body>', `${IFRAME_CLICK_SCRIPT}</body>`);
    }
    return html + IFRAME_CLICK_SCRIPT;
  }, [processedHtml, interactionMode]);

  // Listen for postMessage from iframe
  useEffect(() => {
    if (interactionMode !== 'comment') return;

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'iframe-element-click') {
        const { elementPath, elementText, rect } = event.data;

        // Position the comment bubble relative to the preview container
        setCommentBubble({
          position: { x: rect.x + 10, y: rect.y + rect.height / 2 },
          elementInfo: { elementPath, elementText, rect },
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [interactionMode]);

  const handleExportHtml = useCallback(() => {
    if (!previewHtml) return;
    setShowExportDialog(true);
  }, [previewHtml]);

  const handleViewCode = useCallback(() => {
    if (!previewHtml) return;
    const blob = new Blob([previewHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }, [previewHtml]);

  const handleRefresh = useCallback(() => {
    setIframeKey((k) => k + 1);
  }, []);

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(z + 10, 200));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(z - 10, 50));
  }, []);

  const toggleCommentMode = useCallback(() => {
    const newMode: InteractionMode = interactionMode === 'comment' ? 'default' : 'comment';
    setInteractionMode(newMode);
    setCommentBubble(null);
    // Refresh iframe to inject/remove click listener
    setIframeKey((k) => k + 1);
  }, [interactionMode, setInteractionMode]);

  const handleCommentSubmit = useCallback(
    async (commentData: Omit<Comment, 'id' | 'createdAt' | 'status'>) => {
      const comment: Comment = {
        ...commentData,
        id: `comment-${Date.now()}`,
        designId: activeDesignId || '',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      addComment(comment);
      setCommentBubble(null);

      // Auto-apply the comment
      if (activeDesignId && previewHtml) {
        setApplyingComment(true);
        try {
          const result = await applyComment({
            designId: activeDesignId,
            html: previewHtml,
            comment: commentData.text,
            selection: {
              elementPath: commentData.elementPath,
              elementText: commentData.elementText,
              rect: commentData.rect,
            },
          });

          setPreviewHtml(result.html);

          // Update design in store
          const updatedDesigns = designs.map((d) =>
            d.id === activeDesignId
              ? { ...d, htmlContent: result.html, updatedAt: new Date().toISOString() }
              : d
          );
          setDesigns(updatedDesigns);

          // Mark comment as applied
          updateComment(comment.id, { status: 'applied' });
        } catch (error) {
          console.error('Failed to apply comment:', error);
        } finally {
          setApplyingComment(false);
        }
      }
    },
    [activeDesignId, previewHtml, addComment, setPreviewHtml, updateComment, designs, setDesigns]
  );

  const handleCommentCancel = useCallback(() => {
    setCommentBubble(null);
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <ViewportSwitcher />
        <div className="flex items-center gap-1">
          {/* Comment Mode Toggle */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={interactionMode === 'comment' ? 'default' : 'ghost'}
                  size="icon"
                  className={`h-8 w-8 ${
                    interactionMode === 'comment'
                      ? 'bg-[#c96442] hover:bg-[#b5573a] text-white'
                      : ''
                  }`}
                  onClick={toggleCommentMode}
                  disabled={!previewHtml}
                >
                  <MessageCircle className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {interactionMode === 'comment' ? 'إيقاف وضع التعليقات' : 'وضع التعليقات'}
              </TooltipContent>
            </Tooltip>

            {/* Zoom controls */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleZoomOut}
                  disabled={zoom <= 50}
                >
                  <ZoomOut className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>تصغير</TooltipContent>
            </Tooltip>
            <span className="text-xs text-muted-foreground w-10 text-center">{zoom}%</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleZoomIn}
                  disabled={zoom >= 200}
                >
                  <ZoomIn className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>تكبير</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleRefresh}
                  disabled={!previewHtml}
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>تحديث</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleViewCode}
                  disabled={!previewHtml}
                >
                  <Code className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>عرض الكود</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleExportHtml}
                  disabled={!previewHtml}
                >
                  <Download className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>تصدير</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <ExportDialog open={showExportDialog} onOpenChange={setShowExportDialog} />
        </div>
      </div>

      {/* Comment mode indicator */}
      {interactionMode === 'comment' && (
        <div className="px-3 py-1.5 bg-[#c96442]/10 border-b border-[#c96442]/20 flex items-center justify-between" dir="rtl">
          <span className="text-[11px] text-[#c96442] font-medium flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5" />
            وضع التعليقات — انقر على أي عنصر لإضافة تعليق
          </span>
          {applyingComment && (
            <span className="text-[10px] text-[#c96442]/70 animate-pulse">جاري التطبيق...</span>
          )}
        </div>
      )}

      {/* Preview Area */}
      <div className="flex-1 bg-muted/20 flex items-start justify-center overflow-auto p-4" ref={previewContainerRef}>
        {isGenerating && !previewHtml ? (
          // Loading skeleton during initial generation
          <div className="w-full max-w-4xl space-y-3">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-64 w-full" />
            <div className="flex gap-3">
              <Skeleton className="h-32 flex-1" />
              <Skeleton className="h-32 flex-1" />
              <Skeleton className="h-32 flex-1" />
            </div>
          </div>
        ) : previewHtml ? (
          <div
            className="bg-white rounded-lg shadow-2xl overflow-hidden transition-all duration-300 relative"
            style={{
              width: viewportWidths[viewportSize],
              maxWidth: '100%',
              height: viewportSize === 'desktop' ? '100%' : viewportSize === 'tablet' ? '1024px' : '812px',
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top center',
            }}
          >
            {/* Live indicator */}
            {isGenerating && (
              <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#c96442]/90 text-white text-[10px] font-medium">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                مباشر
              </div>
            )}

            {/* Comment pins overlay */}
            <PinOverlay iframeRef={iframeRef} />

            {/* Comment bubble */}
            {commentBubble && (
              <CommentBubble
                position={commentBubble.position}
                elementInfo={commentBubble.elementInfo}
                onSubmit={handleCommentSubmit}
                onCancel={handleCommentCancel}
              />
            )}

            <iframe
              ref={iframeRef}
              key={iframeKey}
              srcDoc={iframeSrcDoc()}
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              title="معاينة التصميم"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-20">
            <div className="w-16 h-16 rounded-2xl bg-muted/30 flex items-center justify-center mb-4">
              <Maximize2 className="w-8 h-8" />
            </div>
            <p className="text-sm font-medium">المعاينة ستظهر هنا</p>
            <p className="text-xs mt-1 text-muted-foreground/60">
              اكتب وصف التصميم في الدردشة للبدء
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
