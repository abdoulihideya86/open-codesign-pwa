'use client';

import { useEffect, useRef } from 'react';
import { useAppStore } from '@/lib/design-store';
import { Bot, User, Loader2 } from 'lucide-react';

export function ChatPanel() {
  const { chatMessages, isGenerating, generationStatus } = useAppStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages, isGenerating]);

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-4">
          {chatMessages.length === 0 && !isGenerating && (
            <div className="text-center py-8">
              <Bot className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                صِف التصميم الذي تريده وسأقوم بإنشائه لك
              </p>
              <div className="mt-4 space-y-2">
                {[
                  'صفحة هبوط لتطبيق SaaS',
                  'لوحة تحكم بإحصائيات',
                  'واجهة تطبيق توصيل طعام',
                ].map((suggestion) => (
                  <p
                    key={suggestion}
                    className="text-xs text-muted-foreground/60"
                  >
                    💡 {suggestion}
                  </p>
                ))}
              </div>
            </div>
          )}

          {chatMessages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-2.5 ${
                message.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                  message.role === 'user'
                    ? 'bg-[#c96442]/20 text-[#c96442]'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {message.role === 'user' ? (
                  <User className="w-3.5 h-3.5" />
                ) : (
                  <Bot className="w-3.5 h-3.5" />
                )}
              </div>
              <div
                className={`flex-1 rounded-xl px-3 py-2.5 text-sm max-w-[85%] ${
                  message.role === 'user'
                    ? 'bg-[#c96442]/10 text-foreground ml-2'
                    : 'bg-muted/30 text-foreground mr-2'
                }`}
              >
                {message.role === 'assistant' ? (
                  <span className="text-muted-foreground">
                    {message.content
                      ? '✨ تم إنشاء التصميم بنجاح'
                      : 'جاري المعالجة...'}
                  </span>
                ) : (
                  <span dir="rtl">{message.content}</span>
                )}
              </div>
            </div>
          ))}

          {isGenerating && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                <Bot className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              <div className="flex-1 rounded-xl px-3 py-2.5 bg-muted/30 mr-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span dir="rtl">{generationStatus || 'جاري التوليد...'}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}