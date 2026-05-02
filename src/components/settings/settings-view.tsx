'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAppStore } from '@/lib/design-store';
import { fetchConfig, updateConfig, validateApiKey } from '@/lib/api';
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
  Key,
  Palette,
  Globe,
  Download,
  Check,
  Loader2,
  Shield,
  Info,
} from 'lucide-react';

export function SettingsView() {
  const { config, setConfig } = useAppStore();
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const cfg = await fetchConfig();
      setConfig(cfg);
      if (cfg.hasApiKey) {
        setApiKeyInput(cfg.apiKey || '');
      }
    } catch (error) {
      console.error('Failed to load config:', error);
    }
  };

  const handleValidateKey = useCallback(async () => {
    if (!apiKeyInput.trim()) return;
    setIsValidating(true);
    setValidationResult(null);
    try {
      const result = await validateApiKey(apiKeyInput.trim());
      setValidationResult({
        valid: result.valid,
        message: result.valid
          ? 'مفتاح API صالح ✓'
          : result.error || 'مفتاح API غير صالح',
      });
      if (result.valid) {
        await updateConfig({ apiKey: apiKeyInput.trim() });
        await loadConfig();
      }
    } catch (error: unknown) {
      setValidationResult({
        valid: false,
        message: error instanceof Error ? error.message : 'فشل التحقق من المفتاح',
      });
    } finally {
      setIsValidating(false);
    }
  }, [apiKeyInput]);

  const handleUpdateConfig = useCallback(
    async (key: string, value: string) => {
      try {
        setIsSaving(true);
        const cfg = await updateConfig({ [key]: value });
        setConfig(cfg);
      } catch (error) {
        console.error('Failed to update config:', error);
      } finally {
        setIsSaving(false);
      }
    },
    [setConfig]
  );

  const handleInstallPwa = () => {
    const promptEvent = useAppStore.getState().installPrompt as BeforeInstallPromptEvent | null;
    if (promptEvent) {
      promptEvent.prompt();
    } else {
      alert('يمكنك تثبيت التطبيق من قائمة المتصفح');
    }
  };

  return (
    <div className="h-full overflow-y-auto pb-20 md:pb-0">
      <div className="max-w-2xl mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold">الإعدادات</h1>
          <p className="text-sm text-muted-foreground mt-1">
            إعدادات التطبيق ومفاتيح API
          </p>
        </div>

        {/* API Key Section */}
        <Card className="p-5 border-border/50 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <Key className="w-4 h-4 text-[#c96442]" />
            <h2 className="font-semibold">مفتاح API</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            مطلوب لتوليد التصاميم بالذكاء الاصطناعي
          </p>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                type="password"
                placeholder="أدخل مفتاح API..."
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setValidationResult(null);
                }}
                className="flex-1 bg-muted/30 border-border/50"
                dir="ltr"
              />
              <Button
                onClick={handleValidateKey}
                disabled={!apiKeyInput.trim() || isValidating}
                className="bg-[#c96442] hover:bg-[#b5573a] text-white gap-2"
              >
                {isValidating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Shield className="w-4 h-4" />
                )}
                تحقق
              </Button>
            </div>
            {validationResult && (
              <p
                className={`text-xs flex items-center gap-1 ${
                  validationResult.valid ? 'text-green-500' : 'text-destructive'
                }`}
              >
                {validationResult.valid ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Info className="w-3 h-3" />
                )}
                {validationResult.message}
              </p>
            )}
            {config?.hasApiKey && !validationResult && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Check className="w-3 h-3 text-green-500" />
                تم حفظ مفتاح API
              </p>
            )}
          </div>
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
              <SelectItem value="claude-3.5-sonnet">Claude 3.5 Sonnet</SelectItem>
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
          <p className="text-xs text-muted-foreground mt-1">الإصدار 1.0.0</p>
        </Card>
      </div>
    </div>
  );
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => void;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}