'use client';

import { LayoutGrid, Plus, Settings } from 'lucide-react';
import { useAppStore, type ViewMode } from '@/lib/design-store';

const navItems: { id: ViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'hub', label: 'التصاميم', icon: LayoutGrid },
  { id: 'workspace', label: 'إنشاء', icon: Plus },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export function MobileNav() {
  const { currentView, setCurrentView, setActiveDesignId } = useAppStore();

  const handleNav = (view: ViewMode) => {
    if (view === 'workspace') {
      setActiveDesignId(null);
    }
    setCurrentView(view);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden border-t border-border/50 bg-background/80 backdrop-blur-xl safe-area-bottom">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => handleNav(id)}
            className={`flex flex-col items-center justify-center gap-1 px-4 py-2 rounded-xl transition-all duration-200 min-w-[64px] ${
              currentView === id
                ? 'text-[#c96442]'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}