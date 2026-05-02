'use client';

import { useState, useCallback } from 'react';
import { useAppStore } from '@/lib/design-store';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Copy,
  Zap,
} from 'lucide-react';

interface DiagnosticStep {
  name: string;
  status: 'pending' | 'running' | 'success' | 'warning' | 'error';
  message?: string;
  duration?: number;
  fix?: string;
}

interface DiagnosticResult {
  providerId: string;
  providerName: string;
  steps: DiagnosticStep[];
  overallStatus: 'success' | 'warning' | 'error';
  timestamp: string;
  valid: boolean;
  message: string;
}

interface ConnectionDiagnosticProps {
  providerId: string;
  providerName: string;
}

export function ConnectionDiagnostic({ providerId, providerName }: ConnectionDiagnosticProps) {
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const runDiagnostic = useCallback(async () => {
    setIsRunning(true);
    setResult(null);

    try {
      const res = await fetch(`/api/providers/${providerId}/test`, {
        method: 'POST',
      });
      const data = await res.json();
      setResult(data);
    } catch (error) {
      setResult({
        providerId,
        providerName,
        steps: [],
        overallStatus: 'error',
        timestamp: new Date().toISOString(),
        valid: false,
        message: 'فشل الاتصال بالخادم',
      });
    } finally {
      setIsRunning(false);
    }
  }, [providerId, providerName]);

  const copyReport = useCallback(() => {
    if (!result) return;

    const lines = [
      `تقرير تشخيص الاتصال - ${result.providerName}`,
      `التاريخ: ${new Date(result.timestamp).toLocaleString('ar')}`,
      `الحالة العامة: ${result.overallStatus === 'success' ? 'نجاح' : result.overallStatus === 'warning' ? 'تحذير' : 'خطأ'}`,
      '',
      'الخطوات:',
      ...result.steps.map((step, i) => {
        const status = step.status === 'success' ? '✅' : step.status === 'warning' ? '⚠️' : step.status === 'error' ? '❌' : '⏳';
        return `${i + 1}. ${status} ${step.name}: ${step.message || ''}${step.duration ? ` (${step.duration}ms)` : ''}${step.fix ? ` | الحل: ${step.fix}` : ''}`;
      }),
    ];

    navigator.clipboard.writeText(lines.join('\n'));
  }, [result]);

  const getStepIcon = (status: DiagnosticStep['status']) => {
    switch (status) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'running': return <Loader2 className="w-4 h-4 animate-spin text-[#c96442]" />;
      default: return <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-emerald-500';
      case 'warning': return 'text-amber-500';
      case 'error': return 'text-red-500';
      default: return 'text-muted-foreground';
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button
          onClick={runDiagnostic}
          disabled={isRunning}
          size="sm"
          className="bg-[#c96442] hover:bg-[#b5573a] text-white gap-1.5 h-8"
        >
          {isRunning ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Zap className="w-3.5 h-3.5" />
          )}
          {isRunning ? 'جاري الفحص...' : 'فحص الاتصال'}
        </Button>
        {result && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5"
            onClick={copyReport}
          >
            <Copy className="w-3.5 h-3.5" />
            نسخ التقرير
          </Button>
        )}
      </div>

      {/* Overall status */}
      {result && (
        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
          result.overallStatus === 'success'
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : result.overallStatus === 'warning'
            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
            : 'bg-red-500/10 text-red-600 dark:text-red-400'
        }`}>
          {result.overallStatus === 'success' ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : result.overallStatus === 'warning' ? (
            <AlertTriangle className="w-4 h-4" />
          ) : (
            <XCircle className="w-4 h-4" />
          )}
          <span className="text-sm font-medium">{result.message}</span>
        </div>
      )}

      {/* Steps */}
      {result && result.steps.length > 0 && (
        <div className="space-y-1.5">
          {result.steps.map((step, index) => (
            <div
              key={index}
              className={`flex items-start gap-2.5 px-3 py-2 rounded-lg border transition-colors ${
                step.status === 'success'
                  ? 'border-emerald-500/20 bg-emerald-500/5'
                  : step.status === 'warning'
                  ? 'border-amber-500/20 bg-amber-500/5'
                  : step.status === 'error'
                  ? 'border-red-500/20 bg-red-500/5'
                  : 'border-border/20 bg-muted/5'
              }`}
            >
              <div className="mt-0.5">{getStepIcon(step.status)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{step.name}</span>
                  {step.duration && (
                    <span className="text-[10px] text-muted-foreground">{step.duration}ms</span>
                  )}
                </div>
                {step.message && (
                  <p className={`text-xs mt-0.5 ${getStatusColor(step.status)}`}>
                    {step.message}
                  </p>
                )}
                {step.fix && (
                  <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" />
                    {step.fix}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Running state */}
      {isRunning && !result && (
        <div className="space-y-1.5">
          {['الاتصال بالخادم', 'التحقق من مفتاح API', 'التحقق من النموذج', 'اختبار الاستجابة'].map((name, i) => (
            <div key={name} className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-border/20 bg-muted/5">
              {i === 0 ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#c96442]" />
              ) : (
                <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />
              )}
              <span className="text-sm text-muted-foreground">{name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
