'use client';

import { useAppStore } from '@/lib/design-store';

const STEPS = [
  { id: 'analyze', label: 'تحليل' },
  { id: 'plan', label: 'تخطيط' },
  { id: 'code', label: 'كتابة الكود' },
  { id: 'modify', label: 'تعديل' },
  { id: 'review', label: 'مراجعة' },
  { id: 'complete', label: 'اكتمال' },
];

export function GenerationProgress() {
  const { isGenerating, generationSteps, generationStartTime, totalTokensUsed } = useAppStore();

  if (!isGenerating && generationSteps.length === 0) return null;

  // Determine which step we're on based on generation steps
  const currentStepIndex = determineCurrentStep(generationSteps);

  // Calculate elapsed time
  const elapsed = generationStartTime
    ? Math.floor((Date.now() - generationStartTime) / 1000)
    : 0;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`;
  };

  return (
    <div className="border-b border-border/30 bg-muted/10 px-4 py-3" dir="rtl">
      {/* Progress bar */}
      <div className="w-full h-1.5 bg-muted/30 rounded-full overflow-hidden mb-3">
        <div
          className="h-full bg-[#c96442] rounded-full transition-all duration-700 ease-out"
          style={{ width: `${((currentStepIndex + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      {/* Step indicators */}
      <div className="flex items-center justify-between gap-1">
        {STEPS.map((step, index) => {
          const isActive = index === currentStepIndex && isGenerating;
          const isCompleted = index < currentStepIndex;
          const isPending = index > currentStepIndex;

          return (
            <div key={step.id} className="flex flex-col items-center gap-1 flex-1">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold transition-all duration-300 ${
                  isCompleted
                    ? 'bg-green-500 text-white'
                    : isActive
                    ? 'bg-[#c96442] text-white animate-pulse'
                    : 'bg-muted/30 text-muted-foreground'
                }`}
              >
                {isCompleted ? '✓' : index + 1}
              </div>
              <span
                className={`text-[9px] transition-colors ${
                  isCompleted
                    ? 'text-green-600 font-medium'
                    : isActive
                    ? 'text-[#c96442] font-medium'
                    : 'text-muted-foreground/50'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Time and tokens */}
      {isGenerating && (
        <div className="flex items-center justify-between mt-2 text-[10px] text-muted-foreground">
          <span>⏱ {formatTime(elapsed)}</span>
          {totalTokensUsed > 0 && (
            <span>🎯 {totalTokensUsed.toLocaleString()} رمز</span>
          )}
        </div>
      )}
    </div>
  );
}

function determineCurrentStep(steps: Array<{ type: string; toolName?: string; content: string }>): number {
  if (steps.length === 0) return 0;

  const lastStep = steps[steps.length - 1];

  // If we have a done event, we're at complete
  if (lastStep.type === 'done') return 5;

  // Count unique step types we've seen
  const hasThinking = steps.some((s) => s.type === 'thinking');
  const hasToolCall = steps.some((s) => s.type === 'tool_call');
  const hasTextEditor = steps.some((s) => s.toolName === 'text_editor');
  const hasTweakSchema = steps.some((s) => s.toolName === 'declare_tweak_schema');
  const hasHtmlUpdate = steps.some((s) => s.type === 'html_update');

  // Logic to determine step
  if (hasHtmlUpdate && hasTweakSchema) return 4; // review
  if (hasTextEditor && hasHtmlUpdate) return 3; // modify
  if (hasTextEditor) return 2; // coding
  if (hasToolCall) return 2; // coding (started tools)
  if (hasThinking) return 1; // planning

  return 0; // analyzing
}
