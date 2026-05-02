'use client';

import { useAppStore, type TweakSchema, type TweakParameter } from '@/lib/design-store';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Palette, RotateCcw, ChevronDown, SlidersHorizontal, Type, ChevronUp } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';

interface TweakPanelProps {
  onTweakChange?: (key: string, value: string | number) => void;
}

export function TweakPanel({ onTweakChange }: TweakPanelProps) {
  const { tweakSchema, tweakParameters, setTweakParameters, updateTweakParameter } = useAppStore();
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    colors: true,
    spacing: true,
    fonts: true,
  });

  // Convert schema to parameters when schema changes
  useEffect(() => {
    if (!tweakSchema) return;

    const params: TweakParameter[] = [];

    if (tweakSchema.colors) {
      for (const c of tweakSchema.colors) {
        params.push({
          key: c.name,
          label: c.label,
          type: 'color',
          value: c.default,
          defaultValue: c.default,
        });
      }
    }

    if (tweakSchema.spacing) {
      for (const s of tweakSchema.spacing) {
        const numericDefault = parseFloat(s.default);
        params.push({
          key: s.name,
          label: s.label,
          type: 'range',
          value: isNaN(numericDefault) ? s.min : numericDefault,
          defaultValue: isNaN(numericDefault) ? s.min : numericDefault,
          min: s.min,
          max: s.max,
          step: s.step,
        });
      }
    }

    if (tweakSchema.fonts) {
      for (const f of tweakSchema.fonts) {
        params.push({
          key: f.name,
          label: f.label,
          type: 'select',
          value: f.default,
          defaultValue: f.default,
          options: f.options,
        });
      }
    }

    setTweakParameters(params);
  }, [tweakSchema, setTweakParameters]);

  const colorParams = useMemo(() => tweakParameters.filter((p) => p.type === 'color'), [tweakParameters]);
  const spacingParams = useMemo(() => tweakParameters.filter((p) => p.type === 'range'), [tweakParameters]);
  const fontParams = useMemo(() => tweakParameters.filter((p) => p.type === 'select'), [tweakParameters]);

  const handleChange = (key: string, value: string | number) => {
    updateTweakParameter(key, value);
    onTweakChange?.(key, value);
  };

  const handleReset = (key: string, defaultValue: string | number) => {
    updateTweakParameter(key, defaultValue);
    onTweakChange?.(key, defaultValue);
  };

  const handleResetAll = () => {
    for (const p of tweakParameters) {
      updateTweakParameter(p.key, p.defaultValue);
      onTweakChange?.(p.key, p.defaultValue);
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  if (!tweakSchema || tweakParameters.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground" dir="rtl">
        <SlidersHorizontal className="w-10 h-10 mb-3 opacity-30" />
        <p className="text-sm font-medium">لا توجد معلمات قابلة للتعديل</p>
        <p className="text-xs mt-1 text-muted-foreground/60">
          ستظهر هنا عند توليد التصميم
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-3 space-y-2" dir="rtl">
        {/* Reset All button */}
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-[11px] text-muted-foreground gap-1"
            onClick={handleResetAll}
          >
            <RotateCcw className="w-3 h-3" />
            إعادة تعيين الكل
          </Button>
        </div>

        {/* Colors Section */}
        {colorParams.length > 0 && (
          <Collapsible
            open={expandedSections.colors}
            onOpenChange={() => toggleSection('colors')}
          >
            <CollapsibleTrigger className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md hover:bg-muted/30 transition-colors">
              <Palette className="w-3.5 h-3.5 text-[#c96442]" />
              <span className="text-xs font-medium flex-1 text-right">الألوان</span>
              {expandedSections.colors ? (
                <ChevronUp className="w-3 h-3 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              )}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-3 pr-2 py-2">
                {colorParams.map((param) => (
                  <ColorControl
                    key={param.key}
                    param={param}
                    onChange={(v) => handleChange(param.key, v)}
                    onReset={() => handleReset(param.key, param.defaultValue)}
                  />
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Spacing Section */}
        {spacingParams.length > 0 && (
          <Collapsible
            open={expandedSections.spacing}
            onOpenChange={() => toggleSection('spacing')}
          >
            <CollapsibleTrigger className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md hover:bg-muted/30 transition-colors">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#c96442]" />
              <span className="text-xs font-medium flex-1 text-right">المسافات</span>
              {expandedSections.spacing ? (
                <ChevronUp className="w-3 h-3 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              )}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-3 pr-2 py-2">
                {spacingParams.map((param) => (
                  <RangeControl
                    key={param.key}
                    param={param}
                    onChange={(v) => handleChange(param.key, v)}
                    onReset={() => handleReset(param.key, param.defaultValue)}
                  />
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Fonts Section */}
        {fontParams.length > 0 && (
          <Collapsible
            open={expandedSections.fonts}
            onOpenChange={() => toggleSection('fonts')}
          >
            <CollapsibleTrigger className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md hover:bg-muted/30 transition-colors">
              <Type className="w-3.5 h-3.5 text-[#c96442]" />
              <span className="text-xs font-medium flex-1 text-right">الخطوط</span>
              {expandedSections.fonts ? (
                <ChevronUp className="w-3 h-3 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              )}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-3 pr-2 py-2">
                {fontParams.map((param) => (
                  <SelectControl
                    key={param.key}
                    param={param}
                    onChange={(v) => handleChange(param.key, v)}
                    onReset={() => handleReset(param.key, param.defaultValue)}
                  />
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>
    </ScrollArea>
  );
}

function ColorControl({
  param,
  onChange,
  onReset,
}: {
  param: TweakParameter;
  onChange: (value: string) => void;
  onReset: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <input
          type="color"
          value={param.value as string}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded-md border border-border/50 cursor-pointer appearance-none bg-transparent"
          style={{ padding: '2px' }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <Label className="text-[11px] font-medium truncate">{param.label}</Label>
          {param.value !== param.defaultValue && (
            <button
              onClick={onReset}
              className="p-1 rounded hover:bg-muted/50 transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-muted-foreground" />
            </button>
          )}
        </div>
        <p className="text-[10px] text-muted-foreground font-mono" dir="ltr">
          {param.value as string}
        </p>
      </div>
    </div>
  );
}

function RangeControl({
  param,
  onChange,
  onReset,
}: {
  param: TweakParameter;
  onChange: (value: number) => void;
  onReset: () => void;
}) {
  const value = param.value as number;
  const defaultValue = param.defaultValue as number;

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <Label className="text-[11px] font-medium">{param.label}</Label>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-muted-foreground font-mono" dir="ltr">
            {value}px
          </span>
          {value !== defaultValue && (
            <button
              onClick={onReset}
              className="p-0.5 rounded hover:bg-muted/50 transition-colors"
            >
              <RotateCcw className="w-2.5 h-2.5 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>
      <Slider
        value={[value]}
        min={param.min ?? 0}
        max={param.max ?? 100}
        step={param.step ?? 1}
        onValueChange={([v]) => onChange(v)}
        className="w-full"
      />
      <div className="flex justify-between mt-0.5">
        <span className="text-[9px] text-muted-foreground/50">{param.min}</span>
        <span className="text-[9px] text-muted-foreground/50">{param.max}</span>
      </div>
    </div>
  );
}

function SelectControl({
  param,
  onChange,
  onReset,
}: {
  param: TweakParameter;
  onChange: (value: string) => void;
  onReset: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <Label className="text-[11px] font-medium">{param.label}</Label>
        {param.value !== param.defaultValue && (
          <button
            onClick={onReset}
            className="p-0.5 rounded hover:bg-muted/50 transition-colors"
          >
            <RotateCcw className="w-2.5 h-2.5 text-muted-foreground" />
          </button>
        )}
      </div>
      <Select
        value={param.value as string}
        onValueChange={(v) => onChange(v)}
      >
        <SelectTrigger className="h-8 text-[11px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(param.options || []).map((opt) => (
            <SelectItem key={opt} value={opt} className="text-[11px]">
              {opt}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
