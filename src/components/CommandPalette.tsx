import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Command, CornerDownLeft, Search } from 'lucide-react';
import { AppScreen } from '../types/compliance';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (screen: AppScreen) => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  isAuthenticated: boolean;
  onLogout: () => void;
}

interface PaletteAction {
  id: string;
  label: string;
  hint: string;
  keywords: string;
  shortcut?: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onOpenSettings,
  onToggleTheme,
  isAuthenticated,
  onLogout,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const actions: PaletteAction[] = useMemo(
    () => [
      {
        id: 'home',
        label: 'Go to Start Page',
        hint: 'Landing',
        keywords: 'home start landing',
        run: () => onNavigate('landing'),
      },
      {
        id: 'st',
        label: 'Go to 3-Step Compliance Studio',
        hint: 'Build rules, add proposals, review rewrites',
        keywords: 'studio rules proposals rewrite compliance',
        run: () => onNavigate('studio'),
      },
      {
        id: 'ws',
        label: 'Go to Agent Workspace',
        hint: 'Review flagged clauses and redlines',
        keywords: 'workspace agent review redline document',
        run: () => onNavigate('workspace'),
      },
      {
        id: 'db',
        label: 'Go to Compliance Dashboard',
        hint: 'Trends, scores, and recent activity',
        keywords: 'dashboard overview analytics metrics',
        run: () => onNavigate('dashboard'),
      },
      {
        id: 'np',
        label: 'New Proposal or Upload Proposal',
        hint: 'Draft with AI or upload a document',
        keywords: 'new proposal upload draft document',
        run: () => onNavigate('new'),
      },
      {
        id: 'kb',
        label: 'Open Rule Library (Knowledge Base)',
        hint: 'Search and manage active rules',
        keywords: 'rules library knowledge base search policy',
        run: () => onNavigate('knowledge'),
      },
      {
        id: 'al',
        label: 'View Audit History',
        hint: 'Past reviews and downloadable reports',
        keywords: 'audit history reports log',
        run: () => onNavigate('audit'),
      },
      {
        id: 'settings',
        label: 'Open Settings',
        hint: 'Account, role preview, usage, and backend setup',
        keywords: 'settings account role usage backend api preferences',
        shortcut: '⌘ ,',
        run: onOpenSettings,
      },
      ...(isAuthenticated
        ? [
            {
              id: 'logout',
              label: 'Sign Out',
              hint: 'End your current session',
              keywords: 'logout sign out exit account session',
              run: onLogout,
            },
          ]
        : [
            {
              id: 'login',
              label: 'Sign In (Login)',
              hint: 'Open login screen or test demo roles',
              keywords: 'login sign in auth account reviewer admin',
              run: () => onNavigate('login'),
            },
            {
              id: 'register',
              label: 'Create Account (Register)',
              hint: 'Register a new reviewer account',
              keywords: 'register sign up create account reviewer',
              run: () => onNavigate('register'),
            },
          ]),
      {
        id: 'theme',
        label: 'Toggle Dark / Light Theme',
        hint: 'Switch the workspace appearance',
        keywords: 'theme dark light appearance mode color',
        run: onToggleTheme,
      },
    ],
    [isAuthenticated, onLogout, onNavigate, onOpenSettings, onToggleTheme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter((action) =>
      `${action.label} ${action.hint} ${action.keywords}`
        .toLowerCase()
        .includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(focusTimer);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filtered.length > 0) {
          setActiveIndex((prev) => (prev + 1) % filtered.length);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filtered.length > 0) {
          setActiveIndex(
            (prev) => (prev - 1 + filtered.length) % filtered.length
          );
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const action = filtered[activeIndex] ?? filtered[0];
        if (action) {
          action.run();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-start justify-center pt-[12vh] bg-slate-950/65 backdrop-blur-sm p-4 animate-fadeIn"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden animate-slideUp"
      >
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <Search className="h-4 w-4 text-indigo-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search screens, rules, and actions..."
            aria-label="Search commands"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-list"
            aria-activedescendant={
              filtered[activeIndex] ? `command-${filtered[activeIndex].id}` : undefined
            }
            className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none placeholder:text-slate-400"
          />
          <kbd className="hidden sm:inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
            ESC
          </kbd>
        </div>

        <div
          ref={listRef}
          id="command-palette-list"
          role="listbox"
          className="p-2 max-h-[min(420px,60vh)] overflow-y-auto space-y-1"
        >
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400">
                <Command className="h-4 w-4" />
              </div>
              <p className="text-sm font-semibold">No matching commands</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try “proposal”, “rules”, “audit”, or “theme”.
              </p>
            </div>
          ) : (
            filtered.map((act, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={act.id}
                  id={`command-${act.id}`}
                  data-index={idx}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    act.run();
                    onClose();
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold truncate">
                      {act.label}
                    </span>
                    <span
                      className={`block text-xs mt-0.5 truncate ${
                        active
                          ? 'text-indigo-100'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {act.hint}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    {act.shortcut && (
                      <kbd
                        className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-white/15 text-white'
                            : 'bg-slate-200/60 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {act.shortcut}
                      </kbd>
                    )}
                    <ArrowRight
                      className={`h-3.5 w-3.5 ${
                        active ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono">↑</kbd>
            <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono">↓</kbd>
            to move
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CornerDownLeft className="h-3 w-3" />
            to select
          </span>
          <span className="ml-auto hidden sm:inline">
            {filtered.length} command{filtered.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </div>
  );
}
