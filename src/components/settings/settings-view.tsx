'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAppStore } from '@/lib/design-store';
import { fetchConfig, updateConfig, fetchProviders, createProvider, testProvider, deleteProvider, updateProvider } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Palette,
  Globe,
  Download,
  Check,
  Loader2,
  Info,
  Server,
  Plus,
  Trash2,
  Zap,
  Key,
  Activity,
  Upload,
  Database,
  ChevronDown,
  AlertTriangle,
  HardDrive,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ConnectionDiagnostic } from './connection-diagnostic';
import { ImportConfig } from './import-config';
import { toast } from 'sonner';

interface ProviderInfo {
  id: string;
  name: string;
  provider: string;
  wire: string;
  baseUrl: string | null;
  defaultModel: string;
  isBuiltIn: boolean;
  isActive: boolean;
  hasApiKey?: boolean;
  description?: string;
  apiKey?: string | null;
}

export function SettingsView() {
  const { config, setConfig } = useAppStore();
  const [isSaving, setIsSaving] = useState(false);
  const [providers, setProviders] = useState<{ builtIn: ProviderInfo[]; custom: ProviderInfo[] }>({ builtIn: [], custom: [] });
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [expandedDiagnostic, setExpandedDiagnostic] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState<{ designs: number; snapshots: number; providers: number } | null>(null);

  // New provider form
  const [newProvider, setNewProvider] = useState({
    name: '',
    provider: 'openai',
    apiKey: '',
    baseUrl: '',
    defaultModel: '',
    wire: 'openai',
  });

  useEffect(() => {
    loadConfig();
    loadProviders();
    loadStorageInfo();
  }, []);

  const loadConfig = async () => {
    try {
      const cfg = await fetchConfig();
      setConfig(cfg);
    } catch (error) {
      console.error('Failed to load config:', error);
    }
  };

  const loadProviders = async () => {
    try {
      setLoadingProviders(true);
      const data = await fetchProviders();
      setProviders(data);
    } catch (error) {
      console.error('Failed to load providers:', error);
    } finally {
      setLoadingProviders(false);
    }
  };

  const loadStorageInfo = async () => {
    try {
      const res = await fetch('/api/designs');
      if (res.ok) {
        const designs = await res.json();
        let snapshots = 0;
        for (const d of designs) {
          try {
            const sRes = await fetch(`/api/designs/${d.id}/snapshots`);
            if (sRes.ok) {
              const sData = await sRes.json();
              snapshots += sData.length;
            }
          } catch {
            // Skip
          }
        }
        setStorageInfo({
          designs: designs.length,
          snapshots,
          providers: providers.builtIn.length + providers.custom.length,
        });
      }
    } catch {
      // Non-critical
    }
  };

  const handleUpdateConfig = useCallback(
    async (key: string, value: string) => {
      try {
        setIsSaving(true);
        const cfg = await updateConfig({ [key]: value });
        setConfig(cfg);
        toast.success('تم تحديث الإعدادات');
      } catch (error) {
        console.error('Failed to update config:', error);
        toast.error('فشل تحديث الإعدادات');
      } finally {
        setIsSaving(false);
      }
    },
    [setConfig]
  );

  const handleAddProvider = async () => {
    try {
      await createProvider({
        name: newProvider.name,
        provider: newProvider.provider,
        apiKey: newProvider.apiKey || undefined,
        baseUrl: newProvider.baseUrl || undefined,
        defaultModel: newProvider.defaultModel || 'gpt-4o',
        wire: newProvider.wire,
      });
      setShowAddProvider(false);
      setNewProvider({ name: '', provider: 'openai', apiKey: '', baseUrl: '', defaultModel: '', wire: 'openai' });
      await loadProviders();
      toast.success('تم إضافة المزود بنجاح');
    } catch (error) {
      console.error('Failed to add provider:', error);
      toast.error('فشل إضافة المزود');
    }
  };

  const handleTestProvider = async (id: string) => {
    setTestingProvider(id);
    try {
      const result = await testProvider(id);
      if (result.valid) {
        toast.success('الاتصال ناجح!');
      } else {
        toast.error(`فشل الاتصال: ${result.message}`);
      }
    } catch (error) {
      toast.error('فشل اختبار الاتصال');
    } finally {
      setTestingProvider(null);
    }
  };

  const handleToggleProvider = async (id: string, isActive: boolean) => {
    try {
      await updateProvider(id, { isActive });
      await loadProviders();
      toast.success(isActive ? 'تم تفعيل المزود' : 'تم تعطيل المزود');
    } catch (error) {
      console.error('Failed to toggle provider:', error);
      toast.error('فشل تحديث حالة المزود');
    }
  };

  const handleDeleteProvider = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا المزود؟')) return;
    try {
      await deleteProvider(id);
      await loadProviders();
      toast.success('تم حذف المزود');
    } catch (error) {
      console.error('Failed to delete provider:', error);
      toast.error('فشل حذف المزود');
    }
  };

  const handleInstallPwa = () => {
    const promptEvent = useAppStore.getState().installPrompt as BeforeInstallPromptEvent | null;
    if (promptEvent) {
      promptEvent.prompt();
    } else {
      toast.info('يمكنك تثبيت التطبيق من قائمة المتصفح');
    }
  };

  const handleClearAllData = async () => {
    if (!confirm('هل أنت متأكد من حذف جميع البيانات؟ لا يمكن التراجع عن هذا الإجراء.')) return;
    if (!confirm('تأكيد نهائي: سيتم حذف جميع التصاميم والرسائل واللقطات!')) return;

    try {
      const res = await fetch('/api/designs');
      if (res.ok) {
        const designs = await res.json();
        for (const d of designs) {
          await fetch(`/api/designs/${d.id}`, { method: 'DELETE' });
        }
      }
      useAppStore.getState().setDesigns([]);
      toast.success('تم حذف جميع البيانات');
      loadStorageInfo();
    } catch {
      toast.error('فشل حذف البيانات');
    }
  };

  const allProviders = [...providers.builtIn, ...providers.custom];

  return (
    <div className="h-full overflow-y-auto pb-20 md:pb-0">
      <div className="max-w-2xl mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold">الإعدادات</h1>
          <p className="text-sm text-muted-foreground mt-1">
            إعدادات التطبيق ومزودي الخدمة
          </p>
        </div>

        {/* Providers Section */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-[#c96442]" />
              <h2 className="font-semibold">مزودو الذكاء الاصطناعي</h2>
            </div>
            <Dialog open={showAddProvider} onOpenChange={setShowAddProvider}>
              <DialogTrigger asChild>
                <Button size="sm" className="bg-[#c96442] hover:bg-[#b5573a] text-white gap-1 h-8">
                  <Plus className="w-3.5 h-3.5" />
                  إضافة
                </Button>
              </DialogTrigger>
              <DialogContent dir="rtl">
                <DialogHeader>
                  <DialogTitle>إضافة مزود جديد</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div>
                    <Label>الاسم</Label>
                    <Input
                      value={newProvider.name}
                      onChange={(e) => setNewProvider({ ...newProvider, name: e.target.value })}
                      placeholder="مثال: OpenAI"
                      className="bg-muted/30 border-border/50 mt-1"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <Label>النوع</Label>
                    <Select
                      value={newProvider.provider}
                      onValueChange={(v) => setNewProvider({ ...newProvider, provider: v, wire: v === 'anthropic' ? 'anthropic' : v === 'google' ? 'google' : 'openai' })}
                    >
                      <SelectTrigger className="bg-muted/30 border-border/50 mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="anthropic">Anthropic</SelectItem>
                        <SelectItem value="google">Google</SelectItem>
                        <SelectItem value="ollama">Ollama</SelectItem>
                        <SelectItem value="openrouter">OpenRouter</SelectItem>
                        <SelectItem value="custom">مخصص</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>مفتاح API</Label>
                    <Input
                      type="password"
                      value={newProvider.apiKey}
                      onChange={(e) => setNewProvider({ ...newProvider, apiKey: e.target.value })}
                      placeholder="sk-..."
                      className="bg-muted/30 border-border/50 mt-1"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <Label>رابط الخادم (اختياري)</Label>
                    <Input
                      value={newProvider.baseUrl}
                      onChange={(e) => setNewProvider({ ...newProvider, baseUrl: e.target.value })}
                      placeholder="https://api.openai.com/v1"
                      className="bg-muted/30 border-border/50 mt-1"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <Label>النموذج الافتراضي</Label>
                    <Input
                      value={newProvider.defaultModel}
                      onChange={(e) => setNewProvider({ ...newProvider, defaultModel: e.target.value })}
                      placeholder="gpt-4o"
                      className="bg-muted/30 border-border/50 mt-1"
                      dir="ltr"
                    />
                  </div>
                  <Button
                    onClick={handleAddProvider}
                    disabled={!newProvider.name || !newProvider.defaultModel}
                    className="w-full bg-[#c96442] hover:bg-[#b5573a] text-white"
                  >
                    إضافة المزود
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {loadingProviders ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-muted/20 animate-pulse rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {allProviders.map((provider) => (
                <div key={provider.id} className="space-y-1">
                  <div
                    className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                      provider.isActive
                        ? 'border-[#c96442]/30 bg-[#c96442]/5'
                        : 'border-border/30 bg-muted/10'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium truncate">{provider.name}</span>
                        {provider.isBuiltIn && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted/50 text-muted-foreground">مدمج</span>
                        )}
                        {provider.isActive && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#c96442]/20 text-[#c96442]">نشط</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate" dir="ltr">{provider.defaultModel}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setExpandedDiagnostic(
                          expandedDiagnostic === provider.id ? null : provider.id
                        )}
                      >
                        <Activity className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleTestProvider(provider.id)}
                        disabled={testingProvider === provider.id}
                      >
                        {testingProvider === provider.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Zap className="w-3.5 h-3.5" />
                        )}
                      </Button>
                      <Switch
                        checked={provider.isActive}
                        onCheckedChange={(checked) => handleToggleProvider(provider.id, checked)}
                      />
                      {!provider.isBuiltIn && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => handleDeleteProvider(provider.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Connection Diagnostic */}
                  {expandedDiagnostic === provider.id && (
                    <div className="px-3 py-3 border border-border/30 rounded-lg bg-muted/5">
                      <ConnectionDiagnostic
                        providerId={provider.id}
                        providerName={provider.name}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Connection Diagnostics Section */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-[#c96442]" />
            <h2 className="font-semibold">تشخيص الاتصال</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            اختبر اتصال مزودي الذكاء الاصطناعي خطوة بخطوة
          </p>
          {allProviders.length > 0 ? (
            <div className="space-y-2">
              {allProviders.filter((p) => p.isActive).map((provider) => (
                <div key={provider.id} className="px-3 py-3 border border-border/30 rounded-lg bg-muted/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">{provider.name}</span>
                    <span className="text-[10px] text-muted-foreground" dir="ltr">{provider.defaultModel}</span>
                  </div>
                  <ConnectionDiagnostic
                    providerId={provider.id}
                    providerName={provider.name}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground py-4 text-center">
              لا يوجد مزودون نشطون للاختبار
            </p>
          )}
        </Card>

        {/* Import Config Section */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <ImportConfig onImportComplete={loadProviders} />
        </Card>

        {/* Model Selection */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <Palette className="w-4 h-4 text-[#c96442]" />
            <h2 className="font-semibold">النموذج</h2>
          </div>
          <Select
            value={config?.model || 'default'}
            onValueChange={(value) => handleUpdateConfig('model', value)}
          >
            <SelectTrigger className="bg-muted/30 border-border/50">
              <SelectValue placeholder="اختر النموذج" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">الافتراضي</SelectItem>
              <SelectItem value="gpt-4o">GPT-4o</SelectItem>
              <SelectItem value="gpt-4o-mini">GPT-4o Mini</SelectItem>
              <SelectItem value="claude-sonnet-4-20250514">Claude Sonnet 4</SelectItem>
              <SelectItem value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</SelectItem>
              <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro</SelectItem>
            </SelectContent>
          </Select>
        </Card>

        {/* Theme */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <Palette className="w-4 h-4 text-[#c96442]" />
            <h2 className="font-semibold">المظهر</h2>
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="theme-toggle" className="text-sm">
              الوضع الداكن
            </Label>
            <Switch
              id="theme-toggle"
              checked={config?.theme === 'dark'}
              onCheckedChange={(checked) => {
                const theme = checked ? 'dark' : 'light';
                handleUpdateConfig('theme', theme);
                document.documentElement.classList.toggle('dark', checked);
              }}
            />
          </div>
        </Card>

        {/* Language */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="w-4 h-4 text-[#c96442]" />
            <h2 className="font-semibold">اللغة</h2>
          </div>
          <Select
            value={config?.language || 'ar'}
            onValueChange={(value) => handleUpdateConfig('language', value)}
          >
            <SelectTrigger className="bg-muted/30 border-border/50">
              <SelectValue placeholder="اختر اللغة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ar">العربية</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
        </Card>

        {/* Storage Management */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-[#c96442]" />
            <h2 className="font-semibold">إدارة التخزين</h2>
          </div>
          <div className="space-y-3">
            {storageInfo && (
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 rounded-lg bg-muted/20">
                  <p className="text-lg font-bold">{storageInfo.designs}</p>
                  <p className="text-[10px] text-muted-foreground">تصميم</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/20">
                  <p className="text-lg font-bold">{storageInfo.snapshots}</p>
                  <p className="text-[10px] text-muted-foreground">لقطة</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/20">
                  <p className="text-lg font-bold">{allProviders.length}</p>
                  <p className="text-[10px] text-muted-foreground">مزود</p>
                </div>
              </div>
            )}
            <Button
              variant="outline"
              className="w-full gap-2 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
              onClick={handleClearAllData}
            >
              <AlertTriangle className="w-4 h-4" />
              حذف جميع البيانات
            </Button>
          </div>
        </Card>

        {/* PWA Install */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <Download className="w-4 h-4 text-[#c96442]" />
            <h2 className="font-semibold">تثبيت التطبيق</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            ثبّت التطبيق على جهازك للوصول السريع
          </p>
          <Button
            onClick={handleInstallPwa}
            variant="outline"
            className="gap-2 border-[#c96442]/30 hover:bg-[#c96442]/10"
          >
            <Download className="w-4 h-4" />
            تثبيت التطبيق
          </Button>
        </Card>

        {/* About */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-4 h-4 text-[#c96442]" />
            <h2 className="font-semibold">حول التطبيق</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Open CoDesign - أداة تصميم بالذكاء الاصطناعي
          </p>
          <p className="text-xs text-muted-foreground mt-1">الإصدار 3.0.0</p>
        </Card>
      </div>
    </div>
  );
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => void;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
