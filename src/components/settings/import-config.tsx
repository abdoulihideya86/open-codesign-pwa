'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Upload,
  FileJson,
  Loader2,
  CheckCircle2,
  XCircle,
  Sparkles,
  Bot,
  Brain,
  ChevronLeft,
} from 'lucide-react';

type ImportSource = 'claude-code' | 'codex' | 'gemini';

interface ImportPreview {
  name: string;
  provider: string;
  defaultModel: string;
}

interface ImportConfigProps {
  onImportComplete?: () => void;
}

export function ImportConfig({ onImportComplete }: ImportConfigProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeSource, setActiveSource] = useState<ImportSource | null>(null);
  const [configText, setConfigText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [preview, setPreview] = useState<ImportPreview[] | null>(null);
  const [importResult, setImportResult] = useState<{ success: boolean; count: number; error?: string } | null>(null);

  const sources = [
    {
      id: 'claude-code' as ImportSource,
      name: 'Claude Code',
      description: 'استيراد إعدادات Claude Code',
      icon: <Brain className="w-5 h-5" />,
      color: 'text-amber-600',
      bgColor: 'bg-amber-500/10',
      endpoint: '/api/import/claude-code',
      placeholder: `// الصق إعدادات Claude Code هنا\n{\n  "apiKey": "sk-ant-...",\n  "model": "claude-sonnet-4-20250514"\n}`,
    },
    {
      id: 'codex' as ImportSource,
      name: 'Codex',
      description: 'استيراد إعدادات Codex/OpenAI',
      icon: <Bot className="w-5 h-5" />,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-500/10',
      endpoint: '/api/import/codex',
      placeholder: `// الصق إعدادات Codex هنا\n{\n  "apiKey": "sk-...",\n  "model": "gpt-4o"\n}`,
    },
    {
      id: 'gemini' as ImportSource,
      name: 'Gemini CLI',
      description: 'استيراد إعدادات Gemini',
      icon: <Sparkles className="w-5 h-5" />,
      color: 'text-blue-600',
      bgColor: 'bg-blue-500/10',
      endpoint: '/api/import/gemini',
      placeholder: `// الصق إعدادات Gemini هنا\n{\n  "apiKey": "AIza...",\n  "model": "gemini-2.5-pro"\n}`,
    },
  ];

  const handleOpenSource = (source: ImportSource) => {
    setActiveSource(source);
    setConfigText('');
    setPreview(null);
    setImportResult(null);
  };

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setConfigText(text);
      tryPreview(text);
    };
    reader.readAsText(file);
  }, []);

  const tryPreview = (text: string) => {
    try {
      const parsed = JSON.parse(text);
      const items: ImportPreview[] = [];

      if (parsed.apiKey) {
        items.push({
          name: `${activeSource || 'مستورد'} (مستورد)`,
          provider: parsed.apiKey?.startsWith('sk-ant-') ? 'anthropic' : parsed.apiKey?.startsWith('AIza') ? 'google' : 'openai',
          defaultModel: parsed.model || 'default',
        });
      }
      if (parsed.apiKeys) {
        for (const key of Object.keys(parsed.apiKeys)) {
          items.push({
            name: `${key} (مستورد)`,
            provider: 'openai',
            defaultModel: 'default',
          });
        }
      }
      if (parsed.providers) {
        if (Array.isArray(parsed.providers)) {
          for (const p of parsed.providers) {
            items.push({
              name: p.name || 'مزود مستورد',
              provider: p.provider || p.type || 'openai',
              defaultModel: p.model || p.defaultModel || 'default',
            });
          }
        } else {
          for (const key of Object.keys(parsed.providers)) {
            items.push({
              name: `${key} (مستورد)`,
              provider: 'openai',
              defaultModel: 'default',
            });
          }
        }
      }

      setPreview(items.length > 0 ? items : null);
    } catch {
      setPreview(null);
    }
  };

  const handleImport = async () => {
    if (!activeSource || !configText.trim()) return;

    const source = sources.find((s) => s.id === activeSource);
    if (!source) return;

    setIsImporting(true);
    setImportResult(null);

    try {
      const res = await fetch(source.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: configText }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setImportResult({ success: true, count: data.count });
        setTimeout(() => {
          setDialogOpen(false);
          setActiveSource(null);
          setConfigText('');
          onImportComplete?.();
        }, 2000);
      } else {
        setImportResult({ success: false, count: 0, error: data.error || 'فشل الاستيراد' });
      }
    } catch {
      setImportResult({ success: false, count: 0, error: 'فشل الاتصال بالخادم' });
    } finally {
      setIsImporting(false);
    }
  };

  const activeSourceData = sources.find((s) => s.id === activeSource);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Upload className="w-4 h-4 text-[#c96442]" />
        <h3 className="font-semibold text-sm">استيراد الإعدادات</h3>
      </div>
      <p className="text-xs text-muted-foreground">
        استورد إعدادات مزودي الذكاء الاصطناعي من أدوات أخرى
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {sources.map((source) => (
          <Button
            key={source.id}
            variant="outline"
            className="h-auto py-3 flex flex-col items-center gap-2 border-border/50 hover:border-[#c96442]/30 hover:bg-[#c96442]/5"
            onClick={() => {
              setActiveSource(source.id);
              setDialogOpen(true);
              setConfigText('');
              setPreview(null);
              setImportResult(null);
            }}
          >
            <div className={`w-8 h-8 rounded-lg ${source.bgColor} ${source.color} flex items-center justify-center`}>
              {source.icon}
            </div>
            <span className="text-xs font-medium">{source.name}</span>
          </Button>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent dir="rtl" className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {activeSourceData && (
                <>
                  <div className={`w-7 h-7 rounded-lg ${activeSourceData.bgColor} ${activeSourceData.color} flex items-center justify-center`}>
                    {activeSourceData.icon}
                  </div>
                  استيراد من {activeSourceData.name}
                </>
              )}
            </DialogTitle>
          </DialogHeader>

          {activeSource && !importResult?.success && (
            <div className="space-y-4 pt-2">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">إعدادات JSON</span>
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept=".json,.txt"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                    <span className="text-xs text-[#c96442] hover:underline flex items-center gap-1">
                      <FileJson className="w-3 h-3" />
                      رفع ملف
                    </span>
                  </label>
                </div>
                <Textarea
                  value={configText}
                  onChange={(e) => {
                    setConfigText(e.target.value);
                    tryPreview(e.target.value);
                  }}
                  placeholder={sources.find((s) => s.id === activeSource)?.placeholder}
                  className="min-h-[200px] bg-muted/30 border-border/50 font-mono text-xs"
                  dir="ltr"
                />
              </div>

              {/* Preview */}
              {preview && (
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground">سيتم استيراد:</span>
                  {preview.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/20 border border-border/30"
                    >
                      <FileJson className="w-3.5 h-3.5 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-medium">{item.name}</span>
                        <span className="text-[10px] text-muted-foreground mr-2">{item.provider}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground truncate max-w-[120px]" dir="ltr">{item.defaultModel}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Error */}
              {importResult?.error && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 text-xs">
                  <XCircle className="w-4 h-4" />
                  {importResult.error}
                </div>
              )}

              <div className="flex items-center gap-2">
                <Button
                  onClick={handleImport}
                  disabled={!configText.trim() || isImporting}
                  className="flex-1 bg-[#c96442] hover:bg-[#b5573a] text-white gap-1.5"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      جاري الاستيراد...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      استيراد
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialogOpen(false);
                    setActiveSource(null);
                  }}
                  disabled={isImporting}
                >
                  إلغاء
                </Button>
              </div>
            </div>
          )}

          {/* Success state */}
          {importResult?.success && (
            <div className="flex flex-col items-center py-8 gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-500" />
              </div>
              <div className="text-center">
                <p className="font-medium">تم الاستيراد بنجاح!</p>
                <p className="text-sm text-muted-foreground mt-1">
                  تم استيراد {importResult.count} مزود
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
