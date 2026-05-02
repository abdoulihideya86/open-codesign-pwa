'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, X, Code, AlignLeft } from 'lucide-react';
import type { Comment } from '@/lib/design-store';

interface CommentBubbleProps {
  position: { x: number; y: number };
  elementInfo: {
    elementPath: string;
    elementText: string;
    rect: { x: number; y: number; width: number; height: number };
  };
  onSubmit: (comment: Omit<Comment, 'id' | 'createdAt' | 'status'>) => void;
  onCancel: () => void;
}

export function CommentBubble({
  position,
  elementInfo,
  onSubmit,
  onCancel,
}: CommentBubbleProps) {
  const [text, setText] = useState('');

  const handleSubmit = () => {
    if (!text.trim()) return;
    onSubmit({
      designId: '',
      text: text.trim(),
      elementPath: elementInfo.elementPath,
      elementText: elementInfo.elementText,
      rect: elementInfo.rect,
    });
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <div
      className="absolute z-30 animate-in fade-in-0 zoom-in-95 duration-200"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translate(12px, -50%)',
      }}
    >
      {/* Connector line */}
      <div className="absolute right-full top-1/2 -translate-y-1/2 w-3 h-0.5 bg-[#c96442]" />

      <div className="bg-popover text-popover-foreground rounded-xl shadow-2xl border border-border/50 w-[280px] overflow-hidden" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-border/30 bg-muted/20">
          <div className="flex items-center gap-1.5">
            <Code className="w-3.5 h-3.5 text-[#c96442]" />
            <span className="text-[11px] font-medium">تعليق على العنصر</span>
          </div>
          <button
            onClick={onCancel}
            className="p-1 rounded-md hover:bg-muted/50 transition-colors"
          >
            <X className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        </div>

        {/* Element info */}
        <div className="px-3 py-2 border-b border-border/20 bg-muted/10">
          <div className="flex items-start gap-1.5">
            <AlignLeft className="w-3 h-3 mt-0.5 text-muted-foreground flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground font-mono truncate" dir="ltr">
                {elementInfo.elementPath}
              </p>
              {elementInfo.elementText && (
                <p className="text-[11px] text-foreground/80 mt-0.5 line-clamp-1">
                  "{elementInfo.elementText.slice(0, 40)}"
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Comment input */}
        <div className="p-3">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="اكتب تعليقك هنا..."
            className="resize-none min-h-[60px] max-h-[120px] text-xs bg-muted/20 border-border/30 focus:border-[#c96442]/50"
            rows={2}
            dir="rtl"
            autoFocus
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px] text-muted-foreground">
              Enter للإرسال · Esc للإلغاء
            </span>
            <Button
              onClick={handleSubmit}
              disabled={!text.trim()}
              size="sm"
              className="h-7 px-3 bg-[#c96442] hover:bg-[#b5573a] text-white text-[11px] gap-1"
            >
              <Send className="w-3 h-3 rotate-180" />
              تطبيق
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
