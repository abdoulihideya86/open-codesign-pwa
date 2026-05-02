'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface PromptInputProps {
  onSubmit: (prompt: string) => void;
  onCancel?: () => void;
  isGenerating: boolean;
  placeholder?: string;
}

export function PromptInput({
  onSubmit,
  onCancel,
  isGenerating,
  placeholder = 'صِف التصميم الذي تريده...',
}: PromptInputProps) {
  const [prompt, setPrompt] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        150
      )}px`;
    }
  }, [prompt]);

  const handleSubmit = () => {
    if (!prompt.trim() || isGenerating) return;
    onSubmit(prompt.trim());
    setPrompt('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-border/50 bg-background/80 backdrop-blur-xl p-3">
      <div className="flex items-end gap-2 max-w-3xl mx-auto">
        <div className="flex-1 relative">
          <Textarea
            ref={textareaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isGenerating}
            rows={1}
            className="resize-none min-h-[44px] max-h-[150px] bg-muted/30 border-border/50 pr-4 pl-10 focus:border-[#c96442]/50"
            dir="rtl"
          />
          <Sparkles className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
        </div>
        {isGenerating && onCancel ? (
          <Button
            onClick={onCancel}
            className="bg-destructive hover:bg-destructive/90 text-white h-[44px] w-[44px] p-0 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={!prompt.trim() || isGenerating}
            className="bg-[#c96442] hover:bg-[#b5573a] text-white h-[44px] w-[44px] p-0 flex-shrink-0"
          >
            <Send className="w-4 h-4 rotate-180" />
          </Button>
        )}
      </div>
    </div>
  );
}
