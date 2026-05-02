'use client';

import { useAppStore, type Comment } from '@/lib/design-store';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, Check, X, RefreshCw, Trash2, Clock } from 'lucide-react';

interface CommentsPanelProps {
  onHighlightComment: (comment: Comment) => void;
  onApplyComment: (comment: Comment) => void;
}

export function CommentsPanel({ onHighlightComment, onApplyComment }: CommentsPanelProps) {
  const { comments, updateComment } = useAppStore();

  const pendingComments = comments.filter((c) => c.status === 'pending');
  const appliedComments = comments.filter((c) => c.status === 'applied');
  const dismissedComments = comments.filter((c) => c.status === 'dismissed');

  if (comments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground" dir="rtl">
        <MessageCircle className="w-10 h-10 mb-3 opacity-30" />
        <p className="text-sm font-medium">لا توجد تعليقات</p>
        <p className="text-xs mt-1 text-muted-foreground/60">
          فعّل وضع التعليقات وانقر على العناصر
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-3 space-y-3" dir="rtl">
        {/* Pending */}
        {pendingComments.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary" className="text-[10px] bg-[#c96442]/10 text-[#c96442]">
                {pendingComments.length} معلّق
              </Badge>
            </div>
            <div className="space-y-2">
              {pendingComments.map((comment) => (
                <CommentCard
                  key={comment.id}
                  comment={comment}
                  onHighlight={() => onHighlightComment(comment)}
                  onApply={() => onApplyComment(comment)}
                  onDismiss={() => updateComment(comment.id, { status: 'dismissed' })}
                />
              ))}
            </div>
          </div>
        )}

        {/* Applied */}
        {appliedComments.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary" className="text-[10px] bg-green-500/10 text-green-600">
                {appliedComments.length} مطبّق
              </Badge>
            </div>
            <div className="space-y-2">
              {appliedComments.map((comment) => (
                <CommentCard
                  key={comment.id}
                  comment={comment}
                  onHighlight={() => onHighlightComment(comment)}
                  onApply={() => onApplyComment(comment)}
                  onDismiss={() => updateComment(comment.id, { status: 'dismissed' })}
                />
              ))}
            </div>
          </div>
        )}

        {/* Dismissed */}
        {dismissedComments.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary" className="text-[10px] bg-muted/50 text-muted-foreground">
                {dismissedComments.length} مرفوض
              </Badge>
            </div>
            <div className="space-y-2 opacity-50">
              {dismissedComments.map((comment) => (
                <CommentCard
                  key={comment.id}
                  comment={comment}
                  onHighlight={() => onHighlightComment(comment)}
                  onApply={() => onApplyComment(comment)}
                  onDismiss={() => updateComment(comment.id, { status: 'dismissed' })}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </ScrollArea>
  );
}

function CommentCard({
  comment,
  onHighlight,
  onApply,
  onDismiss,
}: {
  comment: Comment;
  onHighlight: () => void;
  onApply: () => void;
  onDismiss: () => void;
}) {
  const statusColors = {
    pending: 'border-[#c96442]/30 bg-[#c96442]/5',
    applied: 'border-green-500/30 bg-green-500/5',
    dismissed: 'border-muted/30 bg-muted/5',
  };

  const statusIcons = {
    pending: <Clock className="w-3 h-3 text-[#c96442]" />,
    applied: <Check className="w-3 h-3 text-green-500" />,
    dismissed: <X className="w-3 h-3 text-muted-foreground" />,
  };

  return (
    <div
      className={`rounded-lg border p-2.5 cursor-pointer transition-all hover:shadow-sm ${statusColors[comment.status]}`}
      onClick={onHighlight}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-1.5 min-w-0 flex-1">
          {statusIcons[comment.status]}
          <p className="text-xs font-medium line-clamp-2">{comment.text}</p>
        </div>
      </div>

      {comment.elementText && (
        <p className="text-[10px] text-muted-foreground mt-1.5 line-clamp-1 mr-5">
          {comment.elementText.slice(0, 40)}
        </p>
      )}

      {comment.status === 'pending' && (
        <div className="flex gap-1.5 mt-2 mr-5">
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-[10px] text-green-600 hover:text-green-700 hover:bg-green-500/10 gap-1"
            onClick={(e) => { e.stopPropagation(); onApply(); }}
          >
            <RefreshCw className="w-3 h-3" />
            تطبيق
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-[10px] text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1"
            onClick={(e) => { e.stopPropagation(); onDismiss(); }}
          >
            <Trash2 className="w-3 h-3" />
            رفض
          </Button>
        </div>
      )}
    </div>
  );
}
