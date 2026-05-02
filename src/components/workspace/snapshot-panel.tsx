'use client';

import { useAppStore, type Snapshot } from '@/lib/design-store';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { History, RotateCcw, Trash2, Camera, Clock, Eye } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';

interface SnapshotPanelProps {
  onRestore: (snapshot: Snapshot) => void;
  onPreview: (snapshot: Snapshot) => void;
}

export function SnapshotPanel({ onRestore, onPreview }: SnapshotPanelProps) {
  const { snapshots, setSnapshots, activeDesignId, previewHtml } = useAppStore();
  const [loading, setLoading] = useState(false);

  // Load snapshots when design changes
  useEffect(() => {
    if (activeDesignId) {
      loadSnapshots();
    } else {
      setSnapshots([]);
    }
  }, [activeDesignId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadSnapshots = async () => {
    if (!activeDesignId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/designs/${activeDesignId}/snapshots`);
      if (res.ok) {
        const data = await res.json();
        setSnapshots(data);
      }
    } catch (error) {
      console.error('Failed to load snapshots:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSnapshot = useCallback(async () => {
    if (!activeDesignId || !previewHtml) return;
    try {
      const res = await fetch(`/api/designs/${activeDesignId}/snapshots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          htmlContent: previewHtml,
          label: `لقطة - ${new Date().toLocaleTimeString('ar')}`,
        }),
      });
      if (res.ok) {
        const snapshot = await res.json();
        setSnapshots([snapshot, ...snapshots]);
      }
    } catch (error) {
      console.error('Failed to create snapshot:', error);
    }
  }, [activeDesignId, previewHtml, snapshots, setSnapshots]);

  const handleDeleteSnapshot = async (id: string) => {
    try {
      const res = await fetch(`/api/snapshots/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSnapshots(snapshots.filter((s) => s.id !== id));
      }
    } catch (error) {
      console.error('Failed to delete snapshot:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12" dir="rtl">
        <History className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-3 space-y-3" dir="rtl">
        {/* Create snapshot button */}
        <Button
          onClick={handleCreateSnapshot}
          disabled={!previewHtml}
          variant="outline"
          size="sm"
          className="w-full gap-2 text-xs"
        >
          <Camera className="w-3.5 h-3.5" />
          حفظ لقطة حالية
        </Button>

        {snapshots.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <History className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm font-medium">لا توجد لقطات</p>
            <p className="text-xs mt-1 text-muted-foreground/60">
              يتم حفظ لقطات تلقائياً مع كل توليد
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {snapshots.map((snapshot, index) => (
              <div
                key={snapshot.id}
                className="rounded-lg border border-border/50 p-3 hover:border-border transition-colors"
              >
                {/* Thumbnail */}
                <div className="aspect-video w-full bg-muted/20 rounded-md overflow-hidden mb-2 relative">
                  {snapshot.htmlContent ? (
                    <iframe
                      srcDoc={snapshot.htmlContent}
                      className="w-[200%] h-[200%] origin-top-left scale-[0.5] pointer-events-none"
                      sandbox="allow-scripts allow-same-origin"
                      title={snapshot.label || 'Snapshot'}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <Camera className="w-6 h-6 opacity-30" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium truncate max-w-[160px]">
                    {snapshot.label || `لقطة #${snapshots.length - index}`}
                  </span>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span className="text-[10px]">
                      {getTimeAgo(new Date(snapshot.createdAt))}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[10px] gap-1 flex-1"
                    onClick={() => onPreview(snapshot)}
                  >
                    <Eye className="w-3 h-3" />
                    معاينة
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[10px] gap-1 flex-1 text-[#c96442] hover:text-[#c96442] hover:bg-[#c96442]/10"
                    onClick={() => onRestore(snapshot)}
                  >
                    <RotateCcw className="w-3 h-3" />
                    استعادة
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[10px] text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleDeleteSnapshot(snapshot.id)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ScrollArea>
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
