import { Fragment, useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Layers,
  Moon,
  Pause,
  Play,
  Scale,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import { ComplianceGauge } from './MetricsPrimitives';
import { PolicyPilotLogo } from './PolicyPilotLogo';
import { PolicyPilotRobot3D } from './PolicyPilotRobot3D';
import { TeamAvatar } from './TeamAvatar';

import { AuthUser } from '../types/compliance';

interface LandingScreenProps {
  onEnterStudio: () => void;
  onEnterWorkspace: () => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onOpenDashboard: () => void;
  currentUser: AuthUser | null;
  darkMode: boolean;
  setDarkMode: (next: boolean) => void;
}

const WALKTHROUGH = [
  {
    who: 'Worker Agent',
    role: 'Drafts the policy',
    badge: 'POLICY DRAFT',
    tone: 'indigo',
    text: '“Employees may paste support tickets, code snippets, and salary sheets into free public AI chatbots.”',
    detail: 'Clause 3.2 · Public AI tool usage',
  },
  {
    who: 'Audit Agent',
    role: 'Checks every rule',
    badge: 'RULE VIOLATION',
    tone: 'rose',
    text: 'Flagged: Public AI chatbots may store prompts for training and expose private customer and employee data.',
    detail: 'SOC 2 CC6.1 · Confidentiality',
  },
  {
    who: 'Worker Agent',
    role: 'Writes a safer clause',
    badge: 'SUGGESTED FIX',
    tone: 'indigo',
    text: 'Require approved company AI tools that never store or train on data. Use AES-256 encryption for confidential records.',
    detail: 'Suggested rewrite for Clause 3.2',
  },
  {
    who: 'Audit Agent',
    role: 'Re-checks the rewrite',
    badge: 'READY TO APPROVE · 97/100',
    tone: 'emerald',
    text: 'All rules are satisfied across GDPR, SOC 2, and AI safety guidelines. Nothing changes until you approve it.',
    detail: 'Human approval required',
  },
] as const;

const COVERAGE = ['GDPR', 'SOC 2', 'HIPAA', 'EU AI Act', 'Internal Policy'];

const TEAM = [
  {
    name: 'Saad Hassan',
    role: 'Team Lead',
    tone: 'indigo',
    text: 'Leads project strategy, team coordination, and execution.',
  },
  {
    name: 'Areeba Saddique',
    role: 'Co-Lead, Frontend Developer & UI/UX Designer',
    tone: 'violet',
    text: 'Coordinates the team, develops and enhances the frontend, and leads UI/UX design.',
  },
  {
    name: 'Alina Ali',
    role: 'Backend & Technical Developer',
    tone: 'indigo',
    text: 'Develops backend systems, databases, and APIs.',
  },
  {
    name: 'Muntaha Bano',
    role: 'Backend & Technical Developer',
    tone: 'violet',
    text: 'Handles backend development, system integration, and API connectivity.',
  },
  {
    name: 'Muhammad Hassan',
    role: 'Frontend & Interactive UI Developer',
    tone: 'indigo',
    text: 'Builds interactive features and responsive interfaces.',
  },
  {
    name: 'Maryam Shaikh',
    role: 'Prototype dev, Research & Demo Lead',
    tone: 'violet',
    text: 'Manages research, documentation, presentations, and demos.',
  },
] as const;

export function LandingScreen({
  onEnterStudio,
  onEnterWorkspace,
  onOpenLogin,
  onOpenRegister,
  onOpenDashboard,
  currentUser,
  darkMode,
  setDarkMode,
}: LandingScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [email, setEmail] = useState('alex.rivera@policypilot.ai');
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const reduceMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (isPaused || reduceMotion) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % WALKTHROUGH.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
    if (targets.length === 0) return;
    const reduceMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window);
    if (reduceMotion) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    let delivered = false;
    const observer = new IntersectionObserver(
      (entries) => {
        delivered = true;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    targets.forEach((el) => observer.observe(el));
    // Safety net: never leave content hidden if the observer does not report.
    const fallback = window.setTimeout(() => {
      if (!delivered) targets.forEach((el) => el.classList.add('is-visible'));
    }, 1500);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  const activeStep = WALKTHROUGH[stepIndex];
  const toneRing =
    activeStep.tone === 'rose'
      ? 'border-rose-400/30 bg-rose-500/10 text-rose-300'
      : activeStep.tone === 'emerald'
      ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
      : 'border-indigo-400/30 bg-indigo-500/10 text-indigo-300';
  const toneGlow =
    activeStep.tone === 'rose'
      ? 'from-rose-500/25'
      : activeStep.tone === 'emerald'
      ? 'from-emerald-500/25'
      : 'from-indigo-500/25';

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#F6F7FB] text-slate-900 dark:bg-[#060913] dark:text-slate-100">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-56 -left-44 h-[560px] w-[560px] rounded-full bg-indigo-500/25 blur-[130px] animate-blob" />
        <div className="absolute top-1/4 -right-36 h-[520px] w-[520px] rounded-full bg-violet-600/20 blur-[130px] animate-blob-slow" />
        <div className="absolute bottom-0 left-1/3 h-[420px] w-[420px] rounded-full bg-cyan-400/10 blur-[120px] animate-blob animate-blob-slow" />
        <div className="hero-grid absolute inset-0 opacity-70" />
      </div>

      {/* Header */}
      <header className="relative z-20 border-b border-slate-200/60 dark:border-white/[0.06] bg-white/60 dark:bg-[#060913]/60 backdrop-blur-xl">
        <div className="max-w-7xl w-full mx-auto px-5 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3 cursor-pointer rounded-xl shrink-0"
            aria-label="PolicyPilot home"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center">
              <PolicyPilotLogo className="h-10 w-10 drop-shadow-[0_6px_14px_rgba(37,99,235,0.35)]" />
            </span>
            <span className="text-left leading-none">
              <span className="block text-xl font-extrabold tracking-tight">
                <span className="text-black dark:text-white">Policy</span>
                <span className="text-blue-600 dark:text-blue-400">Pilot</span>
              </span>
              <span className="mt-1 hidden sm:block text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                Compliance workspace
              </span>
            </span>
          </button>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-1 rounded-full border border-slate-200/70 dark:border-white/[0.07] bg-white/60 dark:bg-white/[0.03] p-1"
          >
            {[
              { href: '#walkthrough', label: 'How it works' },
              { href: '#features', label: 'Platform' },
              { href: '#about', label: 'About' },
              { href: '#coverage', label: 'Coverage' },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white transition"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] transition cursor-pointer"
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>
            {currentUser ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/15 transition cursor-pointer whitespace-nowrap"
              >
                Dashboard
                <span className="hidden lg:inline font-mono text-[10px] uppercase opacity-75">
                  ({currentUser.role})
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] hover:border-indigo-500/50 transition cursor-pointer whitespace-nowrap"
              >
                Sign in
              </button>
            )}
            <button
              type="button"
              onClick={onEnterStudio}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 transition cursor-pointer"
            >
              Try PolicyPilot
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="relative overflow-hidden max-w-7xl w-full mx-auto px-5 sm:px-6 pt-6 pb-12 lg:pt-9 lg:pb-14 grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="relative z-10 lg:col-span-7 lg:pt-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/25 bg-blue-500/[0.07] px-3.5 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500" />
              </span>
              Multi-agent compliance review
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500">·</span>
              <span className="hidden sm:inline font-mono text-[11px]">Human approval first</span>
            </div>

            <h1 className="mt-4">
              <span className="relative inline-flex items-baseline text-[3rem] leading-[0.9] sm:text-[5.25rem] xl:text-[6rem] font-black tracking-[-0.055em] drop-shadow-[0_16px_36px_rgba(37,99,235,0.25)]">
                <span className="bg-gradient-to-b from-black via-[#0A0F1E] to-[#111827] bg-clip-text text-transparent dark:from-white dark:via-slate-50 dark:to-slate-300">
                  Policy
                </span>
                <span className="wordmark-pilot">
                  Pilot
                </span>
                <span className="absolute -bottom-2.5 left-1 h-1.5 w-32 rounded-full bg-gradient-to-r from-blue-700 via-blue-500 to-sky-400 shadow-[0_0_20px_rgba(37,99,235,0.65)] sm:w-56 dark:from-blue-500 dark:via-sky-400 dark:to-cyan-300" />
              </span>
            </h1>

            <p className="mt-6 text-xl sm:text-[1.65rem] font-bold tracking-tight text-slate-900 dark:text-slate-100">
              AI-powered compliance,{' '}
              <span className="bg-gradient-to-r from-blue-700 via-blue-500 to-sky-500 bg-clip-text text-transparent dark:from-blue-300 dark:via-sky-300 dark:to-cyan-200">
                made simple.
              </span>
            </p>

            <p className="mt-1.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
              Smarter decisions · Stronger compliance
            </p>

            <p className="mt-3.5 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              PolicyPilot checks every clause against your rules, explains each
              risk in plain language, and suggests a safer rewrite. You stay in
              control. Nothing changes until you approve it.
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-6">
              <button
                type="button"
                onClick={onEnterStudio}
                className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl font-semibold text-white bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 bg-[length:200%_100%] bg-left hover:bg-right shadow-xl shadow-indigo-500/30 transition-all duration-500 cursor-pointer"
              >
                <Layers className="h-4 w-4" />
                Open 3-Step Studio
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                type="button"
                onClick={onEnterWorkspace}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl font-semibold border border-slate-300 dark:border-white/15 bg-white/70 dark:bg-white/[0.04] hover:border-indigo-500/50 dark:hover:border-indigo-400/50 hover:bg-white dark:hover:bg-white/[0.08] backdrop-blur transition cursor-pointer"
              >
                Open Agent Workspace
              </button>
            </div>

            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
              {[
                'No clause changes without approval',
                'Every flag cites the exact rule',
                'PDF, Word, and plain text',
              ].map((item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                Built for
              </span>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {COVERAGE.map((name) => (
                  <span
                    key={name}
                    className="rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-white/60 dark:bg-white/[0.03] px-2 py-1 sm:px-2.5 text-[10px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>

            {/* Hero multi-agent flow summary & key metrics */}
            <div className="mt-7 space-y-3">
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  {
                    step: '01',
                    title: 'Worker Agent',
                    desc: 'Breaks PDF, Word, or pasted drafts into individual clauses.',
                    icon: Bot,
                    accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10',
                  },
                  {
                    step: '02',
                    title: 'Audit Agent',
                    desc: 'Checks every clause against active rules with plain reasons.',
                    icon: ShieldCheck,
                    accent: 'text-sky-600 dark:text-sky-400 bg-sky-500/10',
                  },
                  {
                    step: '03',
                    title: 'Human Sign-Off',
                    desc: 'Accept, edit, or reject each rewrite before anything changes.',
                    icon: UserCheck,
                    accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
                  },
                ].map((item) => {
                  const CardIcon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/75 dark:bg-white/[0.03] p-4 backdrop-blur-sm transition hover:border-indigo-500/35"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${item.accent}`}
                        >
                          <CardIcon className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-[10px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
                          STEP {item.step}
                        </span>
                      </div>
                      <h3 className="mt-3 text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/65 dark:bg-white/[0.025] px-4 py-3 backdrop-blur-sm">
                {[
                  {
                    value: '~10s',
                    label: 'Automated review',
                  },
                  {
                    value: '100%',
                    label: 'Rule-cited flags',
                  },
                  {
                    value: '0',
                    label: 'Unapproved edits',
                  },
                ].map((stat, idx) => (
                  <div
                    key={stat.label}
                    className={
                      idx > 0
                        ? 'border-l border-slate-200/80 dark:border-white/[0.07] pl-3 sm:pl-4'
                        : ''
                    }
                  >
                    <div className="font-mono text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                      {stat.value}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Start card */}
          <div className="relative z-10 lg:col-span-5">
            {/* Interactive 3D PolicyPilot robot patrolling above the Start a review panel */}
            <div className="relative z-20 -mb-12 flex justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.34)_0%,rgba(56,189,248,0.16)_46%,transparent_72%)] blur-2xl sm:h-64 sm:w-96"
              />
              <PolicyPilotRobot3D className="relative z-10 h-60 w-full sm:h-[272px]" />
            </div>
            <div className="relative z-10">
              <div className="absolute -inset-px rounded-[28px] bg-gradient-to-br from-indigo-500/60 via-violet-500/20 to-cyan-400/40 opacity-70 blur-[1px]" />
              <div className="relative rounded-[27px] border border-white/60 dark:border-white/10 bg-white/90 dark:bg-[#0B1020]/90 backdrop-blur-2xl p-5 sm:p-7 shadow-2xl shadow-indigo-950/20">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Live workspace
                    </div>
                    <h2 className="mt-2 text-xl sm:text-2xl font-extrabold tracking-tight">
                      Start a review
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      Pick a starting point. No sign-up needed.
                    </p>
                  </div>
                  <div className="flex flex-col items-center rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-3 py-2.5">
                    <ComplianceGauge score={97} size={58} />
                    <span className="mt-1 text-[9px] font-mono uppercase tracking-wider text-slate-400">
                      Sample score
                    </span>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/80 dark:bg-white/[0.025] p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                        <FileCheck2 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold">
                          Employee Remote Work &amp; AI Policy
                        </div>
                        <div className="truncate font-mono text-[10px] text-slate-400">
                          PROP-2026-089 · 5 clauses
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-500">
                      3 open
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    {[
                      { value: '2', label: 'Violations' },
                      { value: '1', label: 'Warning' },
                      { value: '2', label: 'Passed' },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-lg bg-white dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.05] py-1.5"
                      >
                        <div className="font-mono text-sm font-bold tabular-nums">{s.value}</div>
                        <div className="text-[10px] text-slate-400">{s.label}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 space-y-3.5">
                  <div>
                    <label
                      htmlFor="landing-work-email"
                      className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                    >
                      Work email
                    </label>
                    <input
                      id="landing-work-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100/70 dark:bg-white/[0.03] px-3.5 py-2.5 text-xs">
                    <span className="truncate font-medium">
                      Acme Corp Legal &amp; InfoSec
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-emerald-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Ready
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onEnterStudio}
                    className="group w-full py-3.5 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Continue to 3-Step Studio
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  <button
                    type="button"
                    onClick={onEnterWorkspace}
                    className="w-full py-2.5 rounded-xl text-sm font-semibold border border-emerald-500/30 bg-emerald-500/[0.08] text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Go to Agent Workspace
                  </button>

                  {currentUser ? (
                    <p className="pt-1 text-center text-xs text-slate-500 dark:text-slate-400">
                      Signed in as{' '}
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {currentUser.fullName}
                      </span>{' '}
                      ({currentUser.role})
                    </p>
                  ) : (
                    <p className="pt-1 text-center text-xs text-slate-500 dark:text-slate-400">
                      Have an account?{' '}
                      <button
                        type="button"
                        onClick={onOpenLogin}
                        className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Sign in
                      </button>
                      {' · '}
                      <button
                        type="button"
                        onClick={onOpenRegister}
                        className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Create account
                      </button>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Walkthrough */}
        <section
          id="walkthrough"
          className="relative border-y border-slate-200/70 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.015] backdrop-blur-sm"
        >
          <div className="max-w-7xl w-full mx-auto px-5 sm:px-6 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 reveal">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                How it works
              </span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1]">
                From risky wording to audit-ready, in one review.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                Two agents work together. One drafts and rewrites. The other
                checks every clause against your active rules. You approve each
                change.
              </p>

              <div className="mt-8 space-y-2">
                {WALKTHROUGH.map((step, idx) => {
                  const active = idx === stepIndex;
                  return (
                    <button
                      key={step.badge}
                      type="button"
                      onClick={() => setStepIndex(idx)}
                      aria-pressed={active}
                      className={`w-full text-left rounded-2xl border p-3.5 flex items-center gap-3.5 transition cursor-pointer ${
                        active
                          ? 'border-indigo-500/40 bg-white dark:bg-white/[0.06] shadow-lg shadow-indigo-500/10'
                          : 'border-transparent hover:bg-white/60 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold transition ${
                          active
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                            : 'bg-slate-200/80 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold">
                          {step.who}
                        </span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                          {step.role}
                        </span>
                      </span>
                      {active && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-500 transition cursor-pointer"
                >
                  {isPaused ? (
                    <>
                      <Play className="h-3 w-3" /> Play walkthrough
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3" /> Pause walkthrough
                    </>
                  )}
                </button>
                <span className="font-mono text-[10px] text-slate-400">
                  Step {stepIndex + 1} of {WALKTHROUGH.length}
                </span>
              </div>
            </div>

            {/* Audit trace panel */}
            <div className="lg:col-span-7 lg:h-full reveal reveal-delay-1">
              <div className="relative rounded-[28px] border border-white/10 bg-[#080D1A] p-4 sm:p-6 shadow-2xl shadow-slate-950/40 overflow-hidden lg:h-full flex flex-col">
                <div
                  className={`pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-gradient-to-br ${toneGlow} to-transparent blur-3xl transition-all duration-500`}
                />
                <div className="audit-scan pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-indigo-400/[0.08] to-transparent" />
                <div className="relative flex items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                    <Cpu className="h-3.5 w-3.5 text-indigo-400" />
                    Live audit trace
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-300">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      Running
                    </span>
                  </div>
                </div>

                <div className="relative pt-4 flex flex-1 flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                      {activeStep.tone === 'indigo' ? (
                        <Bot className="h-4 w-4 text-indigo-400" />
                      ) : (
                        <Shield className="h-4 w-4 text-emerald-400" />
                      )}
                      {activeStep.who}
                      <span className="text-xs font-normal text-slate-500">
                        · {activeStep.role}
                      </span>
                    </span>
                    <span
                      className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold tracking-wide ${toneRing}`}
                    >
                      {activeStep.badge}
                    </span>
                  </div>

                  <div
                    key={stepIndex}
                    className="animate-slideUp rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 sm:p-7 min-h-[168px] flex flex-col justify-between gap-5"
                  >
                    <p className="text-lg sm:text-2xl leading-relaxed text-slate-100 font-medium tracking-tight">
                      {activeStep.text}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-white/[0.07]">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                        <FileCheck2 className="h-3.5 w-3.5 text-indigo-400" />
                        {activeStep.detail}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                        <UserCheck className="h-3.5 w-3.5" />
                        You approve every change
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-1.5">
                    {WALKTHROUGH.map((step, idx) => (
                      <button
                        key={step.badge}
                        type="button"
                        onClick={() => setStepIndex(idx)}
                        aria-label={`Show step ${idx + 1}: ${step.badge}`}
                        aria-pressed={stepIndex === idx}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          stepIndex === idx
                            ? 'w-8 bg-indigo-400'
                            : 'w-2 bg-white/15 hover:bg-white/30'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Live agent handoff + pipeline (keeps the panel full) */}
                  <div className="mt-auto pt-5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                            Agent handoff
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-indigo-300">
                            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-indigo-400" />
                            live
                          </span>
                        </div>
                        <div className="mt-3.5 flex items-center gap-1.5">
                          {[
                            {
                              label: 'Worker',
                              icon: Bot,
                              on: stepIndex === 0 || stepIndex === 2,
                            },
                            {
                              label: 'Audit',
                              icon: Shield,
                              on: stepIndex === 1 || stepIndex === 3,
                            },
                            {
                              label: 'You',
                              icon: UserCheck,
                              on: stepIndex === 3,
                            },
                          ].map((node, idx) => {
                            const NodeIcon = node.icon;
                            return (
                              <Fragment key={node.label}>
                                <div
                                  className={`flex flex-1 flex-col items-center gap-1.5 rounded-xl border px-2 py-2 transition-all duration-500 ${
                                    node.on
                                      ? 'border-indigo-400/40 bg-indigo-500/15 text-white shadow-lg shadow-indigo-500/10'
                                      : 'border-white/[0.06] bg-white/[0.02] text-slate-500'
                                  }`}
                                >
                                  <NodeIcon
                                    className={`h-4 w-4 ${
                                      node.on ? 'text-indigo-300' : ''
                                    }`}
                                  />
                                  <span className="font-mono text-[9px] uppercase tracking-wider">
                                    {node.label}
                                  </span>
                                </div>
                                {idx < 2 && (
                                  <span
                                    className={`h-px w-3 shrink-0 transition-colors duration-500 ${
                                      node.on ? 'bg-indigo-400/60' : 'bg-white/10'
                                    }`}
                                  />
                                )}
                              </Fragment>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                            Review pipeline
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-emerald-300">
                            {Math.round(
                              ((stepIndex + 1) / WALKTHROUGH.length) * 100
                            )}
                            %
                          </span>
                        </div>
                        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-400 to-emerald-400 transition-all duration-700"
                            style={{
                              width: `${
                                ((stepIndex + 1) / WALKTHROUGH.length) * 100
                              }%`,
                            }}
                          />
                        </div>
                        <div className="mt-3 flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-slate-500">
                          <span>Draft</span>
                          <span>Check</span>
                          <span>Rewrite</span>
                          <span>Approve</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="max-w-7xl w-full mx-auto px-5 sm:px-6 py-16 lg:py-24">
          <div className="max-w-2xl reveal">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
              Why teams trust it
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
              Clear answers. Safer documents. A clean audit trail.
            </h2>
          </div>

          <div className="mt-10 grid md:grid-cols-3 gap-5 reveal reveal-delay-1">
            {[
              {
                icon: Scale,
                title: 'Rule-grounded flags',
                text: 'Every issue shows the exact rule, the source passage, and a confidence score. No black-box answers.',
                accent: 'from-indigo-500 to-violet-500',
              },
              {
                icon: UserCheck,
                title: 'Human approval by default',
                text: 'Accept, edit, or reject each suggested fix. The original text stays safe until you decide.',
                accent: 'from-emerald-500 to-teal-500',
              },
              {
                icon: FileCheck2,
                title: 'Audit-ready output',
                text: 'Export the final document and a signed review report with clause-by-clause decisions.',
                accent: 'from-amber-500 to-orange-500',
              },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="group rounded-3xl border border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-white/[0.03] p-6 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10 hover:border-indigo-500/30 transition-all duration-300"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.accent} text-white shadow-lg shadow-indigo-500/20`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold tracking-tight">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {feature.text}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* About / Team */}
        <section
          id="about"
          className="relative border-y border-slate-200/70 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.015] backdrop-blur-sm"
        >
          <div className="max-w-7xl w-full mx-auto px-5 sm:px-6 py-16 lg:py-24">
            <div className="max-w-3xl reveal">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                About us
              </span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
                The team behind PolicyPilot.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                We are a student team building a faster, clearer way to check
                policies against rules. Meet the people who design, build, and
                present PolicyPilot.
              </p>
            </div>

            <div className="relative mt-10 reveal reveal-delay-1">
              <div className="relative z-10 grid auto-rows-fr sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {TEAM.map((member, index) => (
                  <article
                    key={member.name}
                    className="group relative flex h-full flex-col rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/85 dark:bg-[#0B1020]/85 backdrop-blur-sm p-5 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10 hover:border-indigo-500/30 transition-all duration-300"
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className="team-avatar-3d inline-flex shrink-0"
                        aria-hidden="true"
                      >
                        <span
                          className="team-avatar-float inline-flex"
                          style={{ animationDelay: `${index * 0.6}s` }}
                        >
                          <span
                            className={`team-avatar-tile avatar-tone-${member.tone} flex h-[60px] w-[60px] items-center justify-center rounded-[18px]`}
                          >
                            <span className="team-avatar-halo" />
                            <TeamAvatar
                              variant={index}
                              className="relative z-10 h-[58px] w-[58px]"
                            />
                            <span
                              className="team-avatar-shine"
                              style={{ animationDelay: `${index * 0.6}s` }}
                            />
                          </span>
                        </span>
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold tracking-tight">
                          {member.name}
                        </h3>
                        <p className="mt-1 text-xs font-medium leading-snug text-indigo-600 dark:text-indigo-300">
                          {member.role}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-[13.5px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      {member.text}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            <div className="mt-10 flex items-center justify-center gap-3 text-center">
              <span className="hidden h-px w-10 bg-gradient-to-r from-transparent to-indigo-400/70 sm:block dark:to-indigo-300/60" />
              <p className="text-sm sm:text-[15px] font-semibold tracking-tight text-slate-600 dark:text-slate-300">
                United by innovation, driven by collaboration — building
                smarter compliance together.
              </p>
              <span className="hidden h-px w-10 bg-gradient-to-l from-transparent to-indigo-400/70 sm:block dark:to-indigo-300/60" />
            </div>
          </div>
        </section>

        {/* Coverage + final CTA */}
        <section id="coverage" className="max-w-7xl w-full mx-auto px-5 sm:px-6 pb-16">
          <div className="reveal relative overflow-hidden rounded-[32px] border border-indigo-500/20 bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 px-6 py-10 sm:px-12 sm:py-14 text-white shadow-2xl shadow-indigo-500/25">
            <div className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 left-1/4 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
            <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold">
                  <Sparkles className="h-3 w-3" />
                  Start in under a minute
                </div>
                <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight">
                  Bring your next policy. Leave with a clean review.
                </h2>
                <p className="mt-3 text-sm sm:text-base text-indigo-100/85 leading-relaxed">
                  Add your rules, upload a document, and approve the fixes you
                  trust. The demo works right in your browser.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {COVERAGE.map((name) => (
                    <span
                      key={name}
                      className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-50"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onEnterStudio}
                  className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-700 shadow-xl hover:bg-indigo-50 transition cursor-pointer"
                >
                  Open 3-Step Studio
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                </button>
                <button
                  type="button"
                  onClick={onEnterWorkspace}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition cursor-pointer"
                >
                  Open Agent Workspace
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-200/60 dark:border-white/[0.06]">
        <div className="max-w-7xl w-full mx-auto px-5 sm:px-6 py-6 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-indigo-500" />
            PolicyPilot · Clear AI compliance and proposal review
          </span>
          <span className="inline-flex items-center gap-2">
            Press
            <kbd className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px]">
              Ctrl K
            </kbd>
            inside the app to jump anywhere
          </span>
          <a
            href="#about"
            className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Meet the team
          </a>
        </div>
      </footer>
    </div>
  );
}
