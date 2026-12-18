import { useState } from 'react';
import { FileCheck } from 'lucide-react';
import { PAST_PROPOSALS } from '../data/platformData';
import { PastProposalRow } from '../types/compliance';

interface AuditLogScreenProps {
  liveScore: number;
  currentProposalId: string;
  currentProposalTitle: string;
  onOpenReportModal: (row: {
    id: string;
    title: string;
    score: number;
    hash: string;
  }) => void;
}

export function AuditLogScreen({
  liveScore,
  currentProposalId,
  currentProposalTitle,
  onOpenReportModal,
}: AuditLogScreenProps) {
  const [frameworkFilter, setFrameworkFilter] = useState('ALL');

  const rows: PastProposalRow[] =
    currentProposalId !== PAST_PROPOSALS[0].id
      ? [
          {
            id: currentProposalId,
            title: currentProposalTitle,
            category: 'Custom Document',
            frameworks: ['GDPR', 'SOC 2', 'Internal'],
            score: Math.round(liveScore),
            status: liveScore >= 90 ? 'Approved' : 'Needs Review',
            updated: 'Just now',
            reviewer: 'Compliance Lead',
            hash: '0x8d21a4...c903',
          },
          ...PAST_PROPOSALS,
        ]
      : PAST_PROPOSALS;

  const filtered = rows.filter((item) =>
    frameworkFilter === 'ALL' ? true : item.frameworks.includes(frameworkFilter)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Document Audit History
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track past compliance reviews and download review reports for any document.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {['ALL', 'GDPR', 'SOC 2', 'HIPAA'].map((fw) => (
            <button
              key={fw}
              type="button"
              onClick={() => setFrameworkFilter(fw)}
              aria-pressed={frameworkFilter === fw}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                frameworkFilter === fw
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-indigo-500/40'
              }`}
            >
              {fw}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-3.5 px-4">Record ID</th>
                <th className="py-3.5 px-4">Document Title</th>
                <th className="py-3.5 px-4">Reviewer</th>
                <th className="py-3.5 px-4">Score</th>
                <th className="py-3.5 px-4 text-right">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 px-4 text-center">
                    <p className="text-sm font-semibold">No audit records for this framework</p>
                    <button
                      type="button"
                      onClick={() => setFrameworkFilter('ALL')}
                      className="mt-2 text-xs font-semibold text-indigo-500 hover:underline cursor-pointer"
                    >
                      Show all records
                    </button>
                  </td>
                </tr>
              )}
              {filtered.map((row, idx) => {
                const score = idx === 0 ? Math.round(liveScore) : row.score;
                return (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs text-indigo-500">
                      {row.hash}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold">{row.title}</div>
                      <div className="text-xs text-slate-400">
                        {row.id} · {row.updated}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-300">
                      {row.reviewer}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold tabular-nums">
                      <span
                        className={
                          score >= 90 ? 'text-emerald-500' : 'text-rose-500'
                        }
                      >
                        {score}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenReportModal({
                            id: row.id,
                            title: row.title,
                            score,
                            hash: row.hash,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20 transition cursor-pointer whitespace-nowrap"
                      >
                        <FileCheck className="h-3.5 w-3.5" />
                        View Report
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
