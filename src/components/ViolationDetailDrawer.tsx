import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  RotateCcw,
  Scale,
  X,
  XCircle,
} from 'lucide-react';
import { ProposalClause, ViolationItem } from '../types/compliance';

interface ViolationDetailDrawerProps {
  violation: ViolationItem | null;
  clause: ProposalClause | null | undefined;
  onClose: () => void;
  onAcceptFix: (violationId: string) => void;
  onEditFix: (violationId: string, editedText: string) => void;
  onRejectFix: (violationId: string, note?: string) => void;
  onRevertFix: (violationId: string) => void;
}

export function ViolationDetailDrawer({
  violation,
  clause,
  onClose,
  onAcceptFix,
  onEditFix,
  onRejectFix,
  onRevertFix,
}: ViolationDetailDrawerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState('');
  const [rejectNote, setRejectNote] = useState('');

  useEffect(() => {
    if (violation && clause) {
      setIsEditing(false);
      setEditDraft(
        violation.editedText || clause.fixedText || clause.text
      );
      setRejectNote(violation.decisionNote || '');
    }
  }, [violation?.id, clause?.id]);

  if (!violation || !clause) return null;

  return (
    <div
      className="fixed inset-0 z-[55] flex justify-end bg-slate-950/60 backdrop-blur-sm animate-fadeIn"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="violation-drawer-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#0F1524] text-slate-900 dark:text-slate-100 h-full border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between overflow-y-auto animate-slideInRight">
        <div className="p-4 sm:p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5 text-xs">
                <span
                  className={`font-bold uppercase ${
                    violation.severity === 'violation'
                      ? 'text-rose-500'
                      : 'text-amber-500'
                  }`}
                >
                  {violation.severity}
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  Confidence: <strong className="text-indigo-500">{violation.confidence}%</strong>
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">
                  Status: {violation.status}
                </span>
              </div>
              <h2 id="violation-drawer-title" className="text-lg sm:text-xl font-bold">{violation.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Section: {violation.section}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              aria-label="Close drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Matched Rule Card */}
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-indigo-500 dark:text-indigo-400 flex items-center gap-1.5">
                <Scale className="h-4 w-4" /> RULE BROKEN: {violation.regulation}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Matched Rule
              </span>
            </div>
            <blockquote className="text-xs sm:text-sm italic text-slate-700 dark:text-slate-200 pl-1 py-0.5 leading-relaxed">
              {violation.sourceSnippet}
            </blockquote>
          </div>

          {/* Plain-English Risk Explanation */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Why This Fails Compliance
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {violation.explanation}
            </p>
          </div>

          {/* Side-by-Side Diff & Inline Edit */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Suggested Fix <span className="hidden sm:inline">(Side-by-Side Comparison)</span>
              </h3>
              <span className="text-xs font-semibold text-emerald-500 tabular-nums">
                +{violation.scoreImpact} Score Boost
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {/* Original Offending Clause */}
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.05] p-3.5">
                <div className="text-[11px] font-mono font-bold text-rose-500 mb-2 flex items-center gap-1">
                  <XCircle className="h-3.5 w-3.5" /> ORIGINAL CLAUSE
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed line-through decoration-rose-500/60">
                  {clause.originalText || clause.text}
                </p>
              </div>

              {/* Suggested or Human-Edited Fix */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[11px] font-mono font-bold text-emerald-500 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                    {isEditing
                      ? 'CUSTOM HUMAN EDIT'
                      : violation.status === 'edited'
                      ? 'SAVED CUSTOM EDIT'
                      : 'AI-SUGGESTED REVISION'}
                  </div>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-500 hover:underline cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" /> Edit Text
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <textarea
                    rows={5}
                    aria-label="Edit replacement clause text"
                    value={editDraft}
                    onChange={(e) => setEditDraft(e.target.value)}
                    className="w-full p-2.5 rounded-lg text-xs sm:text-sm bg-white dark:bg-slate-950 border border-indigo-500/50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                ) : (
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                    {violation.status === 'edited' && violation.editedText
                      ? violation.editedText
                      : clause.fixedText}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Reviewer Note (Optional)
            </label>
            <input
              type="text"
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="Add rationale if rejecting or customizing..."
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 order-2 sm:order-1">
            <button
              type="button"
              onClick={() => onRejectFix(violation.id, rejectNote.trim() || undefined)}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Reject (Keep Original)
            </button>
            {violation.status !== 'open' && (
              <button
                type="button"
                onClick={() => onRevertFix(violation.id)}
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Revert
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end order-1 sm:order-2">
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancel Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (editDraft.trim()) {
                      onEditFix(violation.id, editDraft.trim());
                    }
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-500/25 transition cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Save Custom Edit (+{violation.scoreImpact} pts)
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onAcceptFix(violation.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-500/25 transition cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                Accept Fix & Re-Verify (+{violation.scoreImpact} pts)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
