'use client';

import { Monitor, Tablet, Smartphone } from 'lucide-react';
import { useAppStore, type ViewportSize } from '@/lib/design-store';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

const viewports: { id: ViewportSize; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'desktop', label: 'سطح المكتب', icon: Monitor },
  { id: 'tablet', label: 'جهاز لوحي', icon: Tablet },
  { id: 'mobile', label: 'جوال', icon: Smartphone },
];

export function ViewportSwitcher() {
  const { viewportSize, setViewportSize } = useAppStore();

  return (
    <ToggleGroup
      type="single"
      value={viewportSize}
      onValueChange={(value) => {
        if (value) setViewportSize(value as ViewportSize);
      }}
      className="bg-muted/30 rounded-lg p-0.5"
    >
      {viewports.map(({ id, label, icon: Icon }) => (
        <ToggleGroupItem
          key={id}
          value={id}
          aria-label={label}
          className="px-2.5 py-1.5 text-muted-foreground data-[state=on]:bg-[#c96442] data-[state=on]:text-white data-[state=on]:shadow-sm rounded-md transition-all"
        >
          <Icon className="w-4 h-4" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}