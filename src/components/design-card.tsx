'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Star, Trash2, MoreVertical, Clock, Copy, Download } from 'lucide-react';
import type { Design } from '@/lib/design-store';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface DesignCardProps {
  design: Design;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleStar: (id: string, starred: boolean) => void;
  onRename: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onExport: (id: string) => void;
}

export function DesignCard({
  design,
  onOpen,
  onDelete,
  onToggleStar,
  onRename,
  onDuplicate,
  onExport,
}: DesignCardProps) {
  const timeAgo = getTimeAgo(new Date(design.updatedAt));

  return (
    <Card
      className="group relative overflow-hidden cursor-pointer border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/30 hover:bg-card/80 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5"
      onClick={() => onOpen(design.id)}
    >
      {/* Thumbnail / Preview */}
      <div className="aspect-video w-full bg-muted/30 relative overflow-hidden">
        {design.htmlContent ? (
          <iframe
            srcDoc={design.htmlContent}
            className="w-[200%] h-[200%] origin-top-left scale-[0.5] pointer-events-none"
            sandbox="allow-scripts allow-same-origin"
            title={design.name}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="opacity-40"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M3 9h18" />
              <path d="M9 21V9" />
            </svg>
          </div>
        )}

        {/* Star button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleStar(design.id, !design.isStarred);
          }}
          className="absolute top-2 right-2 p-1.5 rounded-full bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/60"
        >
          <Star
            className={`w-3.5 h-3.5 ${
              design.isStarred
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-white'
            }`}
          />
        </button>

        {/* Quick actions overlay */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 rounded-md bg-white/20 hover:bg-white/30 text-white"
            onClick={(e) => { e.stopPropagation(); onDuplicate(design.id); }}
          >
            <Copy className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 rounded-md bg-white/20 hover:bg-white/30 text-white"
            onClick={(e) => { e.stopPropagation(); onExport(design.id); }}
          >
            <Download className="w-3 h-3" />
          </Button>
        </div>

        {/* Dropdown menu */}
        <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 text-white"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44" dir="rtl">
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  const newName = prompt('الاسم الجديد:', design.name);
                  if (newName) onRename(design.id, newName);
                }}
              >
                إعادة تسمية
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate(design.id);
                }}
              >
                <Copy className="w-4 h-4 ml-2" />
                نسخ
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onExport(design.id);
                }}
              >
                <Download className="w-4 h-4 ml-2" />
                تصدير HTML
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(design.id);
                }}
              >
                <Trash2 className="w-4 h-4 ml-2" />
                حذف
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-medium text-sm truncate">{design.name}</h3>
          {design.isStarred && (
            <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400 flex-shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-2 mt-1.5">
          <Clock className="w-3 h-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">{timeAgo}</span>
          {design.htmlContent && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
              HTML
            </Badge>
          )}
        </div>
      </div>
    </Card>
  );
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'الآن';
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  if (diffDays < 7) return `منذ ${diffDays} يوم`;
  return date.toLocaleDateString('ar');
}
