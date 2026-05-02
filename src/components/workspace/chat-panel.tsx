'use client';

import { useEffect, useRef } from 'react';
import { useAppStore, type GenerationStep } from '@/lib/design-store';
import { Bot, User, Loader2, Wrench, FileCode, Palette, ListChecks, CheckCircle2, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';

function ToolCallCard({ step }: { step: GenerationStep }) {
  const [expanded, setExpanded] = useState(false);

  const getToolIcon = (toolName: string) => {
    switch (toolName) {
      case 'text_editor':
        return <FileCode className="w-3.5 h-3.5" />;
      case 'declare_tweak_schema':
        return <Palette className="w-3.5 h-3.5" />;
      case 'set_todos':
        return <ListChecks className="w-3.5 h-3.5" />;
      default:
        return <Wrench className="w-3.5 h-3.5" />;
    }
  };

  const getToolLabel = (toolName: string, args?: Record<string, unknown>) => {
    switch (toolName) {
      case 'text_editor': {
        const command = args?.command as string;
        const path = args?.path as string;
        if (command === 'create') return `✏️ إنشاء ${path}`;
        if (command === 'update') return `📝 تعديل ${path}`;
        if (command === 'read') return `📖 قراءة ${path}`;
        if (command === 'delete') return `🗑️ حذف ${path}`;
        if (command === 'list') return '📁 عرض الملفات';
        return `🔧 محرر النصوص: ${command}`;
      }
      case 'declare_tweak_schema':
        return '🎨 إعداد معلمات التعديل';
      case 'generate_image':
        return `🖼️ إنشاء صورة: ${args?.prompt || ''}`;
      case 'read_design_system':
        return '🎨 قراءة نظام التصميم';
      case 'set_todos':
        return '📋 تحديث المهام';
      case 'done':
        return '✅ اكتمل التوليد';
      default:
        return `🔧 ${toolName}`;
    }
  };

  return (
    <div className="rounded-lg border border-border/50 bg-muted/20 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted/30 transition-colors"
      >
        {getToolIcon(step.toolName || '')}
        <span className="flex-1 text-right font-medium">
          {getToolLabel(step.toolName || '', step.toolArgs)}
        </span>
        {step.success !== undefined ? (
          step.success ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
          ) : (
            <XCircle className="w-3.5 h-3.5 text-destructive" />
          )
        ) : (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
        )}
        {expanded ? (
          <ChevronUp className="w-3 h-3 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-3 h-3 text-muted-foreground" />
        )}
      </button>
      {expanded && step.result && (
        <div className="px-3 py-2 border-t border-border/30 bg-muted/10">
          <pre className="text-[11px] text-muted-foreground whitespace-pre-wrap break-all max-h-32 overflow-y-auto" dir="ltr">
            {step.result.length > 500 ? step.result.slice(0, 500) + '...' : step.result}
          </pre>
        </div>
      )}
    </div>
  );
}

function ThinkingIndicator({ content }: { content: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/20">
      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#c96442]" />
      <span className="text-xs text-muted-foreground" dir="rtl">{content}</span>
    </div>
  );
}

function TodosIndicator({ items }: { items: string[] }) {
  return (
    <div className="rounded-lg border border-border/50 bg-muted/20 p-3">
      <div className="flex items-center gap-2 mb-2">
        <ListChecks className="w-3.5 h-3.5 text-[#c96442]" />
        <span className="text-xs font-medium">المهام الحالية</span>
      </div>
      <div className="space-y-1">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${i === 0 ? 'bg-[#c96442]' : 'bg-muted-foreground/30'}`} />
            <span className="text-xs text-muted-foreground">{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChatPanel() {
  const { chatMessages, isGenerating, generationSteps, currentTodos, generationStatus } = useAppStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages, generationSteps, isGenerating]);

  // Filter generation steps to only show meaningful ones
  const visibleSteps = generationSteps.filter(
    (s) =>
      s.type === 'tool_call' ||
      (s.type === 'thinking' && s.content) ||
      s.type === 'done' ||
      s.type === 'error'
  );

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-3">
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
                    : message.role === 'tool'
                    ? 'bg-muted text-muted-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {message.role === 'user' ? (
                  <User className="w-3.5 h-3.5" />
                ) : message.role === 'tool' ? (
                  <Wrench className="w-3.5 h-3.5" />
                ) : (
                  <Bot className="w-3.5 h-3.5" />
                )}
              </div>
              <div
                className={`flex-1 rounded-xl px-3 py-2.5 text-sm max-w-[85%] ${
                  message.role === 'user'
                    ? 'bg-[#c96442]/10 text-foreground ml-2'
                    : message.role === 'tool'
                    ? 'bg-muted/20 text-muted-foreground ml-2 border border-border/30'
                    : 'bg-muted/30 text-foreground mr-2'
                }`}
              >
                {message.role === 'assistant' ? (
                  <div className="text-muted-foreground">
                    {message.content.includes('<!DOCTYPE') || message.content.includes('<html') ? (
                      '✨ تم إنشاء التصميم بنجاح'
                    ) : (
                      <div className="prose prose-sm dark:prose-invert max-w-none" dir="rtl">
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                ) : message.role === 'tool' ? (
                  <div className="flex items-center gap-1.5">
                    <Wrench className="w-3 h-3" />
                    <span className="text-xs">{message.toolName || message.content}</span>
                  </div>
                ) : (
                  <span dir="rtl">{message.content}</span>
                )}
              </div>
            </div>
          ))}

          {/* Generation Progress */}
          {isGenerating && (
            <div className="space-y-2 mt-2">
              {/* Current status */}
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#c96442]/20 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-3.5 h-3.5 text-[#c96442]" />
                </div>
                <div className="flex-1 rounded-xl px-3 py-2.5 bg-[#c96442]/5 border border-[#c96442]/20">
                  <div className="flex items-center gap-2 text-sm text-[#c96442]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span dir="rtl">{generationStatus || 'جاري التوليد...'}</span>
                  </div>
                </div>
              </div>

              {/* Thinking indicator */}
              {generationSteps.length > 0 && generationSteps[generationSteps.length - 1].type === 'thinking' && (
                <ThinkingIndicator content={generationSteps[generationSteps.length - 1].content} />
              )}

              {/* Todos */}
              {currentTodos.length > 0 && (
                <TodosIndicator items={currentTodos} />
              )}

              {/* Tool call cards */}
              {visibleSteps
                .filter((s) => s.type === 'tool_call')
                .map((step) => (
                  <ToolCallCard key={step.id} step={step} />
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
