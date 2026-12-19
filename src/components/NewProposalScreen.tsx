import { ChangeEvent, DragEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  FileText,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { RegulationItem } from '../types/compliance';
import { extractTextFromUploadedFile } from '../services/documentParser';

interface NewProposalScreenProps {
  regulations: RegulationItem[];
  onDraftWithAI: (prompt: string) => Promise<string | null>;
  onAnalyzeCustomDocument: (payload: {
    title: string;
    counterparty: string;
    rawText: string;
  }) => Promise<string | null>;
}

const SAMPLE_PASTE_DOC = `Vendor may record employee onboarding calls without consent and retain transcripts indefinitely for product analytics.
Engineers may paste support tickets and salary spreadsheets into free-tier public AI chatbots for troubleshooting.
Annual performance bonus outcomes are set by automated scoring without manager review.`;

export function NewProposalScreen({
  regulations,
  onDraftWithAI,
  onAnalyzeCustomDocument,
}: NewProposalScreenProps) {
  const [mode, setMode] = useState<'draft' | 'upload'>('draft');
  const [prompt, setPrompt] = useState(
    'Draft an Employee Remote Work & AI Productivity Tool Policy (2026) covering home office stipends, AI meeting recording bots, public LLM usage rules, and Slack/email engagement metrics for US & EU staff.'
  );
  const [docTitle, setDocTitle] = useState('Partner AI & Data Processing Addendum');
  const [counterparty, setCounterparty] = useState('Northstar Legal & Compliance');
  const [customText, setCustomText] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    size: string;
    pages?: number;
    formatLabel?: string;
  } | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [processingStage, setProcessingStage] = useState(-1);
  const [isDragging, setIsDragging] = useState(false);

  const activeRuleCount = regulations.filter((r) => r.status === 'Active').length;
  const isProcessing = processingStage >= 0;
  const canRunUpload = mode === 'upload' && customText.trim().length > 0 && !isReadingFile;
  const canRunDraft = mode === 'draft' && prompt.trim().length > 0;

  const stages = [
    {
      label: 'Reading document sections',
      detail: 'Splitting text into individual clauses...',
    },
    {
      label: 'Matching against active rules',
      detail: `Checking ${activeRuleCount} active rule sets...`,
    },
    {
      label: 'Audit Agent review',
      detail: 'Finding violations and writing clear reasons...',
    },
    {
      label: 'Preparing suggested fixes',
      detail: 'Creating editable rewrites for your approval...',
    },
  ];

  const readFile = async (file: File) => {
    setFileError(null);
    setIsReadingFile(true);
    setUploadedFile({
      name: file.name,
      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
    });

    if (!docTitle || docTitle === 'Partner AI & Data Processing Addendum') {
      setDocTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }

    try {
      const parsed = await extractTextFromUploadedFile(file);
      setCustomText(parsed.text);
      setUploadedFile({
        name: file.name,
        size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        pages: parsed.pageCount,
        formatLabel: parsed.formatLabel,
      });
    } catch (err) {
      setFileError(
        err instanceof Error
          ? err.message
          : `Could not read "${file.name}". Please paste the document text below.`
      );
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await readFile(file);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;
    const file = e.dataTransfer.files?.[0];
    if (file) await readFile(file);
  };

  const startPipeline = async (type: 'preset' | 'custom') => {
    setApiError(null);
    setProcessingStage(0);

    const progressTimer = window.setInterval(() => {
      setProcessingStage((prev) => {
        if (prev < 0) return prev;
        return Math.min(stages.length - 1, prev + 1);
      });
    }, 900);

    try {
      const errorMsg =
        type === 'custom' && customText.trim()
          ? await onAnalyzeCustomDocument({
              title: docTitle,
              counterparty,
              rawText: customText,
            })
          : await onDraftWithAI(prompt);

      if (errorMsg) {
        setApiError(errorMsg);
      }
    } finally {
      window.clearInterval(progressTimer);
      setProcessingStage(-1);
    }
  };

  useEffect(() => {
    setApiError(null);
  }, [mode]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          New Proposal or Document Check
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Let the AI draft a policy from your prompt, or upload/paste your own document for the Audit Agent to check clause by clause.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid sm:grid-cols-2 gap-3 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => setMode('draft')}
          className={`py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
            mode === 'draft'
              ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Bot className="h-4 w-4" />
          Draft with Worker Agent
        </button>
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => setMode('upload')}
          className={`py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
            mode === 'upload'
              ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Upload className="h-4 w-4" />
          Upload or Paste Document
        </button>
      </div>

      {/* Input Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl p-6 space-y-5 shadow-sm">
        {mode === 'draft' ? (
          <>
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                What should the AI draft and check?
              </label>
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                'Employee Remote Work & AI Tool Policy (2026)',
                'CloudVault Enterprise SaaS DPA (GDPR + SOC 2)',
                'Clinical AI Triage BAA (HIPAA)',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setPrompt(
                      `Draft a comprehensive ${preset} with full employee privacy notices, ZDR AI rules, and security SLAs.`
                    )
                  }
                  className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 bg-slate-50 dark:bg-slate-950 transition cursor-pointer"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Document Title
                </label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Department / Counterparty
                </label>
                <input
                  type="text"
                  value={counterparty}
                  onChange={(e) => setCounterparty(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isReadingFile && !isProcessing) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-wrap items-center justify-between gap-3 border-2 border-dashed rounded-2xl p-4 sm:p-5 transition ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-500/10 ring-4 ring-indigo-500/10'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="h-6 w-6 text-indigo-500 shrink-0" />
                <div>
                  <div className="font-semibold text-sm">
                    {isReadingFile
                      ? `Reading ${uploadedFile?.name || 'document'}...`
                      : uploadedFile
                      ? `${uploadedFile.name} (${uploadedFile.size}${
                          uploadedFile.pages ? ` · ${uploadedFile.pages}p` : ''
                        })`
                      : 'Drag and drop a file here, or choose one'}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {fileError ? (
                      <span className="inline-flex items-start gap-1 text-rose-500 font-medium">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-px" />
                        {fileError}
                      </span>
                    ) : (
                      'PDF, DOC, DOCX, RTF, ODT, TXT, MD, CSV, HTML, JSON, and other text or office files.'
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCustomText(SAMPLE_PASTE_DOC)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Load Sample Clauses
                </button>
                <label className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer">
                  {isReadingFile ? 'Reading...' : 'Choose File'}
                  <input
                    type="file"
                    disabled={isReadingFile}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label htmlFor="proposal-raw-text" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Paste Document Text (Each Line Evaluated Against Active Rules)
                </label>
                {customText.trim() && (
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {customText.trim().length.toLocaleString()} characters
                  </span>
                )}
              </div>
              <textarea
                id="proposal-raw-text"
                rows={6}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Paste contract or policy clauses here..."
                className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {!customText.trim() && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Add document text to continue, or use “Load Sample Clauses” to try it.
                </p>
              )}
            </div>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2.5"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{apiError}</span>
          </div>
        )}

        {/* Animated Multi-Stage Processing Pipeline */}
        {isProcessing ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.05] p-5 space-y-3 animate-fadeIn"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-mono font-bold text-indigo-500 uppercase">
                Checking Document Against Active Rules...
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {Math.min(100, Math.round((processingStage / stages.length) * 100))}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-indigo-500/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((processingStage / stages.length) * 100))}%` }}
              />
            </div>
            {stages.map((st, idx) => {
              const done = idx < processingStage;
              const active = idx === processingStage;
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : active ? (
                      <RefreshCw className="h-4 w-4 text-indigo-400 animate-spin" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-slate-400 dark:border-slate-600 inline-block" />
                    )}
                    <span
                      className={done || active ? 'font-semibold' : 'text-slate-400'}
                    >
                      {st.label}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 hidden sm:inline">
                    {done ? 'Done' : active ? st.detail : 'Queued'}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-3">
            {mode === 'upload' ? (
              <button
                type="button"
                disabled={!canRunUpload}
                onClick={() => startPipeline('custom')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
              >
                <Sparkles className="h-4 w-4" />
                Check Document Against Active Rules
              </button>
            ) : (
              <button
                type="button"
                disabled={!canRunDraft}
                onClick={() => startPipeline('preset')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
              >
                <Sparkles className="h-4 w-4" />
                Draft &amp; Check with Audit Agent
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
