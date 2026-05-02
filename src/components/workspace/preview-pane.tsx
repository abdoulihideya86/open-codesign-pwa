'use client';

import { useAppStore, type ViewportSize } from '@/lib/design-store';
import { ViewportSwitcher } from './viewport-switcher';
import { AlertCircle, Code, Download, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const viewportWidths: Record<ViewportSize, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
};

export function PreviewPane() {
  const { previewHtml, viewportSize, activeDesignId } = useAppStore();

  const handleExportHtml = () => {
    if (!previewHtml) return;
    const blob = new Blob([previewHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `design-${activeDesignId || 'export'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleViewCode = () => {
    if (!previewHtml) return;
    const blob = new Blob([previewHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <ViewportSwitcher />
        <div className="flex items-center gap-1">
          <TooltipProvider>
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
              <TooltipContent>تصدير HTML</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* Preview Area */}
      <div className="flex-1 bg-muted/20 flex items-start justify-center overflow-auto p-4">
        {previewHtml ? (
          <div
            className="bg-white rounded-lg shadow-2xl overflow-hidden transition-all duration-300"
            style={{
              width: viewportWidths[viewportSize],
              maxWidth: '100%',
              height: viewportSize === 'desktop' ? '100%' : viewportSize === 'tablet' ? '1024px' : '812px',
            }}
          >
            <iframe
              srcDoc={previewHtml}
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