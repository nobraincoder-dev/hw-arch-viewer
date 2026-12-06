import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCopy,
  FileJson,
  LayoutGrid,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type { ProjectDocument } from '../../types/architecture';
import {
  generateAiAnalysisPrompt,
  getSampleAiResponse,
  parseAiResponseToProject,
} from '../../utils/aiImport';
import { useLanguage } from '../../context/LanguageContext';

interface AiImportModalProps {
  onImportProject: (doc: ProjectDocument, stats: { nodeCount: number; edgeCount: number; codeFileCount: number }) => void;
  onClose: () => void;
}

type ModalStep = 'step1' | 'step2';

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const AiImportModal: React.FC<AiImportModalProps> = ({
  onImportProject,
  onClose,
}) => {
  const { lang, t } = useLanguage();
  const [activeStep, setActiveStep] = useState<ModalStep>('step1');
  const [copied, setCopied] = useState(false);
  const [rawAiOutput, setRawAiOutput] = useState('');
  const [autoLayout, setAutoLayout] = useState(true);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const promptText = useMemo(() => generateAiAnalysisPrompt(lang), [lang]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const livePreview = useMemo(() => {
    if (!rawAiOutput.trim()) return null;
    return parseAiResponseToProject(rawAiOutput, autoLayout, lang);
  }, [autoLayout, lang, rawAiOutput]);

  const handleCopyPrompt = async () => {
    const ok = await copyTextToClipboard(promptText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleGenerateCanvas = () => {
    const result = parseAiResponseToProject(rawAiOutput, autoLayout, lang);
    if (!result.ok) {
      setSubmitError(result.error);
      return;
    }
    setSubmitError(null);
    onImportProject(result.document, {
      nodeCount: result.stats.nodeCount,
      edgeCount: result.stats.edgeCount,
      codeFileCount: result.stats.codeFileCount,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-import-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 via-violet-50/60 to-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="ai-import-modal-title"
                className="text-[15.5px] font-bold text-slate-900 tracking-tight"
              >
                {t.aiModal.title}
              </h2>
              <p className="mt-0.5 text-[12px] text-slate-500">
                {t.aiModal.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title={t.customModal.closeTitle}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Step Tabs */}
        <div className="px-5 pt-3.5 pb-2.5 bg-slate-50/70 border-b border-slate-100 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setActiveStep('step1')}
            className={[
              'flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer',
              activeStep === 'step1'
                ? 'bg-white border-indigo-300 shadow-xs ring-2 ring-indigo-500/15'
                : 'bg-white/60 border-slate-200/80 hover:bg-white text-slate-600',
            ].join(' ')}
          >
            <span
              className={[
                'w-6 h-6 rounded-full text-[11.5px] font-bold flex items-center justify-center shrink-0',
                activeStep === 'step1'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-200 text-slate-600',
              ].join(' ')}
            >
              1
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-bold text-slate-900 truncate">
                {t.aiModal.step1Title}
              </div>
              <div className="text-[10.5px] text-slate-500 truncate">
                {t.aiModal.step1Sub}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveStep('step2')}
            className={[
              'flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer',
              activeStep === 'step2'
                ? 'bg-white border-indigo-300 shadow-xs ring-2 ring-indigo-500/15'
                : 'bg-white/60 border-slate-200/80 hover:bg-white text-slate-600',
            ].join(' ')}
          >
            <span
              className={[
                'w-6 h-6 rounded-full text-[11.5px] font-bold flex items-center justify-center shrink-0',
                activeStep === 'step2'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-200 text-slate-600',
              ].join(' ')}
            >
              2
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-bold text-slate-900 truncate">
                {t.aiModal.step2Title}
              </div>
              <div className="text-[10.5px] text-slate-500 truncate">
                {t.aiModal.step2Sub}
              </div>
            </div>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto thin-scrollbar p-5">
          {activeStep === 'step1' ? (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[12.5px] text-slate-700 leading-relaxed">
                  {t.aiModal.step1GuidePrefix}
                  <strong>{t.aiModal.step1GuideBold}</strong>
                  {t.aiModal.step1GuideSuffix}
                </div>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className={[
                    'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-bold shadow-xs transition-all cursor-pointer shrink-0',
                    copied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white',
                  ].join(' ')}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      {t.aiModal.copiedPrompt}
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="w-4 h-4" />
                      {t.aiModal.copyPrompt}
                    </>
                  )}
                </button>
              </div>

              {/* Prompt Preview Box */}
              <div className="rounded-xl bg-[#0B1120] border border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-mono font-semibold text-slate-300">
                    HW-Arch Studio Prompt ({lang.toUpperCase()} · v1 · 28 Hardware · 9 Protocols)
                  </span>
                  <span>{t.aiModal.charCount(promptText.length)}</span>
                </div>
                <pre className="p-3.5 font-mono text-[11px] leading-relaxed text-slate-200 max-h-[300px] overflow-auto dark-scrollbar whitespace-pre-wrap break-words">
                  {promptText}
                </pre>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11.5px] text-slate-500">
                  {t.aiModal.mcpTipPrefix}
                  <code className="font-mono text-slate-700">mcp-server/</code>
                  {t.aiModal.mcpTipSuffix}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveStep('step2')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
                >
                  <span>{t.aiModal.goStep2}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="ai-json-paste-area"
                  className="text-[12.5px] font-semibold text-slate-700"
                >
                  {t.aiModal.step2LabelPrefix}
                  <code className="font-mono text-indigo-700">```json</code>
                  {t.aiModal.step2LabelSuffix}
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setRawAiOutput(getSampleAiResponse(lang));
                    setSubmitError(null);
                  }}
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  {t.aiModal.insertSample}
                </button>
              </div>

              <textarea
                id="ai-json-paste-area"
                rows={11}
                value={rawAiOutput}
                onChange={(e) => {
                  setRawAiOutput(e.target.value);
                  setSubmitError(null);
                }}
                spellCheck={false}
                placeholder={t.aiModal.pastePlaceholder}
                className="w-full font-mono text-[11.5px] leading-relaxed bg-[#0B1120] text-slate-100 placeholder:text-slate-500 border border-slate-700 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/25 rounded-xl p-3.5 outline-none resize-none dark-scrollbar"
              />

              {/* Live Validation Banner */}
              {livePreview && livePreview.ok && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12px] font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {t.aiModal.validBanner(
                      livePreview.document.projectTitle,
                      livePreview.stats.nodeCount,
                      livePreview.stats.edgeCount,
                      livePreview.stats.codeFileCount,
                    )}
                  </span>
                </div>
              )}

              {((livePreview && !livePreview.ok) || submitError) && (
                <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[12px] font-medium">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{submitError ?? (livePreview && !livePreview.ok ? livePreview.error : '')}</span>
                </div>
              )}

              {/* Auto-layout option + CTA */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-[12px] font-medium text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoLayout}
                    onChange={(e) => setAutoLayout(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <LayoutGrid className="w-3.5 h-3.5 text-slate-500" />
                  <span>{t.aiModal.autoLayoutCheck}</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveStep('step1')}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-slate-600 cursor-pointer"
                  >
                    {t.aiModal.backStep1}
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateCanvas}
                    disabled={!rawAiOutput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-45 disabled:pointer-events-none text-white text-[12.5px] font-bold shadow-sm transition-all cursor-pointer"
                  >
                    <Wand2 className="w-4 h-4" />
                    <span>{t.aiModal.generateBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Subtle Footer */}
        <div className="px-5 py-2.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <FileJson className="w-3.5 h-3.5" />
            {t.aiModal.footerLocal}
          </span>
          <span>{t.aiModal.footerEsc}</span>
        </div>
      </div>
    </div>
  );
};
