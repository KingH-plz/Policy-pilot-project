import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  FileCheck2,
  Info,
  Layers,
  Mail,
  Moon,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  Volume2,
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
  onOpenThemes: () => void;
  audioGuideEnabled: boolean;
  onToggleAudioGuide: () => void;
  activeSchemeName: string;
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

const TEAM_FILTERS = [
  { id: 'all', label: 'All Members' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'frontend', label: 'Frontend & UI' },
  { id: 'backend', label: 'Backend & APIs' },
  { id: 'research', label: 'Research & Demo' },
] as const;

type TeamFilterId = (typeof TEAM_FILTERS)[number]['id'];

const TEAM = [
  {
    name: 'Saad Hassan',
    role: 'Team Lead',
    category: 'leadership',
    tone: 'indigo',
    badge: 'Lead',
    accentGradient: 'from-indigo-500 via-blue-500 to-cyan-400',
    specialty: 'Strategy & Execution',
    emailAddress: 'saad.hassan@policypilot.ai',
    text: 'Leads project strategy, team coordination, milestone delivery, and end-to-end execution across PolicyPilot.',
    tags: ['Leadership', 'Architecture', 'Pitch'],
    note: 'Available for hackathon demos, product partnerships, and roadmap discussions.',
    linkedin: 'https://www.linkedin.com/search/results/people/?keywords=Saad%20Hassan',
    gmail: 'mailto:saad.hassan@policypilot.ai?subject=PolicyPilot%20Inquiry',
    whatsapp: 'https://wa.me/923000000001?text=Hi%20Saad%2C%20I%20saw%20PolicyPilot!',
  },
  {
    name: 'Areeba Saddique',
    role: 'Co-Lead, Frontend Developer & UI/UX Designer',
    category: 'leadership',
    secondaryCategory: 'frontend',
    tone: 'violet',
    badge: 'Co-Lead',
    accentGradient: 'from-violet-500 via-fuchsia-500 to-pink-400',
    specialty: 'Product Design & Frontend',
    emailAddress: 'areeba.saddique@policypilot.ai',
    text: 'Coordinates cross-team sprints, crafts the core frontend experience, and shapes PolicyPilot’s modern visual system.',
    tags: ['UI/UX', 'React', 'Design Systems'],
    note: 'Connect for design feedback, frontend collaboration, and user experience walkthroughs.',
    linkedin: 'https://www.linkedin.com/search/results/people/?keywords=Areeba%20Saddique',
    gmail: 'mailto:areeba.saddique@policypilot.ai?subject=PolicyPilot%20Inquiry',
    whatsapp: 'https://wa.me/923000000002?text=Hi%20Areeba%2C%20I%20saw%20PolicyPilot!',
  },
  {
    name: 'Alina Ali',
    role: 'Backend & Technical Developer',
    category: 'backend',
    tone: 'indigo',
    badge: 'Backend',
    accentGradient: 'from-sky-500 via-blue-600 to-indigo-500',
    specialty: 'APIs & Data Layer',
    emailAddress: 'alina.ali@policypilot.ai',
    text: 'Architects backend services, structured compliance schemas, authentication workflows, and reliable REST API endpoints.',
    tags: ['Node.js', 'APIs', 'Security'],
    note: 'Reach out regarding API architecture, security rules, and technical integration.',
    linkedin: 'https://www.linkedin.com/search/results/people/?keywords=Alina%20Ali',
    gmail: 'mailto:alina.ali@policypilot.ai?subject=PolicyPilot%20Inquiry',
    whatsapp: 'https://wa.me/923000000003?text=Hi%20Alina%2C%20I%20saw%20PolicyPilot!',
  },
  {
    name: 'Muntaha Bano',
    role: 'Backend & Technical Developer',
    category: 'backend',
    tone: 'violet',
    badge: 'Backend',
    accentGradient: 'from-emerald-500 via-teal-500 to-cyan-400',
    specialty: 'Systems Integration',
    emailAddress: 'muntaha.bano@policypilot.ai',
    text: 'Builds server-side integrations, live AI pipeline connectivity, and seamless communication between UI and audit engines.',
    tags: ['Integration', 'AI Agents', 'Backend'],
    note: 'Open to discussing backend workflows, live AI evaluation, and deployment pipelines.',
    linkedin: 'https://www.linkedin.com/search/results/people/?keywords=Muntaha%20Bano',
    gmail: 'mailto:muntaha.bano@policypilot.ai?subject=PolicyPilot%20Inquiry',
    whatsapp: 'https://wa.me/923000000004?text=Hi%20Muntaha%2C%20I%20saw%20PolicyPilot!',
  },
  {
    name: 'Muhammad Hassan',
    role: 'Frontend & Interactive UI Developer',
    category: 'frontend',
    tone: 'indigo',
    badge: 'Frontend',
    accentGradient: 'from-amber-400 via-orange-500 to-rose-500',
    specialty: 'Interactive Interfaces',
    emailAddress: 'muhammad.hassan@policypilot.ai',
    text: 'Engineers responsive layouts, smooth micro-interactions, real-time previews, and intuitive user flows across every device.',
    tags: ['TypeScript', 'Motion', 'Responsive'],
    note: 'Get in touch for interactive UI engineering, performance tips, and live demos.',
    linkedin: 'https://www.linkedin.com/search/results/people/?keywords=Muhammad%20Hassan',
    gmail: 'mailto:muhammad.hassan@policypilot.ai?subject=PolicyPilot%20Inquiry',
    whatsapp: 'https://wa.me/923000000005?text=Hi%20Muhammad%2C%20I%20saw%20PolicyPilot!',
  },
  {
    name: 'Maryam Shaikh',
    role: 'Prototype Dev, Research & Demo Lead',
    category: 'research',
    tone: 'violet',
    badge: 'Research',
    accentGradient: 'from-rose-500 via-pink-500 to-violet-500',
    specialty: 'Research & Storytelling',
    emailAddress: 'maryam.shaikh@policypilot.ai',
    text: 'Drives compliance research, benchmark case studies, documentation, slide decks, and live hackathon video presentations.',
    tags: ['Research', 'Prototyping', 'Demo Lead'],
    note: 'Connect for project documentation, regulatory datasets, and presentation requests.',
    linkedin: 'https://www.linkedin.com/search/results/people/?keywords=Maryam%20Shaikh',
    gmail: 'mailto:maryam.shaikh@policypilot.ai?subject=PolicyPilot%20Inquiry',
    whatsapp: 'https://wa.me/923000000006?text=Hi%20Maryam%2C%20I%20saw%20PolicyPilot!',
  },
] as const;

function LinkedInBrandIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19ZM8.34 10.12H5.67V18.33H8.34V10.12ZM7 5.95A1.55 1.55 0 1 0 7 9.05A1.55 1.55 0 1 0 7 5.95ZM18.33 13.48C18.33 10.97 16.99 9.81 15.2 9.81C13.76 9.81 13.11 10.6 12.75 11.16V10.12H10.09C10.13 10.89 10.09 18.33 10.09 18.33H12.75V13.75C12.75 13.5 12.77 13.26 12.84 13.08C13.04 12.59 13.49 12.08 14.26 12.08C15.26 12.08 15.66 12.84 15.66 13.96V18.33H18.33V13.48Z" />
    </svg>
  );
}

function GmailBrandIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4ZM20 8L12 13L4 8V6L12 11L20 6V8Z" />
    </svg>
  );
}

function WhatsAppBrandIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.98 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67ZM8.53 7.33C8.37 7.33 8.1 7.39 7.87 7.64C7.65 7.89 7 8.5 7 9.71C7 10.93 7.89 12.1 8 12.27C8.14 12.44 9.76 14.94 12.25 16C12.84 16.27 13.3 16.42 13.66 16.53C14.25 16.72 14.79 16.69 15.22 16.63C15.7 16.56 16.68 16.03 16.89 15.45C17.1 14.87 17.1 14.38 17.04 14.27C16.97 14.17 16.81 14.11 16.56 14C16.31 13.86 15.09 13.26 14.87 13.18C14.64 13.1 14.48 13.06 14.31 13.3C14.15 13.55 13.67 14.11 13.53 14.27C13.38 14.44 13.24 14.46 13 14.34C12.74 14.21 11.94 13.95 11 13.11C10.26 12.45 9.77 11.64 9.62 11.39C9.48 11.15 9.61 11 9.73 10.89C9.84 10.78 10 10.6 10.1 10.45C10.23 10.31 10.27 10.2 10.35 10.04C10.43 9.87 10.39 9.73 10.33 9.61C10.27 9.5 9.77 8.26 9.56 7.77C9.36 7.29 9.16 7.35 9 7.34C8.86 7.34 8.7 7.33 8.53 7.33Z" />
    </svg>
  );
}

