'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/design-store';
import { fetchProviderModels } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Check, ChevronsUpDown, RefreshCw, Loader2, Bot } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModelInfo {
  id: string;
  name: string;
  provider: string;
}

interface ModelPickerProps {
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

export function ModelPicker({ value, onValueChange, className }: ModelPickerProps) {
  const { config, setConfig } = useAppStore();
  const [open, setOpen] = useState(false);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProviderId, setActiveProviderId] = useState<string | null>(null);

  const currentValue = value || config?.model || 'default';

  // Fetch providers and their models
  const loadModels = useCallback(async () => {
    setLoading(true);
    try {
      // First get active providers
      const providersRes = await fetch('/api/providers');
      if (!providersRes.ok) throw new Error('Failed to fetch providers');
      const providersData = await providersRes.json();

      const allProviders = [
        ...providersData.builtIn,
        ...providersData.custom,
      ].filter((p: { isActive: boolean }) => p.isActive);

      if (allProviders.length === 0) {
        setModels(getDefaultModels());
        setLoading(false);
        return;
      }

      // Fetch models from the first active provider
      const primaryProvider = allProviders[0];
      setActiveProviderId(primaryProvider.id);

      try {
        const data = await fetchProviderModels(primaryProvider.id);
        setModels(data.models || []);
      } catch {
        setModels(getDefaultModels());
      }
    } catch {
      setModels(getDefaultModels());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadModels();
  }, [loadModels]);

  const handleRefresh = () => {
    loadModels();
  };

  const handleSelect = (modelId: string) => {
    if (onValueChange) {
      onValueChange(modelId);
    } else {
      // Update config
      fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: modelId }),
      })
        .then((res) => res.json())
        .then((cfg) => setConfig(cfg))
        .catch(console.error);
    }
    setOpen(false);
  };

  const filteredModels = models.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedModel = models.find((m) => m.id === currentValue);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            'justify-between gap-2 bg-muted/30 border-border/50 hover:bg-muted/50 h-9 text-sm font-normal',
            className
          )}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Bot className="w-3.5 h-3.5 text-[#c96442] flex-shrink-0" />
            <span className="truncate">
              {currentValue === 'default'
                ? 'النموذج الافتراضي'
                : selectedModel?.name || currentValue}
            </span>
          </div>
          <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" dir="rtl" align="start">
        <div className="flex items-center border-b px-3 py-2">
          <Input
            placeholder="ابحث عن نموذج..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 h-8 text-sm placeholder:text-muted-foreground"
          />
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 flex-shrink-0"
            onClick={handleRefresh}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
          </Button>
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          {/* Default option */}
          <button
            className={cn(
              'w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-muted/50 transition-colors text-right',
              currentValue === 'default' && 'bg-[#c96442]/10 text-[#c96442]'
            )}
            onClick={() => handleSelect('default')}
          >
            <Check className={cn('w-4 h-4', currentValue === 'default' ? 'opacity-100' : 'opacity-0')} />
            <span>النموذج الافتراضي</span>
          </button>

          {loading && models.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin mx-auto mb-2" />
              جاري تحميل النماذج...
            </div>
          ) : filteredModels.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              لا توجد نماذج
            </div>
          ) : (
            filteredModels.map((model) => (
              <button
                key={model.id}
                className={cn(
                  'w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-muted/50 transition-colors text-right',
                  currentValue === model.id && 'bg-[#c96442]/10 text-[#c96442]'
                )}
                onClick={() => handleSelect(model.id)}
              >
                <Check className={cn('w-4 h-4 flex-shrink-0', currentValue === model.id ? 'opacity-100' : 'opacity-0')} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{model.name}</div>
                  <div className="text-[10px] text-muted-foreground truncate" dir="ltr">{model.id}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function getDefaultModels(): ModelInfo[] {
  return [
    { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai' },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'openai' },
    { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', provider: 'anthropic' },
    { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', provider: 'anthropic' },
    { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'google' },
  ];
}
