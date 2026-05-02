'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAppStore } from '@/lib/design-store';
import {
  fetchDesigns,
  createDesign,
  deleteDesign,
  updateDesign,
  duplicateDesign,
} from '@/lib/api';
import { DesignCard } from '@/components/design-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, Sparkles, Wand2 } from 'lucide-react';
import { toast } from 'sonner';

const STARTER_TEMPLATES = [
  { name: 'صفحة هبوط', prompt: 'Create a modern landing page for a SaaS product with a hero section, features grid, testimonials, and a CTA button' },
  { name: 'لوحة تحكم', prompt: 'Create a dashboard with sidebar navigation, stats cards, a chart section, and a recent activity feed' },
  { name: 'تطبيق محمول', prompt: 'Create a mobile app mockup for a food delivery app with bottom navigation, restaurant cards, and a search bar' },
  { name: 'صفحة تسعير', prompt: 'Create a pricing page with 3 tiers, a monthly/yearly toggle, feature comparison, and FAQ section' },
  { name: 'واجهة محادثة', prompt: 'Create a chat interface with message bubbles, input area, online status indicators, and emoji support' },
  { name: 'مقال مدونة', prompt: 'Create a blog article page with a hero image, typography-focused content, author bio, and related posts' },
];

export function HubView() {
  const { designs, setDesigns, setActiveDesignId, setCurrentView } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDesigns();
  }, []);

  const loadDesigns = async () => {
    try {
      setLoading(true);
      const data = await fetchDesigns();
      setDesigns(data);
    } catch (error) {
      console.error('Failed to load designs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDesign = useCallback(
    (id: string) => {
      setActiveDesignId(id);
      setCurrentView('workspace');
    },
    [setActiveDesignId, setCurrentView]
  );

  const handleCreateDesign = useCallback(
    async (name?: string, prompt?: string) => {
      try {
        const design = await createDesign({
          name: name || 'تصميم جديد',
          prompt: prompt || '',
        });
        setDesigns([design, ...designs]);
        setActiveDesignId(design.id);
        setCurrentView('workspace');
        toast.success('تم إنشاء التصميم');
      } catch (error) {
        console.error('Failed to create design:', error);
        toast.error('فشل إنشاء التصميم');
      }
    },
    [designs, setDesigns, setActiveDesignId, setCurrentView]
  );

  const handleDeleteDesign = useCallback(
    async (id: string) => {
      try {
        await deleteDesign(id);
        setDesigns(designs.filter((d) => d.id !== id));
        toast.success('تم حذف التصميم');
      } catch (error) {
        console.error('Failed to delete design:', error);
        toast.error('فشل حذف التصميم');
      }
    },
    [designs, setDesigns]
  );

  const handleToggleStar = useCallback(
    async (id: string, starred: boolean) => {
      try {
        await updateDesign(id, { isStarred: starred });
        setDesigns(
          designs.map((d) => (d.id === id ? { ...d, isStarred: starred } : d))
        );
      } catch (error) {
        console.error('Failed to toggle star:', error);
      }
    },
    [designs, setDesigns]
  );

  const handleRename = useCallback(
    async (id: string, name: string) => {
      try {
        await updateDesign(id, { name });
        setDesigns(
          designs.map((d) => (d.id === id ? { ...d, name } : d))
        );
      } catch (error) {
        console.error('Failed to rename design:', error);
      }
    },
    [designs, setDesigns]
  );

  const handleDuplicate = useCallback(
    async (id: string) => {
      try {
        const newDesign = await duplicateDesign(id);
        setDesigns([newDesign, ...designs]);
        toast.success('تم نسخ التصميم');
      } catch (error) {
        console.error('Failed to duplicate design:', error);
        toast.error('فشل نسخ التصميم');
      }
    },
    [designs, setDesigns]
  );

  const handleExport = useCallback(
    async (id: string) => {
      const design = designs.find((d) => d.id === id);
      if (!design?.htmlContent) return;

      // Use the export API for HTML export
      try {
        const res = await fetch('/api/export', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            format: 'html',
            htmlContent: design.htmlContent,
            designName: design.name,
          }),
        });

        if (!res.ok) throw new Error('Export failed');

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${design.name}.html`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('تم تصدير التصميم');
      } catch {
        // Fallback to simple HTML download
        const blob = new Blob([design.htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${design.name}.html`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('تم تصدير التصميم');
      }
    },
    [designs]
  );

  const filteredDesigns = designs.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.prompt.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const starredDesigns = filteredDesigns.filter((d) => d.isStarred);
  const otherDesigns = filteredDesigns.filter((d) => !d.isStarred);

  return (
    <div className="h-full flex flex-col pb-20 md:pb-0">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border/50 px-4 md:px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold">
              <span className="text-[#c96442]">Open</span> CoDesign
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              صمّم بالذكاء الاصطناعي
            </p>
          </div>
          <Button
            onClick={() => handleCreateDesign()}
            className="bg-[#c96442] hover:bg-[#b5573a] text-white gap-2"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">تصميم جديد</span>
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="ابحث في التصاميم..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-9 bg-muted/30 border-border/50"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6">
        {/* Starter Templates */}
        {designs.length === 0 && !loading && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#c96442]" />
              ابدأ من قالب
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {STARTER_TEMPLATES.map((template) => (
                <button
                  key={template.name}
                  onClick={() =>
                    handleCreateDesign(template.name, template.prompt)
                  }
                  className="group p-4 rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm hover:border-[#c96442]/30 hover:bg-[#c96442]/5 transition-all duration-300 text-center"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#c96442]/10 flex items-center justify-center mx-auto mb-2 group-hover:bg-[#c96442]/20 transition-colors">
                    <Wand2 className="w-5 h-5 text-[#c96442]" />
                  </div>
                  <span className="text-sm font-medium">{template.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Starred Designs */}
        {starredDesigns.length > 0 && (
          <div className="mb-8">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              المفضّلة
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
              {starredDesigns.map((design) => (
                <DesignCard
                  key={design.id}
                  design={design}
                  onOpen={handleOpenDesign}
                  onDelete={handleDeleteDesign}
                  onToggleStar={handleToggleStar}
                  onRename={handleRename}
                  onDuplicate={handleDuplicate}
                  onExport={handleExport}
                />
              ))}
            </div>
          </div>
        )}

        {/* All Designs */}
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            جميع التصاميم
          </h2>
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border border-border/50 bg-card/30 animate-pulse"
                >
                  <div className="aspect-video bg-muted/30" />
                  <div className="p-3 space-y-2">
                    <div className="h-4 bg-muted/30 rounded w-2/3" />
                    <div className="h-3 bg-muted/30 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : otherDesigns.length === 0 && starredDesigns.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 rounded-2xl bg-[#c96442]/5 border border-[#c96442]/10 flex items-center justify-center mx-auto mb-6">
                <Wand2 className="w-10 h-10 text-[#c96442]/40" />
              </div>
              <h3 className="text-lg font-semibold mb-2">لا توجد تصاميم بعد</h3>
              <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                ابدأ بإنشاء تصميمك الأول باستخدام الذكاء الاصطناعي
              </p>
              <Button
                onClick={() => handleCreateDesign()}
                className="bg-[#c96442] hover:bg-[#b5573a] text-white gap-2"
              >
                <Plus className="w-4 h-4" />
                تصميم جديد
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
              {otherDesigns.map((design) => (
                <DesignCard
                  key={design.id}
                  design={design}
                  onOpen={handleOpenDesign}
                  onDelete={handleDeleteDesign}
                  onToggleStar={handleToggleStar}
                  onRename={handleRename}
                  onDuplicate={handleDuplicate}
                  onExport={handleExport}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
