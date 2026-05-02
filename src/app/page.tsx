'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/lib/design-store';
import { fetchConfig } from '@/lib/api';
import { HubView } from '@/components/hub/hub-view';
import { WorkspaceView } from '@/components/workspace/workspace-view';
import { SettingsView } from '@/components/settings/settings-view';
import { MobileNav } from '@/components/mobile-nav';
import { LayoutGrid, Plus, Settings } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';

export default function Home() {
  const { currentView, setCurrentView, setActiveDesignId, setConfig, setInstallPrompt } =
    useAppStore();

  // Load config on mount
  useEffect(() => {
    const init = async () => {
      try {
        const cfg = await fetchConfig();
        setConfig(cfg);
        // Apply theme
        if (cfg.theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      } catch (error) {
        console.error('Failed to init config:', error);
      }
    };
    init();
  }, [setConfig]);

  // PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [setInstallPrompt]);

  // Register service worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .catch((err) => console.log('SW registration failed:', err));
    }
  }, []);

  const handleNavToCreate = () => {
    setActiveDesignId(null);
    setCurrentView('workspace');
  };

  return (
    <div className="h-dvh flex flex-col bg-background text-foreground overflow-hidden" dir="rtl">
      {/* Desktop Top Nav */}
      <header className="hidden md:flex items-center justify-between px-6 py-3 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="flex items-center gap-6">
          <h1 className="text-lg font-bold">
            <span className="text-[#c96442]">Open</span> CoDesign
          </h1>
          <nav className="flex items-center gap-1">
            <button
              onClick={() => setCurrentView('hub')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                currentView === 'hub'
                  ? 'bg-[#c96442]/10 text-[#c96442]'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              التصاميم
            </button>
            <button
              onClick={handleNavToCreate}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                currentView === 'workspace'
                  ? 'bg-[#c96442]/10 text-[#c96442]'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
              }`}
            >
              <Plus className="w-4 h-4" />
              إنشاء
            </button>
            <button
              onClick={() => setCurrentView('settings')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                currentView === 'settings'
                  ? 'bg-[#c96442]/10 text-[#c96442]'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
              }`}
            >
              <Settings className="w-4 h-4" />
              الإعدادات
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-h-0">
        {currentView === 'hub' && <HubView />}
        {currentView === 'workspace' && <WorkspaceView />}
        {currentView === 'settings' && <SettingsView />}
      </main>

      {/* Mobile Bottom Nav */}
      <MobileNav />
    </div>
  );
}