export function LandingScreen({
  onEnterStudio,
  onEnterWorkspace,
  onOpenLogin,
  onOpenRegister,
  onOpenDashboard,
  onOpenThemes,
  audioGuideEnabled,
  onToggleAudioGuide,
  activeSchemeName,
  currentUser,
  darkMode,
  setDarkMode,
}: LandingScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [email, setEmail] = useState('alex.rivera@policypilot.ai');
  const [isPaused, setIsPaused] = useState(false);
  const [flippedTeamIndex, setFlippedTeamIndex] = useState<number | null>(null);
  const [teamFilter, setTeamFilter] = useState<TeamFilterId>('all');
  const [copiedEmailIdx, setCopiedEmailIdx] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const trustRafRef = useRef<number | null>(null);
  const cardRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (trustRafRef.current !== null) window.cancelAnimationFrame(trustRafRef.current);
      if (cardRafRef.current !== null) window.cancelAnimationFrame(cardRafRef.current);
    };
  }, []);

  const handleTrustMouseMove = useCallback((e: MouseEvent<HTMLElement>) => {
    const target = e.currentTarget;
    const { clientX, clientY } = e;
    if (trustRafRef.current !== null) window.cancelAnimationFrame(trustRafRef.current);
    trustRafRef.current = window.requestAnimationFrame(() => {
      trustRafRef.current = null;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--trust-mx', `${clientX - rect.left}px`);
      target.style.setProperty('--trust-my', `${clientY - rect.top}px`);
    });
  }, []);

  const handleTeamCardMouseMove = useCallback((e: MouseEvent<HTMLElement>) => {
    const target = e.currentTarget;
    const { clientX, clientY } = e;
    if (cardRafRef.current !== null) window.cancelAnimationFrame(cardRafRef.current);
    cardRafRef.current = window.requestAnimationFrame(() => {
      cardRafRef.current = null;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--card-mx', `${clientX - rect.left}px`);
      target.style.setProperty('--card-my', `${clientY - rect.top}px`);
    });
  }, []);

  const handleCopyMemberEmail = useCallback(async (emailAddr: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(emailAddr);
      setCopiedEmailIdx(idx);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(
        () => setCopiedEmailIdx((cur) => (cur === idx ? null : cur)),
        1800
      );
    } catch {
      setCopiedEmailIdx(null);
    }
  }, []);

  const filteredTeam = useMemo(
    () =>
      TEAM.map((member, originalIndex) => ({ member, originalIndex })).filter(
        ({ member }) => {
          if (teamFilter === 'all') return true;
          if (member.category === teamFilter) return true;
          return 'secondaryCategory' in member && member.secondaryCategory === teamFilter;
        }
      ),
    [teamFilter]
  );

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
    <div className="min-h-screen relative overflow-hidden pp-app-bg text-slate-900 dark:text-slate-100">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="opacity-45 dark:opacity-100">
          <div className="absolute -top-56 -left-44 h-[560px] w-[560px] rounded-full bg-indigo-500/25 blur-[130px] animate-blob" />
          <div className="absolute top-1/4 -right-36 h-[520px] w-[520px] rounded-full bg-violet-600/20 blur-[130px] animate-blob-slow" />
          <div className="absolute bottom-0 left-1/3 h-[420px] w-[420px] rounded-full bg-cyan-400/10 blur-[120px] animate-blob-slow" />
        </div>
        <div className="hero-grid absolute inset-0 opacity-75 dark:opacity-70" />
      </div>

      {/* Header */}
      <header className="relative z-20 border-b border-slate-200/60 dark:border-white/[0.06] bg-white/60 dark:bg-slate-950/45 backdrop-blur-xl">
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
            <button
              type="button"
              onClick={onOpenThemes}
              data-robot-tip="Color Schemes — choose from 10 custom themes with distinct background colors."
              aria-label="Open color scheme settings"
              title={`Color scheme: ${activeSchemeName} — click to switch`}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] hover:border-indigo-500/50 text-indigo-600 dark:text-indigo-300 transition cursor-pointer"
            >
              <Palette className="h-4 w-4" />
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

        {/* Features — Interactive Color Hover Effect (6 Cards + Continuous Department Strip) */}
        <section
          id="features"
          onMouseMove={handleTrustMouseMove}
          className="trust-section-interactive border-y border-slate-200/70 dark:border-white/[0.06] bg-white/40 dark:bg-white/[0.015] hover:border-indigo-500/35"
        >
          <div className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-6 py-14 lg:py-20">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 reveal">
              <div className="max-w-2xl">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                  Why teams trust PolicyPilot
                </span>
                <h2 className="mt-2.5 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  Clear answers. Safer documents. A clean audit trail.
                </h2>
              </div>

              {/* Balanced Right-Side Trust Metrics */}
              <div className="grid grid-cols-3 gap-3 shrink-0">
                {[
                  { value: '100%', label: 'Rule-cited' },
                  { value: 'PDF/DOC', label: 'Same format' },
                  { value: 'Human', label: 'Final sign-off' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-slate-200/85 dark:border-white/[0.09] bg-white/85 dark:bg-[#0B1020]/80 px-4 py-3 text-center shadow-sm"
                  >
                    <div className="text-base sm:text-lg font-extrabold tracking-tight text-indigo-600 dark:text-indigo-300 leading-none">
                      {stat.value}
                    </div>
                    <div className="mt-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-9 grid sm:grid-cols-2 lg:grid-cols-3 gap-5 reveal reveal-delay-1">
              {[
                {
                  icon: Scale,
                  tag: '01 · Evidence',
                  title: 'Rule-grounded flags',
                  text: 'Every issue shows the exact rule, the source passage, and a confidence score. No black-box answers.',
                  proof: 'Clause-level citations',
                  accent: 'from-indigo-500 to-violet-500',
                  hoverBorder: 'hover:border-indigo-500/60',
                  hoverBg: 'hover:bg-gradient-to-br hover:from-indigo-500/[0.09] hover:to-violet-500/[0.04]',
                  hoverShadow: 'hover:shadow-indigo-500/25',
                  topBar: 'from-indigo-500 via-violet-500 to-cyan-400',
                },
                {
                  icon: UserCheck,
                  tag: '02 · Control',
                  title: 'Human approval by default',
                  text: 'Accept, edit, or reject each suggested fix. The original text stays safe until you decide.',
                  proof: 'Non-destructive reviews',
                  accent: 'from-emerald-500 to-teal-500',
                  hoverBorder: 'hover:border-emerald-500/60',
                  hoverBg: 'hover:bg-gradient-to-br hover:from-emerald-500/[0.10] hover:to-teal-500/[0.04]',
                  hoverShadow: 'hover:shadow-emerald-500/25',
                  topBar: 'from-emerald-500 via-teal-400 to-cyan-400',
                },
                {
                  icon: FileCheck2,
                  tag: '03 · Audit',
                  title: 'Audit-ready output',
                  text: 'Export the final document in its original format and a signed review report with clause-by-clause decisions.',
                  proof: 'Exportable proof trail',
                  accent: 'from-amber-500 to-orange-500',
                  hoverBorder: 'hover:border-amber-500/60',
                  hoverBg: 'hover:bg-gradient-to-br hover:from-amber-500/[0.10] hover:to-orange-500/[0.04]',
                  hoverShadow: 'hover:shadow-amber-500/25',
                  topBar: 'from-amber-400 via-orange-500 to-rose-500',
                },
                {
                  icon: Bot,
                  tag: '04 · Agents',
                  title: 'Custom AI compliance agents',
                  text: 'Describe any policy condition in plain English to spin up a dedicated checking agent in seconds—no code required.',
                  proof: 'Plain-English setup',
                  accent: 'from-sky-500 to-blue-600',
                  hoverBorder: 'hover:border-sky-500/60',
                  hoverBg: 'hover:bg-gradient-to-br hover:from-sky-500/[0.10] hover:to-blue-500/[0.04]',
                  hoverShadow: 'hover:shadow-sky-500/25',
                  topBar: 'from-sky-400 via-blue-500 to-indigo-500',
                },
                {
                  icon: Layers,
                  tag: '05 · Formats',
                  title: 'Same-format document edits',
                  text: 'Inspect uploaded PDFs, DOCX, and text files in their original layout, apply edits, and download in the exact same format.',
                  proof: 'Native PDF & DOCX export',
                  accent: 'from-rose-500 to-fuchsia-600',
                  hoverBorder: 'hover:border-rose-500/60',
                  hoverBg: 'hover:bg-gradient-to-br hover:from-rose-500/[0.10] hover:to-fuchsia-500/[0.04]',
                  hoverShadow: 'hover:shadow-rose-500/25',
                  topBar: 'from-rose-400 via-pink-500 to-fuchsia-500',
                },
                {
                  icon: ShieldCheck,
                  tag: '06 · Privacy',
                  title: 'Role-based privacy controls',
                  text: 'Separate Reviewer and Admin permissions with protected server-side AI keys and traceable history for every approval.',
                  proof: 'Server-side key safety',
                  accent: 'from-cyan-500 to-indigo-600',
                  hoverBorder: 'hover:border-cyan-500/60',
                  hoverBg: 'hover:bg-gradient-to-br hover:from-cyan-500/[0.10] hover:to-indigo-500/[0.04]',
                  hoverShadow: 'hover:shadow-cyan-500/25',
                  topBar: 'from-cyan-400 via-teal-400 to-indigo-500',
                },
              ].map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    data-robot-tip={`${feature.title}: ${feature.text}`}
                    className={`group relative overflow-hidden flex flex-col justify-between rounded-3xl border border-slate-200/80 dark:border-white/[0.09] bg-white/88 dark:bg-[#0B1020]/78 p-6 hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300 ${feature.hoverBorder} ${feature.hoverBg} ${feature.hoverShadow}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${feature.topBar} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
                    />
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.accent} text-white shadow-lg shadow-black/15 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500 group-hover:text-indigo-500 dark:group-hover:text-indigo-300 transition-colors">
                          {feature.tag}
                        </span>
                      </div>
                      <h3 className="mt-4 text-lg font-bold tracking-tight group-hover:text-indigo-700 dark:group-hover:text-white transition-colors">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors">
                        {feature.text}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-200/70 dark:border-white/[0.07] flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span>{feature.proof}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Continuously Moving Department Strip */}
            <div className="mt-10 pt-8 border-t border-slate-200/70 dark:border-white/[0.07] reveal reveal-delay-2">
              <div className="flex items-center justify-center gap-3 mb-5">
                <span className="h-px w-10 bg-gradient-to-r from-transparent to-indigo-400/70" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 text-center">
                  Trusted across every department
                </span>
                <span className="h-px w-10 bg-gradient-to-l from-transparent to-indigo-400/70" />
              </div>

              <div className="pp-marquee-viewport py-2">
                <div className="pp-marquee-track flex items-center">
                  {[0, 1].map((dupIndex) => (
                    <div
                      key={dupIndex}
                      aria-hidden={dupIndex === 1}
                      className="flex items-center gap-4 pr-4 shrink-0"
                    >
                      {[
                        { label: 'Finance', dot: 'bg-emerald-500' },
                        { label: 'HR', dot: 'bg-violet-500' },
                        { label: 'Legal', dot: 'bg-indigo-500' },
                        { label: 'Procurement', dot: 'bg-amber-500' },
                        { label: 'Security', dot: 'bg-rose-500' },
                        { label: 'IT & Cloud', dot: 'bg-sky-500' },
                        { label: 'Healthcare', dot: 'bg-teal-500' },
                        { label: 'Operations', dot: 'bg-orange-500' },
                        { label: 'Risk & Audit', dot: 'bg-cyan-500' },
                        { label: 'Data Privacy', dot: 'bg-fuchsia-500' },
                        { label: 'Vendor Management', dot: 'bg-blue-500' },
                        { label: 'Compliance Ops', dot: 'bg-indigo-400' },
                      ].map((dept) => (
                        <span
                          key={`${dupIndex}-${dept.label}`}
                          className="inline-flex items-center gap-2.5 rounded-full border border-slate-200/85 dark:border-white/[0.1] bg-white/85 dark:bg-[#0B1020]/80 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:border-indigo-400/60 hover:text-indigo-600 dark:hover:text-white transition whitespace-nowrap"
                        >
                          <span className={`h-2 w-2 rounded-full ${dept.dot}`} />
                          {dept.label}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About / Team — Interactive Executive Showcase with Spotlight 3D Flip Cards */}
        <section
          id="about"
          className="relative border-b border-slate-200/70 dark:border-white/[0.06] bg-white/45 dark:bg-white/[0.018] backdrop-blur-sm"
        >
          <div className="max-w-7xl w-full mx-auto px-5 sm:px-6 py-16 lg:py-24">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 reveal">
              <div className="max-w-2xl">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                  About the builders
                </span>
                <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
                  The team behind PolicyPilot.
                </h2>
                <p className="mt-3.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                  Six student builders crafting faster, verifiable compliance automation. Filter by discipline or click the <strong className="text-indigo-600 dark:text-indigo-300">info button (i)</strong> on any card to flip it and connect on LinkedIn, Gmail, or WhatsApp.
                </p>
              </div>

              {/* Compact Team Summary Stats */}
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {[
                  { value: '6', label: 'Builders' },
                  { value: '4', label: 'Disciplines' },
                  { value: 'Live', label: 'Available' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white/80 dark:bg-white/[0.04] px-4 py-2.5 text-center min-w-[88px] shadow-sm"
                  >
                    <div className="text-lg font-extrabold tracking-tight text-indigo-600 dark:text-indigo-300 leading-none">
                      {stat.value}
                    </div>
                    <div className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Role Filter Bar */}
            <div
              role="tablist"
              aria-label="Filter team members by role"
              className="mt-8 flex flex-wrap items-center gap-2 reveal"
            >
              {TEAM_FILTERS.map((filter) => {
                const active = teamFilter === filter.id;
                const count =
                  filter.id === 'all'
                    ? TEAM.length
                    : TEAM.filter(
                        (m) =>
                          m.category === filter.id ||
                          ('secondaryCategory' in m && m.secondaryCategory === filter.id)
                      ).length;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTeamFilter(filter.id);
                      setFlippedTeamIndex(null);
                    }}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      active
                        ? 'border-indigo-500 bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
                        : 'border-slate-200/90 dark:border-white/10 bg-white/75 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:border-indigo-400/60 hover:text-indigo-600 dark:hover:text-white'
                    }`}
                  >
                    <span>{filter.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative mt-9 reveal reveal-delay-1">
              <div className="relative z-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTeam.map(({ member, originalIndex }) => {
                  const isFlipped = flippedTeamIndex === originalIndex;
                  const copied = copiedEmailIdx === originalIndex;
                  return (
                    <div
                      key={member.name}
                      className="flip-card-scene h-[396px]"
                      data-robot-tip={`${member.name}, ${member.role}. ${member.text} Click the info icon to connect on LinkedIn, Gmail, or WhatsApp.`}
                    >
                      <div className={`flip-card-inner ${isFlipped ? 'is-flipped' : ''}`}>
                        {/* FRONT FACE — Executive Vertical Spotlight Card */}
                        <article
                          onMouseMove={handleTeamCardMouseMove}
                          className="flip-card-face team-card-spotlight group absolute inset-0 flex flex-col justify-between rounded-3xl border border-slate-200/85 dark:border-white/[0.1] bg-white/90 dark:bg-[#0B1020]/88 backdrop-blur-md p-6 shadow-sm hover:-translate-y-2 hover:shadow-2xl hover:shadow-indigo-500/20 hover:border-indigo-500/50 transition-all duration-300"
                        >
                          {/* Top Vibrant Gradient Accent Stripe */}
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${member.accentGradient} opacity-80 group-hover:opacity-100 transition-opacity`}
                          />

                          {/* Top Row: Role Badge + Corner Info Button */}
                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 dark:border-white/12 bg-slate-50/90 dark:bg-white/[0.05] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-300">
                              <span
                                className={`h-1.5 w-1.5 rounded-full bg-gradient-to-r ${member.accentGradient}`}
                              />
                              {member.badge}
                            </span>

                            <button
                              type="button"
                              onClick={() => setFlippedTeamIndex(originalIndex)}
                              aria-label={`Show contact links for ${member.name}`}
                              title="Flip card for LinkedIn, Gmail & WhatsApp"
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.07] text-slate-600 dark:text-slate-200 hover:border-indigo-500 hover:bg-indigo-600 hover:text-white hover:scale-110 shadow-sm transition cursor-pointer"
                            >
                              <Info className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Center Identity */}
                          <div className="relative z-10 flex flex-col items-center text-center my-auto py-3">
                            <div className="relative">
                              <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute -inset-2 rounded-[26px] bg-gradient-to-br ${member.accentGradient} opacity-0 blur-lg group-hover:opacity-35 transition-opacity duration-300`}
                              />
                              <span
                                className="team-avatar-3d relative inline-flex shrink-0"
                                aria-hidden="true"
                              >
                                <span
                                  className="team-avatar-float inline-flex"
                                  style={{ animationDelay: `${originalIndex * 0.55}s` }}
                                >
                                  <span
                                    className={`team-avatar-tile avatar-tone-${member.tone} flex h-[84px] w-[84px] items-center justify-center rounded-[24px]`}
                                  >
                                    <span className="team-avatar-halo" />
                                    <TeamAvatar
                                      variant={originalIndex}
                                      className="relative z-10 h-[78px] w-[78px]"
                                    />
                                    <span
                                      className="team-avatar-shine"
                                      style={{ animationDelay: `${originalIndex * 0.55}s` }}
                                    />
                                  </span>
                                </span>
                              </span>
                            </div>

                            <h3 className="mt-4 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-200 transition-colors">
                              {member.name}
                            </h3>
                            <p className="mt-1 text-xs font-semibold leading-snug text-indigo-600 dark:text-indigo-300 px-2">
                              {member.role}
                            </p>
                            <p className="mt-3 text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                              {member.text}
                            </p>
                          </div>

                          {/* Bottom Skills & Flip CTA */}
                          <div className="relative z-10 space-y-3 pt-3 border-t border-slate-200/75 dark:border-white/[0.08]">
                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                              {member.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md border border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => setFlippedTeamIndex(originalIndex)}
                              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500/[0.08] dark:bg-indigo-500/[0.14] hover:bg-indigo-600 hover:text-white py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300 transition cursor-pointer"
                            >
                              <span>Connect &amp; Contact</span>
                              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                            </button>
                          </div>
                        </article>

                        {/* BACK FACE — LinkedIn, Gmail, WhatsApp + Quick Email Copy */}
                        <article className="flip-card-face flip-card-back absolute inset-0 flex flex-col justify-between rounded-3xl border border-indigo-400/50 bg-gradient-to-br from-slate-950 via-[#0E172E] to-indigo-950 p-6 text-white shadow-2xl shadow-indigo-500/25 overflow-hidden">
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${member.accentGradient}`}
                          />
                          <div className="flex items-start justify-between gap-2 pt-1">
                            <div>
                              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-300">
                                {member.specialty}
                              </span>
                              <h3 className="mt-1 text-xl font-extrabold tracking-tight text-white">
                                {member.name}
                              </h3>
                              <p className="text-xs text-indigo-200/85 leading-snug">
                                {member.role}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setFlippedTeamIndex(null)}
                              aria-label={`Flip card back for ${member.name}`}
                              title="Flip back"
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 hover:rotate-[-30deg] transition cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                            <p className="text-xs leading-relaxed text-slate-200">
                              {member.note}
                            </p>
                          </div>

                          {/* 3 Branded Contact Logo Buttons + Copy Email */}
                          <div className="space-y-3">
                            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400 text-center">
                              Connect directly
                            </div>
                            <div className="grid grid-cols-3 gap-2.5">
                              <a
                                href={member.linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`LinkedIn for ${member.name}`}
                                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#0A66C2]/55 bg-[#0A66C2]/20 py-3.5 text-sky-100 hover:bg-[#0A66C2] hover:text-white hover:-translate-y-0.5 shadow-lg shadow-black/20 transition"
                              >
                                <LinkedInBrandIcon className="h-6 w-6" />
                                <span className="text-[11px] font-semibold">LinkedIn</span>
                              </a>
                              <a
                                href={member.gmail}
                                aria-label={`Email ${member.name} via Gmail`}
                                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#EA4335]/55 bg-[#EA4335]/20 py-3.5 text-rose-100 hover:bg-[#EA4335] hover:text-white hover:-translate-y-0.5 shadow-lg shadow-black/20 transition"
                              >
                                <GmailBrandIcon className="h-6 w-6" />
                                <span className="text-[11px] font-semibold">Gmail</span>
                              </a>
                              <a
                                href={member.whatsapp}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`WhatsApp ${member.name}`}
                                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#25D366]/55 bg-[#25D366]/20 py-3.5 text-emerald-100 hover:bg-[#25D366] hover:text-slate-950 hover:-translate-y-0.5 shadow-lg shadow-black/20 transition"
                              >
                                <WhatsAppBrandIcon className="h-6 w-6" />
                                <span className="text-[11px] font-semibold">WhatsApp</span>
                              </a>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleCopyMemberEmail(member.emailAddress, originalIndex)}
                              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] py-2 text-[11px] font-mono text-slate-200 transition cursor-pointer"
                            >
                              {copied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  <span className="text-emerald-300">Email copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5 text-indigo-300" />
                                  <span className="truncate">{member.emailAddress}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </article>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-12 flex items-center justify-center gap-3 text-center">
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
        <section id="coverage" className="max-w-7xl w-full mx-auto px-5 sm:px-6 py-16">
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
                  trust. Download edited files in their original format instantly.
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

      {/* Enhanced Professional Multi-Column Footer */}
      <footer className="relative z-10 border-t border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#060913]/95 backdrop-blur-xl">
        <div className="max-w-7xl w-full mx-auto px-5 sm:px-6 pt-14 pb-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-2.5">
                <PolicyPilotLogo className="h-9 w-9 drop-shadow-[0_6px_14px_rgba(37,99,235,0.3)]" />
                <span className="flex flex-col leading-none">
                  <span className="font-extrabold text-xl tracking-tight">
                    <span className="text-black dark:text-white">Policy</span>
                    <span className="wordmark-pilot">Pilot</span>
                  </span>
                  <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                    Compliance OS
                  </span>
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
                Multi-agent AI compliance review that turns plain-English conditions into enforceable rules, flags disguised contract risks, and keeps humans in full control.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {COVERAGE.slice(0, 4).map((fw) => (
                  <span
                    key={fw}
                    className="rounded-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    {fw}
                  </span>
                ))}
              </div>
            </div>

            {/* Product Links */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-900 dark:text-white">
                Product
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={onEnterStudio}
                    className="hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
                  >
                    3-Step Studio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onEnterWorkspace}
                    className="hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
                  >
                    Agent Workspace
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
                  >
                    Dashboard
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
                  >
                    Sign In
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenRegister}
                    className="hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
                  >
                    Create Account
                  </button>
                </li>
              </ul>
            </div>

            {/* Resources Links */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-900 dark:text-white">
                Explore
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-300 transition">
                    Why Teams Trust It
                  </a>
                </li>
                <li>
                  <a href="#about" className="hover:text-indigo-600 dark:hover:text-indigo-300 transition">
                    Meet the Team
                  </a>
                </li>
                <li>
                  <a href="#coverage" className="hover:text-indigo-600 dark:hover:text-indigo-300 transition">
                    Frameworks
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenThemes}
                    className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
                  >
                    <Palette className="h-3.5 w-3.5" />
                    Color Schemes
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onToggleAudioGuide}
                    className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Audio Guide ({audioGuideEnabled ? 'ON' : 'OFF'})
                  </button>
                </li>
              </ul>
            </div>

            {/* Connect & CTA Column */}
            <div className="lg:col-span-4 space-y-4">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-900 dark:text-white">
                Stay Connected
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Have a contract or policy rule to test? Jump into the live studio or reach out to our student engineering team.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onEnterStudio}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition cursor-pointer"
                >
                  Launch 3-Step Studio
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <a
                  href="mailto:hello@policypilot.ai?subject=PolicyPilot%20Feedback"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500/50 transition"
                >
                  <Mail className="h-3.5 w-3.5" />
                  hello@policypilot.ai
                </a>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <a
                  href="#about"
                  aria-label="Team LinkedIn profiles"
                  title="Connect on LinkedIn via Team Cards"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:border-[#0A66C2] hover:bg-[#0A66C2] hover:text-white transition"
                >
                  <LinkedInBrandIcon className="h-4 w-4" />
                </a>
                <a
                  href="mailto:hello@policypilot.ai"
                  aria-label="Email PolicyPilot team"
                  title="Email PolicyPilot team"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:border-[#EA4335] hover:bg-[#EA4335] hover:text-white transition"
                >
                  <GmailBrandIcon className="h-4 w-4" />
                </a>
                <a
                  href="#about"
                  aria-label="Team WhatsApp contacts"
                  title="Connect on WhatsApp via Team Cards"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:border-[#25D366] hover:bg-[#25D366] hover:text-slate-950 transition"
                >
                  <WhatsAppBrandIcon className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Bottom Legal / Utility Bar */}
          <div className="mt-12 pt-6 border-t border-slate-200/70 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <ShieldCheck className="h-4 w-4 text-indigo-500" />
                © 2026 PolicyPilot
              </span>
              <span>Human-approved AI compliance &amp; contract review</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                Press
                <kbd className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px]">
                  Ctrl K
                </kbd>
                to jump anywhere
              </span>
              <button
                type="button"
                onClick={onOpenThemes}
                className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Theme: {activeSchemeName}
              </button>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-indigo-500/50 transition cursor-pointer"
              >
                <ArrowUp className="h-3 w-3" />
                Top
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
