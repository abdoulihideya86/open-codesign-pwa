'use client';

import { useState } from 'react';
import { useAppStore } from '@/lib/design-store';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  FileText,
  FileDown,
  Presentation,
  FolderArchive,
  FileCode,
  Download,
  Loader2,
  Check,
} from 'lucide-react';

interface ExportFormat {
  id: 'html' | 'pdf' | 'pptx' | 'zip' | 'markdown';
  name: string;
  description: string;
  icon: React.ReactNode;
  extension: string;
}

const EXPORT_FORMATS: ExportFormat[] = [
  {
    id: 'html',
    name: 'HTML',
    description: 'ملف HTML مستقل مع CSS مدمج',
    icon: <FileCode className="w-5 h-5" />,
    extension: '.html',
  },
  {
    id: 'pdf',
    name: 'PDF',
    description: 'مستند PDF مع صفحة غلاف ومعلومات التصميم',
    icon: <FileText className="w-5 h-5" />,
    extension: '.pdf',
  },
  {
    id: 'pptx',
    name: 'PowerPoint',
    description: 'عرض تقديمي مع شرائح من التصميم',
    icon: <Presentation className="w-5 h-5" />,
    extension: '.pptx',
  },
  {
    id: 'zip',
    name: 'ZIP',
    description: 'حزمة ملفات تحتوي HTML و README والأصول',
    icon: <FolderArchive className="w-5 h-5" />,
    extension: '.zip',
  },
  {
    id: 'markdown',
    name: 'Markdown',
    description: 'مستند Markdown مع محتوى التصميم ومعلوماته',
    icon: <FileDown className="w-5 h-5" />,
    extension: '.md',
  },
];

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportDialog({ open, onOpenChange }: ExportDialogProps) {
  const { previewHtml, activeDesign } = useAppStore();
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const designName = activeDesign?.name || 'design';

  const handleExport = async () => {
    if (!selectedFormat || !previewHtml) return;

    setIsExporting(true);
    setExportSuccess(false);

    try {
      const res = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: selectedFormat.id,
          htmlContent: previewHtml,
          designName,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'فشل التصدير');
      }

      // Download the file
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${designName}${selectedFormat.extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportSuccess(true);
      setTimeout(() => {
        setExportSuccess(false);
        onOpenChange(false);
      }, 1500);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const estimateSize = (format: ExportFormat): string => {
    if (!previewHtml) return '~0 KB';
    const baseSize = new Blob([previewHtml]).size;
    switch (format.id) {
      case 'html': return `~${formatBytes(baseSize * 1.1)}`;
      case 'pdf': return `~${formatBytes(baseSize * 0.3)}`;
      case 'pptx': return `~${formatBytes(Math.max(baseSize * 0.5, 50000))}`;
      case 'zip': return `~${formatBytes(baseSize * 1.2)}`;
      case 'markdown': return `~${formatBytes(baseSize * 0.4)}`;
      default: return '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5 text-[#c96442]" />
            تصدير التصميم
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2 pt-2">
          {EXPORT_FORMATS.map((format) => (
            <button
              key={format.id}
              onClick={() => { setSelectedFormat(format); setExportSuccess(false); }}
              className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-right ${
                selectedFormat?.id === format.id
                  ? 'border-[#c96442]/50 bg-[#c96442]/5'
                  : 'border-border/30 hover:border-border/60 hover:bg-muted/20'
              }`}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                selectedFormat?.id === format.id
                  ? 'bg-[#c96442]/10 text-[#c96442]'
                  : 'bg-muted/30 text-muted-foreground'
              }`}>
                {format.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{format.name}</span>
                  <span className="text-[10px] text-muted-foreground">{estimateSize(format)}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{format.description}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-2">
          <Button
            onClick={handleExport}
            disabled={!selectedFormat || isExporting || exportSuccess}
            className="flex-1 bg-[#c96442] hover:bg-[#b5573a] text-white gap-2"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                جاري التصدير...
              </>
            ) : exportSuccess ? (
              <>
                <Check className="w-4 h-4" />
                تم التصدير
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                تصدير
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isExporting}
          >
            إلغاء
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
