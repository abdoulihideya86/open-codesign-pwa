'use client';

import { useAppStore, type VirtualFile } from '@/lib/design-store';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { FileCode, FileText, Image, FolderOpen, ChevronRight, Eye, X } from 'lucide-react';
import { useState } from 'react';

export function FilesPanel() {
  const { virtualFiles } = useAppStore();
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  if (virtualFiles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground" dir="rtl">
        <FolderOpen className="w-10 h-10 mb-3 opacity-30" />
        <p className="text-sm font-medium">لا توجد ملفات</p>
        <p className="text-xs mt-1 text-muted-foreground/60">
          ستظهر الملفات هنا عند توليد التصميم
        </p>
      </div>
    );
  }

  const selectedFileData = virtualFiles.find((f) => f.path === selectedFile);

  return (
    <div className="h-full flex" dir="rtl">
      {/* File list */}
      <div className={`${selectedFile ? 'w-1/3 border-l border-border/30' : 'w-full'}`}>
        <ScrollArea className="h-full">
          <div className="p-2">
            {virtualFiles.map((file) => (
              <button
                key={file.path}
                onClick={() => setSelectedFile(file.path)}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs transition-colors ${
                  selectedFile === file.path
                    ? 'bg-[#c96442]/10 text-[#c96442]'
                    : 'hover:bg-muted/30 text-foreground'
                }`}
              >
                {getFileIcon(file.path)}
                <span className="flex-1 text-right truncate font-mono text-[11px]">
                  {file.path}
                </span>
                {file.modified && (
                  <Badge variant="secondary" className="text-[8px] px-1 py-0 h-3.5 bg-[#c96442]/10 text-[#c96442]">
                    معدّل
                  </Badge>
                )}
                {selectedFile === file.path && (
                  <ChevronRight className="w-3 h-3 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* File content viewer */}
      {selectedFile && selectedFileData && (
        <div className="w-2/3 flex flex-col min-w-0">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/30 bg-muted/10">
            <span className="text-[11px] font-mono text-muted-foreground truncate">
              {selectedFile}
            </span>
            <button
              onClick={() => setSelectedFile(null)}
              className="p-0.5 rounded hover:bg-muted/50"
            >
              <X className="w-3 h-3 text-muted-foreground" />
            </button>
          </div>
          <ScrollArea className="flex-1">
            <pre className="p-3 text-[11px] text-muted-foreground whitespace-pre-wrap break-all font-mono leading-relaxed" dir="ltr">
              {selectedFileData.content.length > 5000
                ? selectedFileData.content.slice(0, 5000) + '\n\n... (truncated)'
                : selectedFileData.content}
            </pre>
          </ScrollArea>
        </div>
      )}
    </div>
  );
}

function getFileIcon(path: string) {
  if (path.endsWith('.html')) return <FileCode className="w-3.5 h-3.5 text-orange-500" />;
  if (path.endsWith('.css')) return <FileCode className="w-3.5 h-3.5 text-blue-500" />;
  if (path.endsWith('.js')) return <FileCode className="w-3.5 h-3.5 text-yellow-500" />;
  if (path.endsWith('.svg') || path.endsWith('.png') || path.endsWith('.jpg')) return <Image className="w-3.5 h-3.5 text-green-500" />;
  if (path.endsWith('.json')) return <FileText className="w-3.5 h-3.5 text-purple-500" />;
  return <FileText className="w-3.5 h-3.5 text-muted-foreground" />;
}
