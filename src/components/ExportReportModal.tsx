import { useEffect, useState } from 'react';
import { Award, Download, X } from 'lucide-react';
import { ProposalDocument, ViolationItem } from '../types/compliance';

interface ExportReportModalProps {
  report: {
    id: string;
    title: string;
    score: number;
    hash?: string;
  } | null;
  doc: ProposalDocument;
  violations: Record<string, ViolationItem>;
  onClose: () => void;
}

export function ExportReportModal({
  report,
  doc,
  violations,
  onClose,
}: ExportReportModalProps) {
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (report) setDownloaded(false);
  }, [report?.id]);

  if (!report) return null;

  const handleDownloadJson = () => {
    const payload = {
      platform: 'PolicyPilot Compliance Proof v2.4',
      proposalId: report.id,
      title: report.title,
      complianceScore: report.score,
      verificationHash: report.hash || '0x9f84c29a771b...e41b',
      timestamp: new Date().toISOString(),
      clausesAudited: doc.clauses.length,
      violationsSummary: Object.values(violations),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.id}-Compliance-Proof.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-4 animate-fadeIn"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-report-title"
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden animate-slideUp"
      >
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-emerald-500" />
            <span id="export-report-title" className="font-bold">
              Compliance Review Report
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report"
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06]">
            <div>
              <div className="text-xs font-mono text-emerald-500 uppercase">
                Verified Review Summary
              </div>
              <h3 className="text-lg font-bold mt-0.5">{report.title}</h3>
              <p className="text-xs font-mono text-slate-400 mt-1">
                Record ID: {report.hash || '0x9f84c29a771b402d88f1e41b'}
              </p>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-3xl font-extrabold text-emerald-500">
                {Math.round(report.score)}%
              </div>
              <div className="text-xs text-slate-400">Compliance Score</div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-400">
              Clause-by-Clause Review Summary
            </h4>
            {doc.clauses.map((c) => {
              const v = c.violationId ? violations[c.violationId] : null;
              const status =
                v?.status === 'edited'
                  ? 'Edited & Approved'
                  : v?.status === 'accepted'
                  ? 'Fixed'
                  : v?.status === 'rejected'
                  ? 'Kept Original'
                  : v
                  ? 'Needs Review'
                  : 'Passed';
              return (
                <div
                  key={c.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                >
                  <span className="font-semibold">{c.section}</span>
                  <span
                    className={`font-mono font-semibold ${
                      status === 'Needs Review'
                        ? 'text-rose-500'
                        : status === 'Kept Original'
                        ? 'text-slate-400'
                        : 'text-emerald-500'
                    }`}
                  >
                    {status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950">
          <span role="status" aria-live="polite" className="text-xs text-slate-400">
            {downloaded
              ? 'Report downloaded (.JSON)'
              : 'Ready to export'}
          </span>
          <div className="flex gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download Report (.JSON)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
