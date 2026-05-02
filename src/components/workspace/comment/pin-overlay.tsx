'use client';

import { useAppStore, type Comment } from '@/lib/design-store';
import { MessageCircle, Check, X } from 'lucide-react';

interface PinOverlayProps {
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
}

export function PinOverlay({ iframeRef }: PinOverlayProps) {
  const { comments, interactionMode, updateComment } = useAppStore();

  if (interactionMode !== 'comment') return null;

  const pendingComments = comments.filter((c) => c.status === 'pending');
  const appliedComments = comments.filter((c) => c.status === 'applied');

  return (
    <div className="absolute inset-0 pointer-events-none z-20">
      {/* Pending comment pins */}
      {pendingComments.map((comment, index) => (
        <CommentPin
          key={comment.id}
          comment={comment}
          index={index + 1}
          variant="pending"
          onDismiss={() => updateComment(comment.id, { status: 'dismissed' })}
          onApply={() => updateComment(comment.id, { status: 'applied' })}
        />
      ))}

      {/* Applied comment pins (dimmed) */}
      {appliedComments.map((comment, index) => (
        <CommentPin
          key={comment.id}
          comment={comment}
          index={index + 1}
          variant="applied"
          onDismiss={() => updateComment(comment.id, { status: 'dismissed' })}
          onApply={() => updateComment(comment.id, { status: 'applied' })}
        />
      ))}
    </div>
  );
}

function CommentPin({
  comment,
  index,
  variant,
  onDismiss,
  onApply,
}: {
  comment: Comment;
  index: number;
  variant: 'pending' | 'applied';
  onDismiss: () => void;
  onApply: () => void;
}) {
  const left = `${comment.rect.x}px`;
  const top = `${comment.rect.y}px`;

  return (
    <div
      className="absolute pointer-events-auto group"
      style={{ left, top, transform: 'translate(-50%, -100%)' }}
    >
      {/* Pin marker */}
      <div
        className={`flex items-center justify-center w-6 h-6 rounded-full text-white text-[10px] font-bold shadow-lg cursor-pointer transition-all ${
          variant === 'pending'
            ? 'bg-[#c96442] group-hover:scale-110'
            : 'bg-green-500/70 group-hover:scale-110'
        }`}
      >
        <MessageCircle className="w-3 h-3" />
      </div>
      {/* Pin tail */}
      <div
        className={`w-0 h-0 mx-auto ${
          variant === 'pending'
            ? 'border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-[#c96442]'
            : 'border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-green-500/70'
        }`}
      />

      {/* Tooltip on hover */}
      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-50 min-w-[200px]">
        <div className="bg-popover text-popover-foreground rounded-lg shadow-xl border border-border/50 p-2.5 text-xs" dir="rtl">
          <p className="font-medium mb-1 line-clamp-2">{comment.text}</p>
          {comment.elementText && (
            <p className="text-muted-foreground text-[10px] mb-1.5 line-clamp-1">
              العنصر: {comment.elementText.slice(0, 30)}
            </p>
          )}
          {variant === 'pending' && (
            <div className="flex gap-1.5 mt-1.5">
              <button
                onClick={(e) => { e.stopPropagation(); onApply(); }}
                className="flex items-center gap-1 px-2 py-1 rounded bg-green-500/20 text-green-600 hover:bg-green-500/30 text-[10px]"
              >
                <Check className="w-3 h-3" />
                تم التطبيق
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onDismiss(); }}
                className="flex items-center gap-1 px-2 py-1 rounded bg-muted/50 text-muted-foreground hover:bg-muted/70 text-[10px]"
              >
                <X className="w-3 h-3" />
                رفض
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
