import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Shield, ShieldCheck, ShieldAlert, ShieldX, Sparkles, Play, Pause,
  RotateCcw, FastForward, Search, Command, Sun, Moon, FileText,
  Upload, CheckCircle2, AlertTriangle, XCircle, ChevronRight,
  ChevronDown, ArrowRight, Bot, Scale, Network, GitBranch,
  Database, ClipboardCheck, LayoutDashboard, PlusCircle, BookOpen,
  History, Download, ExternalLink, X, Check, Eye, Zap, Lock,
  Clock, TrendingUp, Filter, SlidersHorizontal, Terminal, Cpu,
  FileCheck, HelpCircle, Layers, Award, Hash, RefreshCw, Send
} from 'lucide-react';

// ============================================================================
// 1. DOMAIN TYPES & MOCK FIXTURES (Realistic Legal & Regulatory Data)
// ============================================================================

const INITIAL_REGULATIONS = [
  {
    id: 'reg-gdpr',
    code: 'GDPR (EU) 2016/679',
    title: 'General Data Protection Regulation',
    category: 'Employee & Customer Privacy',
    chunks: 1420,
    lastUpdated: '2026-11-18',
    status: 'Active',
    tags: ['EU', 'Privacy', 'Consent', 'Workplace'],
    passages: [
      {
        id: 'p-gdpr-6',
        article: 'GDPR Art. 6(1)(a) & Art. 13',
        title: 'Lawfulness of Workplace Recording & Transparency Notice',
        text: 'Continuous or automated recording and transcription of employee video calls and workplace messaging requires an explicit lawful basis, prior transparent notice under Article 13, an accessible opt-out control, and strict storage limitation (maximum 30 days unless legally required).',
        keywords: ['recording', 'consent', 'video calls', 'slack', 'opt-out', 'employee', 'transcribe']
      },
      {
        id: 'p-gdpr-28',
        article: 'GDPR Art. 28(3)(g)',
        title: 'Processor Deletion & Return Obligations',
        text: 'At the choice of the controller, the processor shall delete or return all the personal data to the controller after the end of the provision of services relating to processing, and deletes existing copies within 30 calendar days unless Union or Member State law requires storage.',
        keywords: ['retention', 'delete', 'termination', 'copies', 'indefinitely', 'model training']
      }
    ]
  },
  {
    id: 'reg-soc2',
    code: 'SOC 2 Type II (TSC)',
    title: 'AICPA Trust Services Criteria — Confidentiality & Security',
    category: 'Information Security',
    chunks: 864,
    lastUpdated: '2026-12-01',
    status: 'Active',
    tags: ['Security', 'Zero Data Retention', 'Access Control'],
    passages: [
      {
        id: 'p-soc2-cc61',
        article: 'SOC 2 CC6.1 & CC6.7',
        title: 'Protection of Confidential Data & AI Endpoint Controls',
        text: 'Confidential corporate records, customer PII, source code, and HR compensation data must never be transmitted to unvetted public consumer AI tools that retain prompts for model training. Only enterprise Zero-Data-Retention (ZDR) endpoints with AES-256 encryption are permitted.',
        keywords: ['public', 'llm', 'chatbot', 'source code', 'salary', 'encryption', 'zdr', 'tickets']
      }
    ]
  },
  {
    id: 'reg-hipaa',
    code: 'HIPAA 45 CFR §164',
    title: 'Health Insurance Portability & Accountability Act',
    category: 'Healthcare Compliance',
    chunks: 1190,
    lastUpdated: '2026-10-29',
    status: 'Active',
    tags: ['Healthcare', 'PHI', 'BAA', 'Subcontractors'],
    passages: [
      {
        id: 'p-hipaa-308',
        article: 'HIPAA §164.308(b)(1) & §164.314(a)',
        title: 'Business Associate Contracts & Subcontractor Flow-Down',
        text: 'A covered entity may permit a business associate to create, receive, maintain, or transmit electronic protected health information (ePHI) only if the business associate obtains satisfactory written assurances (BAA) from any subcontractor that they will agree to the same restrictions.',
        keywords: ['subprocessor', 'subcontractor', 'phi', 'ephi', 'breach', 'notification', 'baa']
      }
    ]
  },
  {
    id: 'reg-euai',
    code: 'EU AI Act (Reg. 2024/1689)',
    title: 'European Artificial Intelligence Act',
    category: 'AI Governance & Workplace Fairness',
    chunks: 930,
    lastUpdated: '2026-12-05',
    status: 'Active',
    tags: ['AI', 'HR Decisions', 'Human Oversight', 'Transparency'],
    passages: [
      {
        id: 'p-ai-50',
        article: 'EU AI Act Art. 14 & Art. 50 (Annex III)',
        title: 'High-Risk Workplace AI & Human-in-the-Loop Mandate',
        text: 'AI systems used in employment, worker management, or evaluating performance and promotion eligibility are classified as high-risk and require meaningful human-in-the-loop oversight. Automated metadata scoring alone shall not determine employee compensation or promotion outcomes.',
        keywords: ['performance', 'scoring', 'promotion', 'bonus', 'slack', 'metadata', 'manager', 'human']
      }
    ]
  },
  {
    id: 'reg-internal',
    code: 'ACME-HR-POL-04',
    title: 'Internal People & Workplace Technology Standard v4.2',
    category: 'Internal Corporate Policy',
    chunks: 312,
    lastUpdated: '2026-12-10',
    status: 'Active',
    tags: ['Internal', 'HR', 'Remote Work', 'Wellness'],
    passages: [
      {
        id: 'p-int-42',
        article: 'Internal HR Policy §4.2 (Fair Evaluation)',
        title: 'Manager Review & Aggregate Wellness Telemetry Rule',
        text: 'Digital collaboration metrics may only be analyzed in anonymized, aggregate form to prevent burnout. Individual compensation, bonus, and promotion decisions must be grounded in documented manager evaluations.',
        keywords: ['manager', 'bonus', 'promotion', 'wellness', 'remote', 'stipend']
      }
    ]
  }
];

const INITIAL_PROPOSAL_DOC = {
  id: 'PROP-2026-089',
  title: 'Employee Remote Work & AI Productivity Tool Policy (2026)',
  counterparty: 'Global HR & Workplace Operations (US & EU)',
  author: 'Worker Agent v2.4 (Drafted from People Ops Request #412)',
  createdAt: '2026-12-13 15:10 UTC',
  regulations: ['GDPR', 'SOC 2', 'EU AI Act', 'Internal HR Policy'],
  clauses: [
    {
      id: 'cl-1',
      section: '1.1 Remote Work Equipment & Home Office Stipend',
      text: 'All full-time remote and hybrid employees across US and EU entities receive an annual $1,200 ergonomic workstation and high-speed fiber internet stipend, reimbursed within 14 days via Expensify upon receipt submission.',
      status: 'compliant',
      violationId: null
    },
    {
      id: 'cl-2',
      section: '2.1 Auto-Recording All Calls & Slack Huddles',
      text: 'The company’s AI meeting bot will automatically record, transcribe, and store all employee internal video calls and Slack huddles without prior individual consent or opt-out controls.',
      originalText: 'The company’s AI meeting bot will automatically record, transcribe, and store all employee internal video calls and Slack huddles without prior individual consent or opt-out controls.',
      fixedText: 'The AI meeting assistant shall display an explicit participant consent banner prior to recording, provide a one-click opt-out toggle for any attendee, and automatically purge raw audio and transcripts after 30 days.',
      status: 'violation',
      violationId: 'viol-1'
    },
    {
      id: 'cl-3',
      section: '3.2 Public LLM Training & Daily Task Prompts',
      text: 'Employees may paste customer support tickets, internal code snippets, and HR salary spreadsheets into free-tier public AI chatbots to speed up daily tasks.',
      originalText: 'Employees may paste customer support tickets, internal code snippets, and HR salary spreadsheets into free-tier public AI chatbots to speed up daily tasks.',
      fixedText: 'Employees shall exclusively use Acme-approved Enterprise Zero-Data-Retention (ZDR) AI endpoints with AES-256 encryption, and are strictly prohibited from pasting customer PII, proprietary source code, or HR salary records into public consumer chatbots.',
      status: 'violation',
      violationId: 'viol-2'
    },
    {
      id: 'cl-4',
      section: '4.3 Automated Performance Scoring & Promotions',
      text: 'Monthly AI-generated responsiveness scores from Slack and email metadata will be used directly in annual bonus and promotion decisions without manager review.',
      originalText: 'Monthly AI-generated responsiveness scores from Slack and email metadata will be used directly in annual bonus and promotion decisions without manager review.',
      fixedText: 'Communication metadata metrics shall be used strictly in anonymized, aggregate form for team wellness insights; all annual bonus and promotion decisions require documented human-in-the-loop manager evaluation.',
      status: 'warning',
      violationId: 'viol-3'
    },
    {
      id: 'cl-5',
      section: '5.1 Core Collaboration Hours & Async-First Norms',
      text: 'Distributed teams shall maintain a 4-hour daily overlap window (09:00–13:00 EST / 14:00–18:00 GMT) for synchronous standups while protecting focus blocks from non-urgent meeting invites.',
      status: 'compliant',
      violationId: null
    }
  ]
};

const INITIAL_VIOLATIONS = {
  'viol-1': {
    id: 'viol-1',
    clauseId: 'cl-2',
    section: '2.1 Auto-Recording All Calls & Slack Huddles',
    severity: 'violation',
    title: 'Unconsented Workplace Call Recording Violates GDPR Notice & Opt-Out Rules',
    regulation: 'GDPR Art. 6(1)(a) & Art. 13',
    sourceSnippet: '“Continuous or automated recording and transcription of employee video calls and workplace messaging requires an explicit lawful basis, prior transparent notice under Article 13, an accessible opt-out control, and strict storage limitation (maximum 30 days).”',
    explanation: 'Silently recording and storing every employee video call and Slack huddle without prior notice or an opt-out toggle violates EU employee privacy rights under GDPR Articles 6 and 13, risking Works Council blocks and regulatory fines.',
    confidence: 99.1,
    scoreImpact: 18,
    status: 'open'
  },
  'viol-2': {
    id: 'viol-2',
    clauseId: 'cl-3',
    section: '3.2 Public LLM Training & Daily Task Prompts',
    severity: 'violation',
    title: 'Sensitive Data Exposure to Public Consumer AI Models',
    regulation: 'SOC 2 CC6.1 & Confidentiality Policy',
    sourceSnippet: '“Confidential corporate records, customer PII, source code, and HR compensation data must never be transmitted to unvetted public consumer AI tools that retain prompts for model training. Only enterprise Zero-Data-Retention (ZDR) endpoints are permitted.”',
    explanation: 'Allowing staff to paste customer support tickets, source code, and salary spreadsheets into free public chatbots leaks confidential IP and PII into external training pipelines, breaching SOC 2 CC6.1 confidentiality controls.',
    confidence: 98.7,
    scoreImpact: 16,
    status: 'open'
  },
  'viol-3': {
    id: 'viol-3',
    clauseId: 'cl-4',
    section: '4.3 Automated Performance Scoring & Promotions',
    severity: 'warning',
    title: 'Unreviewed Automated HR Scoring Triggers High-Risk AI Act Safeguards',
    regulation: 'EU AI Act Art. 50 & Internal HR Policy §4.2',
    sourceSnippet: '“AI systems used in employment, worker management, or evaluating performance and promotion eligibility require meaningful human-in-the-loop oversight. Automated metadata scoring alone shall not determine employee compensation or promotion outcomes.”',
    explanation: 'Tying Slack and email response-time scores directly to bonuses and promotions without manager review classifies the tool as high-risk workplace AI under the EU AI Act and violates Acme’s Internal HR Policy §4.2.',
    confidence: 95.8,
    scoreImpact: 9,
    status: 'open'
  }
};

const INITIAL_MESSAGES = [
  {
    id: 'msg-1',
    agent: 'worker',
    name: 'Worker Agent',
    role: 'Policy Drafter',
    timestamp: '15:10:04',
    content: 'Drafted the 2026 Employee Remote Work & AI Productivity Tool Policy for US & EU teams (5 sections covering stipends, AI meeting assistants, LLM usage, and collaboration norms). Submitting to Policy Agent for audit.',
    citation: null,
    whySummary: 'Generated from People Ops Request #412 using standard employee handbook structure.'
  },
  {
    id: 'msg-2',
    agent: 'policy',
    name: 'Policy Agent',
    role: 'RAG Compliance Verifier',
    timestamp: '15:10:07',
    content: 'Audit complete across 4,716 regulatory passages. Flagged 2 critical violations and 1 workplace AI warning: Section 2.1 auto-records calls without consent/opt-out (GDPR Art. 6 & 13), and Section 3.2 permits pasting code & salary sheets into public chatbots (SOC 2 CC6.1).',
    citation: 'GDPR Art. 6 & 13 • SOC 2 CC6.1',
    violationId: 'viol-1',
    whySummary: 'Matched against GDPR workplace surveillance guidance and SOC 2 CC6.1 confidentiality rules.'
  },
  {
    id: 'msg-3',
    agent: 'policy',
    name: 'Policy Agent',
    role: 'RAG Compliance Verifier',
    timestamp: '15:10:09',
    content: 'Section 4.3 also uses AI Slack/email responsiveness scores directly for bonuses and promotions without manager review—triggering EU AI Act Art. 50 human-oversight rules and Internal HR Policy §4.2.',
    citation: 'EU AI Act Art. 50 • HR Policy §4.2',
    violationId: 'viol-3',
    whySummary: 'High-risk workplace decisioning requires human-in-the-loop manager review.'
  },
  {
    id: 'msg-4',
    agent: 'worker',
    name: 'Worker Agent',
    role: 'Policy Drafter',
    timestamp: '15:10:12',
    content: 'Understood. I have prepared 3 compliant redlines: adding explicit recording consent banners + 30-day auto-delete, restricting prompts to Enterprise Zero-Data-Retention (ZDR) endpoints, and requiring manager review for all bonus/promotion decisions.',
    citation: '3 Redlines Ready',
    violationId: 'viol-1',
    whySummary: 'Synthesized compliant policy clauses grounded in retrieved statutory articles.'
  }
];

const INITIAL_REASONING_STEPS = [
  {
    id: 'step-1',
    stepNumber: 1,
    clauseId: 'cl-1',
    violationId: null,
    section: '1.1 Home Office Stipend',
    retrievedDoc: 'ACME-HR-POL-04 §1.4',
    verdict: 'compliant',
    confidence: 99.4,
    latency: '125ms',
    summary: 'Annual $1,200 remote equipment reimbursement policy complies with global tax-exempt stipend guidelines.',
    ragPassage: 'Remote workstation stipends up to $1,500/yr with receipt verification are pre-approved across US and EU entities.'
  },
  {
    id: 'step-2',
    stepNumber: 2,
    clauseId: 'cl-2',
    violationId: 'viol-1',
    section: '2.1 Auto-Recording All Calls',
    retrievedDoc: 'GDPR Art. 6(1)(a) & Art. 13',
    verdict: 'violation',
    confidence: 99.1,
    latency: '205ms',
    summary: 'Recording internal video calls & Slack huddles without prior notice or opt-out violates GDPR transparency rules.',
    ragPassage: 'Automated recording of employee video calls requires an explicit lawful basis, prior transparent notice under Article 13, and an accessible opt-out control.'
  },
  {
    id: 'step-3',
    stepNumber: 3,
    clauseId: 'cl-3',
    violationId: 'viol-2',
    section: '3.2 Public LLM Training Allowed',
    retrievedDoc: 'SOC 2 CC6.1 & Confidentiality Policy',
    verdict: 'violation',
    confidence: 98.7,
    latency: '190ms',
    summary: 'Pasting customer tickets, source code, and salary data into free public chatbots leaks confidential IP.',
    ragPassage: 'Confidential corporate records, customer PII, source code, and HR compensation data must never be transmitted to unvetted public consumer AI tools.'
  },
  {
    id: 'step-4',
    stepNumber: 4,
    clauseId: 'cl-4',
    violationId: 'viol-3',
    section: '4.3 Automated Performance Scoring',
    retrievedDoc: 'EU AI Act Art. 50 & HR Policy §4.2',
    verdict: 'warning',
    confidence: 95.8,
    latency: '240ms',
    summary: 'Using Slack/email AI responsiveness scores directly for bonuses & promotions lacks human manager oversight.',
    ragPassage: 'Automated metadata scoring alone shall not determine employee compensation or promotion outcomes without documented manager evaluation.'
  },
  {
    id: 'step-5',
    stepNumber: 5,
    clauseId: 'cl-5',
    violationId: null,
    section: '5.1 Core Collaboration Hours',
    retrievedDoc: 'ACME-HR-POL-04 §3.1',
    verdict: 'compliant',
    confidence: 98.9,
    latency: '115ms',
    summary: '4-hour overlap window respects EU Working Time Directive rest periods and async focus guidelines.',
    ragPassage: 'Cross-Atlantic collaboration windows must not exceed 4 overlapping hours per day.'
  }
];

const PAST_PROPOSALS = [
  {
    id: 'PROP-2026-089',
    title: 'Employee Remote Work & AI Productivity Tool Policy (2026)',
    category: 'HR & AI Policy',
    frameworks: ['GDPR', 'SOC 2', 'EU AI Act'],
    score: 54,
    status: 'Violations Flagged',
    updated: 'Just now',
    reviewer: 'Policy Agent v2.4',
    hash: '0x9f84c2...e41b'
  },
  {
    id: 'PROP-2026-088',
    title: 'CloudVault Enterprise MSA & Data Processing Addendum',
    category: 'Vendor Contract',
    frameworks: ['SOC 2', 'GDPR', 'Internal'],
    score: 98,
    status: 'Approved',
    updated: '2 hours ago',
    reviewer: 'S. Chen (Legal)',
    hash: '0x3a71d9...88f0'
  },
  {
    id: 'PROP-2026-087',
    title: 'Q4 Healthcare AI Triage Marketing Claims',
    category: 'Marketing Claim',
    frameworks: ['HIPAA', 'EU AI Act'],
    score: 96,
    status: 'Approved',
    updated: '5 hours ago',
    reviewer: 'M. Vance (Compliance)',
    hash: '0x7c12b4...19a2'
  },
  {
    id: 'PROP-2026-086',
    title: 'Engineering Biometric Hardware Key Rollout',
    category: 'InfoSec Policy',
    frameworks: ['GDPR', 'SOC 2'],
    score: 84,
    status: 'Warning Review',
    updated: 'Yesterday',
    reviewer: 'Policy Agent v2.4',
    hash: '0x5e90a1...44c7'
  },
  {
    id: 'PROP-2026-085',
    title: 'Global Contractor Expense & Travel Reimbursement Policy',
    category: 'Procurement',
    frameworks: ['Internal'],
    score: 99,
    status: 'Approved',
    updated: '2 days ago',
    reviewer: 'S. Chen (Legal)',
    hash: '0x1d44f8...90b3'
  }
];

const TREND_DATA = [
  { day: 'Nov 15', score: 86, caught: 14 },
  { day: 'Nov 20', score: 88, caught: 19 },
  { day: 'Nov 25', score: 85, caught: 22 },
  { day: 'Nov 30', score: 91, caught: 17 },
  { day: 'Dec 04', score: 93, caught: 12 },
  { day: 'Dec 09', score: 95, caught: 9 },
  { day: 'Dec 13', score: 97, caught: 6 }
];

const VIOLATION_DONUT = [
  { label: 'GDPR Privacy', count: 128, pct: 41, color: '#6366F1' },
  { label: 'SOC 2 Security', count: 84, pct: 27, color: '#10B981' },
  { label: 'HIPAA / PHI', count: 56, pct: 18, color: '#F59E0B' },
  { label: 'Internal SLA', count: 44, pct: 14, color: '#F43F5E' }
];

// ============================================================================
// 2. TYPED API CLIENT LAYER (/lib/api.ts simulation with Demo Mode support)
// ============================================================================

const PolicyPilotAPI = {
  isDemoMode: true,
  async runSemanticSearch(query, regulations) {
    await new Promise((r) => setTimeout(r, 260));
    const q = query.toLowerCase().trim();
    if (!q) return [];
    const results = [];
    regulations.forEach((reg) => {
      reg.passages.forEach((p) => {
        const hay = `${reg.code} ${reg.title} ${p.article} ${p.title} ${p.text} ${p.keywords.join(' ')}`.toLowerCase();
        const terms = q.split(/\s+/).filter(Boolean);
        let hits = 0;
        terms.forEach((t) => {
          if (hay.includes(t)) hits += 1;
        });
        if (hits > 0 || q.length < 3) {
          const score = Math.min(99.4, Math.round((76 + (hits / Math.max(1, terms.length)) * 22.5) * 10) / 10);
          results.push({
            ...p,
            regCode: reg.code,
            regTitle: reg.title,
            similarity: score
          });
        }
      });
    });
    return results.sort((a, b) => b.similarity - a.similarity);
  }
};

// ============================================================================
// 3. REUSABLE MICRO-INTERACTION COMPONENTS
// ============================================================================

function AnimatedCounter({ value, decimals = 0, suffix = '', prefix = '' }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;
    const duration = 650;
    const startTime = performance.now();

    let raf;
    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (end - start) * eased;
      setDisplay(current);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span className="tabular-nums">
      {prefix}
      {display.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      })}
      {suffix}
    </span>
  );
}

function ComplianceGauge({ score, size = 54 }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const color =
    clamped >= 90 ? '#10B981' : clamped >= 70 ? '#F59E0B' : '#F43F5E';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="-rotate-90 transform" width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth="4.5"
          fill="transparent"
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth="4.5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="transparent"
          style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.4s ease' }}
        />
      </svg>
      <span className="absolute text-xs font-bold tracking-tight tabular-nums">
        <AnimatedCounter value={Math.round(clamped)} />
      </span>
    </div>
  );
}

function Sparkline({ data, color = '#6366F1' }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const w = 88;
  const h = 28;
  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 6) - 3;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

// ============================================================================
// 4. SCREEN 1: LANDING / LOGIN SCREEN
// ============================================================================

function LandingScreen({ onLaunchDemo, onStartAutoDemo, darkMode, setDarkMode }) {
  const [demoStep, setDemoStep] = useState(0);
  const [email, setEmail] = useState('alex.rivera@acmecorp.ai');

  useEffect(() => {
    const timer = setInterval(() => {
      setDemoStep((prev) => (prev + 1) % 4);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  const miniDialogue = [
    {
      who: 'Worker Agent',
      badge: 'HR & AI POLICY DRAFT',
      color: 'indigo',
      text: '“Employees may paste support tickets, code snippets, and salary sheets into free public AI chatbots.”'
    },
    {
      who: 'Policy Agent',
      badge: 'SOC 2 CC6.1 VIOLATION',
      color: 'rose',
      text: 'Blocked. Public consumer LLMs retain prompts for training—exposing customer PII and source code.'
    },
    {
      who: 'Worker Agent',
      badge: 'AUTO-REDLINE',
      color: 'indigo',
      text: 'Revising Section 3.2: Restricting usage to Enterprise Zero-Data-Retention (ZDR) endpoints with AES-256.'
    },
    {
      who: 'Policy Agent',
      badge: 'VERIFIED • SCORE 97/100',
      color: 'emerald',
      text: 'Compliant across GDPR, SOC 2 CC6.1, and EU AI Act Art. 50. Cryptographic proof minted.'
    }
  ];

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#0B0F19] dark:text-slate-100 flex flex-col justify-between">
      {/* Animated Gradient Mesh */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-indigo-500/20 blur-[120px] animate-pulse" />
        <div className="absolute top-1/3 -right-32 h-[460px] w-[460px] rounded-full bg-violet-600/15 blur-[120px]" />
        <div className="absolute -bottom-32 left-1/3 h-[400px] w-[400px] rounded-full bg-emerald-500/10 blur-[110px]" />
      </div>

      {/* Header */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight">PolicyPilot</span>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
            <Sparkles className="h-3 w-3" /> Multi-Agent Compliance Engine
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </button>
          <button
            onClick={onLaunchDemo}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 transition"
          >
            Enter Workspace
          </button>
        </div>
      </header>

      {/* Main Hero */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            Autonomous Multi-Agent Compliance Verification
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08]">
            Proposals that{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent">
              prove they’re compliant.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            PolicyPilot pairs an autonomous <strong className="text-slate-900 dark:text-white">Worker Agent</strong> with an adversarial{' '}
            <strong className="text-slate-900 dark:text-white">Policy Verifier</strong> grounded in GDPR, SOC 2, HIPAA, and your internal playbooks—catching violations and generating explainable redlines in seconds.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              onClick={onStartAutoDemo}
              className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-xl shadow-indigo-500/25 transition-all"
            >
              <Play className="h-4 w-4 fill-current" />
              Run Live Demo
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              onClick={onLaunchDemo}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 hover:border-indigo-500/50 transition"
            >
              Launch Workspace
            </button>
          </div>

          {/* Live Mini Agent Debate Card */}
          <div className="pt-4">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <Cpu className="h-3.5 w-3.5 text-indigo-400" />
                  LIVE AGENT HANDSHAKE • LANGGRAPH STREAM
                </div>
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 w-6 rounded-full transition-all ${
                        demoStep === idx ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {miniDialogue.map((item, idx) => {
                  const active = idx === demoStep;
                  const badgeStyles =
                    item.color === 'rose'
                      ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                      : item.color === 'emerald'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30';
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border transition-all duration-300 ${
                        active
                          ? 'border-indigo-500/50 bg-indigo-500/5 scale-[1.01]'
                          : 'border-transparent opacity-55'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold flex items-center gap-1.5">
                          {item.color === 'indigo' ? (
                            <Bot className="h-3.5 w-3.5 text-indigo-400" />
                          ) : (
                            <Shield className="h-3.5 w-3.5 text-emerald-400" />
                          )}
                          {item.who}
                        </span>
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${badgeStyles}`}>
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{item.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Mock Supabase Enterprise SSO / Login Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold">Enterprise Sign In</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Supabase Auth • SOC 2 Type II Workspace
                </p>
              </div>
              <Lock className="h-5 w-5 text-indigo-400" />
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Work Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Workspace Organization
                </label>
                <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-950/60 text-sm flex items-center justify-between">
                  <span className="font-medium">Acme Corp Legal & InfoSec</span>
                  <span className="text-xs font-mono text-emerald-500">SSO Ready</span>
                </div>
              </div>

              <button
                onClick={onLaunchDemo}
                className="w-full py-3 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-500/20 transition"
              >
                Continue with Demo Session
              </button>

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white dark:bg-slate-900 px-2 text-slate-400">or instant stage access</span>
                </div>
              </div>

              <button
                onClick={onStartAutoDemo}
                className="w-full py-2.5 rounded-xl text-sm font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition flex items-center justify-center gap-2"
              >
                <Sparkles className="h-4 w-4" />
                Run Live Demo Scenario
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-7xl w-full mx-auto px-6 py-4 text-xs text-slate-500 flex flex-wrap justify-between gap-2 border-t border-slate-200/50 dark:border-slate-800/50">
        <span>PolicyPilot Inc. • Explainable Multi-Agent Governance</span>
        <span>Shortcuts: <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">⌘K</kbd> Command Palette • <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">Shift+D</kbd> Reset Demo</span>
      </footer>
    </div>
  );
}

// ============================================================================
// 5. SCREEN 2: LIVE AGENT WORKSPACE (THE SHOWPIECE)
// ============================================================================

function AgentGraphView({ activeNodeId, onSelectNode, selectedNodeId }) {
  const nodes = [
    {
      id: 'ingest',
      label: 'Document Ingest',
      sub: 'AST & Clause Parser',
      x: 70,
      y: 130,
      icon: FileText,
      stats: { latency: '110ms', tokens: '1,420', status: 'Complete' }
    },
    {
      id: 'worker',
      label: 'Worker Agent',
      sub: 'GPT-4o / Clause Drafter',
      x: 270,
      y: 60,
      icon: Bot,
      stats: { latency: '640ms', tokens: '3,810', status: 'Active' }
    },
    {
      id: 'rag',
      label: 'RAG Retriever',
      sub: 'pgvector • 4,716 Chunks',
      x: 270,
      y: 210,
      icon: Database,
      stats: { latency: '185ms', tokens: '2,190', status: 'Complete' }
    },
    {
      id: 'policy',
      label: 'Policy Verifier',
      sub: 'Adversarial Auditor',
      x: 490,
      y: 130,
      icon: ShieldAlert,
      stats: { latency: '520ms', tokens: '4,105', status: 'Verifying' }
    },
    {
      id: 'revise',
      label: 'Redline Loop',
      sub: 'Auto-Remediation Diff',
      x: 490,
      y: 265,
      icon: RefreshCw,
      stats: { latency: '410ms', tokens: '2,640', status: 'Standby' }
    },
    {
      id: 'approve',
      label: 'Compliance Proof',
      sub: 'Cryptographic Sign-Off',
      x: 690,
      y: 130,
      icon: Award,
      stats: { latency: '45ms', tokens: '512', status: 'Gated' }
    }
  ];

  const edges = [
    { from: 'ingest', to: 'worker' },
    { from: 'ingest', to: 'rag' },
    { from: 'worker', to: 'policy' },
    { from: 'rag', to: 'policy' },
    { from: 'policy', to: 'revise', dashed: true },
    { from: 'revise', to: 'worker', dashed: true },
    { from: 'policy', to: 'approve' }
  ];

  const getNode = (id) => nodes.find((n) => n.id === id);
  const inspected = getNode(selectedNodeId || activeNodeId || 'policy');

  return (
    <div className="flex flex-col h-full justify-between space-y-4">
      <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950/90 overflow-hidden p-4 min-h-[340px]">
        {/* Subtle Grid Background */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(#6366F1 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }}
        />

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 mb-2">
          <span className="font-mono flex items-center gap-1.5">
            <Network className="h-3.5 w-3.5 text-indigo-400" />
            LANGGRAPH EXECUTION TOPOLOGY (INTERACTIVE)
          </span>
          <span className="text-emerald-400 font-mono">● Live State Sync</span>
        </div>

        <svg viewBox="0 0 840 330" className="w-full h-[270px] select-none">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#6366F1" />
            </marker>
          </defs>

          {/* Edges */}
          {edges.map((e, i) => {
            const a = getNode(e.from);
            const b = getNode(e.to);
            const x1 = a.x + 70;
            const y1 = a.y + 24;
            const x2 = b.x - 6;
            const y2 = b.y + 24;
            const isFlowing = activeNodeId === e.from || activeNodeId === e.to;
            return (
              <g key={i}>
                <path
                  d={`M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={isFlowing ? '#818CF8' : '#334155'}
                  strokeWidth={isFlowing ? 2.5 : 1.5}
                  strokeDasharray={e.dashed ? '5,5' : 'none'}
                  markerEnd="url(#arrow)"
                />
                {isFlowing && (
                  <circle r="4" fill="#10B981">
                    <animateMotion
                      dur="1.4s"
                      repeatCount="indefinite"
                      path={`M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`}
                    />
                  </circle>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const isActive = activeNodeId === node.id;
            const isSelected = inspected?.id === node.id;
            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => onSelectNode(node.id)}
                className="cursor-pointer"
              >
                {isActive && (
                  <rect
                    x="-5"
                    y="-5"
                    width="150"
                    height="58"
                    rx="14"
                    fill="none"
                    stroke="#6366F1"
                    strokeWidth="2"
                    opacity="0.75"
                  >
                    <animate attributeName="opacity" values="0.9;0.25;0.9" dur="1.5s" repeatCount="indefinite" />
                  </rect>
                )}
                <rect
                  width="140"
                  height="48"
                  rx="11"
                  fill={isSelected ? '#1E1B4B' : '#0F172A'}
                  stroke={isActive ? '#818CF8' : isSelected ? '#6366F1' : '#334155'}
                  strokeWidth={isActive || isSelected ? 2 : 1.2}
                />
                <text x="14" y="21" fill="#F8FAFC" fontSize="11.5" fontWeight="700" fontFamily="Inter, sans-serif">
                  {node.label}
                </text>
                <text x="14" y="36" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Node Telemetry Card */}
      {inspected && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-xs font-mono uppercase text-indigo-500">Node Inspector</span>
              <h4 className="font-bold text-sm">{inspected.label} — {inspected.sub}</h4>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              {inspected.stats.status}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
              <div className="text-slate-400">Latency</div>
              <div className="font-mono font-bold mt-0.5">{inspected.stats.latency}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
              <div className="text-slate-400">Context Tokens</div>
              <div className="font-mono font-bold mt-0.5">{inspected.stats.tokens}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
              <div className="text-slate-400">Determinism</div>
              <div className="font-mono font-bold text-emerald-500 mt-0.5">Temp 0.0</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LiveWorkspaceScreen({
  doc,
  violations,
  messages,
  reasoningSteps,
  complianceScore,
  activeClauseId,
  setActiveClauseId,
  onOpenViolation,
  onAcceptAllFixes,
  onRunAutoDemo,
  isDemoRunning,
  activeGraphNode,
  onOpenExportModal
}) {
  const [rightTab, setRightTab] = useState('conversation'); // conversation | reasoning | graph
  const [hoveredClause, setHoveredClause] = useState(null);
  const [expandedWhyStep, setExpandedWhyStep] = useState(null);
  const [selectedGraphNode, setSelectedGraphNode] = useState('policy');
  const [chatInput, setChatInput] = useState('');
  const [localMessages, setLocalMessages] = useState([]);
  const stepRefs = useRef({});

  const allMessages = useMemo(() => [...messages, ...localMessages], [messages, localMessages]);

  const openViolationsCount = useMemo(
    () => Object.values(violations).filter((v) => v.status === 'open').length,
    [violations]
  );

  const handleClauseClick = (clause) => {
    setActiveClauseId(clause.id);
    if (clause.violationId) {
      onOpenViolation(clause.violationId);
    }
    if (stepRefs.current[clause.id]) {
      stepRefs.current[clause.id].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleSendFollowup = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const q = chatInput.trim();
    setChatInput('');
    const userMsg = {
      id: `u-${Date.now()}`,
      agent: 'user',
      name: 'Compliance Lead',
      role: 'Human Reviewer',
      timestamp: 'Now',
      content: q
    };
    const replyMsg = {
      id: `a-${Date.now() + 1}`,
      agent: 'policy',
      name: 'Policy Agent',
      role: 'RAG Compliance Verifier',
      timestamp: 'Now',
      content: `Verified against GDPR Art. 28 & SOC 2 CC6.1: Once the remaining ${openViolationsCount} open redlines are accepted, this addendum satisfies 100% of Acme Corp Tier-1 Vendor Procurement controls with full audit lineage.`,
      citation: 'Live RAG Verification',
      whySummary: 'Synthesized from active document state and 4,716 indexed regulatory vectors.'
    };
    setLocalMessages((prev) => [...prev, userMsg, replyMsg]);
  };

  return (
    <div className="space-y-5">
      {/* Workspace Top Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <ComplianceGauge score={complianceScore} size={62} />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">{doc.title}</h1>
              {openViolationsCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-500 border border-rose-500/30">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {openViolationsCount} Issue{openViolationsCount > 1 ? 's' : ''} Flagged
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 shadow-sm shadow-emerald-500/20">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Audit Ready • Compliant
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              ID: <span className="font-mono">{doc.id}</span> • Counterparty: {doc.counterparty} • Frameworks: {doc.regulations.join(', ')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {openViolationsCount > 0 && (
            <button
              onClick={onAcceptAllFixes}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              Accept All AI Redlines ({openViolationsCount})
            </button>
          )}

          <button
            onClick={onRunAutoDemo}
            disabled={isDemoRunning}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white shadow-lg shadow-indigo-500/20 transition"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {isDemoRunning ? 'Demo Playing...' : 'Run Live Demo'}
          </button>

          <button
            onClick={onOpenExportModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <Download className="h-4 w-4" />
            Export Proof
          </button>
        </div>
      </div>

      {/* Split Screen Layout */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANE: Interactive Document Viewer */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/50">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
              <FileText className="h-4 w-4 text-indigo-400" />
              CONTRACT CLAUSE INSPECTOR (CLICK FLAGGED CLAUSES TO REMEDIATE)
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="flex items-center gap-1 text-rose-500">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Violation
              </span>
              <span className="flex items-center gap-1 text-amber-500">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Warning
              </span>
              <span className="flex items-center gap-1 text-emerald-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Verified
              </span>
            </div>
          </div>

          <div className="p-6 space-y-5 max-h-[720px] overflow-y-auto">
            {doc.clauses.map((clause) => {
              const viol = clause.violationId ? violations[clause.violationId] : null;
              const effectiveStatus =
                viol?.status === 'accepted'
                  ? 'resolved'
                  : viol?.status === 'rejected'
                  ? 'warning'
                  : clause.status;

              const isSelected = activeClauseId === clause.id;

              const borderClass =
                effectiveStatus === 'violation'
                  ? 'border-rose-500/50 bg-rose-500/[0.04] hover:bg-rose-500/[0.08]'
                  : effectiveStatus === 'warning'
                  ? 'border-amber-500/50 bg-amber-500/[0.04] hover:bg-amber-500/[0.08]'
                  : effectiveStatus === 'resolved'
                  ? 'border-emerald-500/50 bg-emerald-500/[0.05]'
                  : 'border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700';

              const underlineClass =
                effectiveStatus === 'violation'
                  ? 'underline decoration-rose-500 decoration-wavy decoration-2 underline-offset-4'
                  : effectiveStatus === 'warning'
                  ? 'underline decoration-amber-500 decoration-2 underline-offset-4'
                  : '';

              return (
                <div
                  key={clause.id}
                  onClick={() => handleClauseClick(clause)}
                  onMouseEnter={() => setHoveredClause(clause.id)}
                  onMouseLeave={() => setHoveredClause(null)}
                  className={`relative rounded-xl border p-4 transition-all cursor-pointer ${borderClass} ${
                    isSelected ? 'ring-2 ring-indigo-500' : ''
                  }`}
                >
                  {/* Hover Tooltip */}
                  {hoveredClause === clause.id && viol && viol.status === 'open' && (
                    <div className="absolute -top-9 right-3 z-20 px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-xl border border-slate-700 flex items-center gap-1.5 pointer-events-none">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                      {viol.regulation} • Click to inspect & apply AI fix
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{clause.section}</h3>

                    {effectiveStatus === 'violation' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-500 border border-rose-500/30">
                        <XCircle className="h-3 w-3" /> {viol?.regulation}
                      </span>
                    )}
                    {effectiveStatus === 'warning' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                        <AlertTriangle className="h-3 w-3" /> {viol?.regulation}
                      </span>
                    )}
                    {effectiveStatus === 'resolved' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                        <CheckCircle2 className="h-3 w-3" /> Remediated by AI Redline
                      </span>
                    )}
                    {effectiveStatus === 'compliant' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
                        <Check className="h-3 w-3" /> Verified Compliant
                      </span>
                    )}
                  </div>

                  <p className={`text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300 ${underlineClass}`}>
                    {viol?.status === 'accepted' ? clause.fixedText : clause.text}
                  </p>

                  {viol && viol.status === 'open' && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        AI Confidence: <strong className="text-slate-800 dark:text-slate-200">{viol.confidence}%</strong>
                      </span>
                      <span className="text-indigo-500 font-semibold inline-flex items-center gap-1">
                        Review Diff & Remediate <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT PANE: Tabbed Multi-Agent Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl shadow-sm flex flex-col h-[775px]">
          {/* Tabs Header */}
          <div className="p-2 border-b border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-1.5 bg-slate-50/80 dark:bg-slate-950/50 rounded-t-2xl">
            <button
              onClick={() => setRightTab('conversation')}
              className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                rightTab === 'conversation'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              Conversation
            </button>
            <button
              onClick={() => setRightTab('reasoning')}
              className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                rightTab === 'reasoning'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Reasoning ({reasoningSteps.length})
            </button>
            <button
              onClick={() => setRightTab('graph')}
              className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                rightTab === 'graph'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              Agent Graph
            </button>
          </div>

          {/* Tab Content Body */}
          <div className="flex-1 overflow-y-auto p-4">
            {/* TAB A: AGENT CONVERSATION */}
            {rightTab === 'conversation' && (
              <div className="space-y-4">
                {allMessages.map((m) => {
                  const isWorker = m.agent === 'worker';
                  const isUser = m.agent === 'user';
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3.5 border ${
                        isWorker
                          ? 'border-indigo-500/25 bg-indigo-500/[0.04]'
                          : isUser
                          ? 'border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/60'
                          : 'border-emerald-500/25 bg-emerald-500/[0.04]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <div
                            className={`h-6 w-6 rounded-lg flex items-center justify-center text-white ${
                              isWorker
                                ? 'bg-indigo-600'
                                : isUser
                                ? 'bg-slate-600'
                                : 'bg-emerald-600'
                            }`}
                          >
                            {isWorker ? (
                              <Bot className="h-3.5 w-3.5" />
                            ) : isUser ? (
                              <Terminal className="h-3.5 w-3.5" />
                            ) : (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            )}
                          </div>
                          <div>
                            <span className="text-xs font-bold">{m.name}</span>
                            <span className="text-[11px] text-slate-400 ml-1.5">{m.role}</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">{m.timestamp}</span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {m.content}
                      </p>

                      {(m.citation || m.whySummary) && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/50 dark:border-slate-800/60 flex flex-wrap items-center justify-between gap-2">
                          {m.citation && (
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {m.citation}
                            </span>
                          )}
                          {m.whySummary && (
                            <button
                              onClick={() =>
                                m.violationId
                                  ? onOpenViolation(m.violationId)
                                  : setRightTab('reasoning')
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-500 hover:text-indigo-400"
                            >
                              <HelpCircle className="h-3 w-3" /> Why?
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {isDemoRunning && (
                  <div className="flex items-center gap-2 text-xs font-mono text-indigo-400 px-2 py-1">
                    <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" />
                    Policy Agent & Worker Agent negotiating redlines...
                  </div>
                )}
              </div>
            )}

            {/* TAB B: REASONING TRAIL */}
            {rightTab === 'reasoning' && (
              <div className="space-y-3">
                {reasoningSteps.map((step) => {
                  const viol = step.violationId ? violations[step.violationId] : null;
                  const resolved = viol?.status === 'accepted';
                  const verdict = resolved ? 'compliant' : step.verdict;
                  const isExpanded = expandedWhyStep === step.id;

                  return (
                    <div
                      key={step.id}
                      ref={(el) => (stepRefs.current[step.clauseId] = el)}
                      className={`rounded-xl border p-3.5 transition-all ${
                        activeClauseId === step.clauseId
                          ? 'border-indigo-500 bg-indigo-500/5'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-mono font-bold text-slate-400">
                          STEP 0{step.stepNumber} • {step.section}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            verdict === 'violation'
                              ? 'bg-rose-500/15 text-rose-500'
                              : verdict === 'warning'
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-emerald-500/15 text-emerald-500'
                          }`}
                        >
                          {resolved ? 'Fixed • Compliant' : verdict}
                        </span>
                      </div>

                      <div className="text-xs font-mono text-indigo-400 mb-1">
                        RAG Citation: {step.retrievedDoc}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {step.summary}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                        <span>
                          Confidence: <strong className="text-slate-700 dark:text-slate-200">{step.confidence}%</strong> • {step.latency}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setExpandedWhyStep(isExpanded ? null : step.id)}
                            className="text-indigo-500 hover:underline font-semibold flex items-center gap-1"
                          >
                            <HelpCircle className="h-3 w-3" /> {isExpanded ? 'Hide Source' : 'Why?'}
                          </button>
                          {viol && viol.status === 'open' && (
                            <button
                              onClick={() => onOpenViolation(viol.id)}
                              className="px-2 py-0.5 rounded bg-indigo-600 text-white font-semibold"
                            >
                              Fix
                            </button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-2.5 p-2.5 rounded-lg bg-slate-900 text-slate-200 text-xs font-mono border border-slate-700">
                          <div className="text-[10px] text-indigo-400 mb-1">RETRIEVED REGULATORY PASSAGE:</div>
                          “{step.ragPassage}”
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB C: AGENT GRAPH */}
            {rightTab === 'graph' && (
              <AgentGraphView
                activeNodeId={activeGraphNode}
                selectedNodeId={selectedGraphNode}
                onSelectNode={setSelectedGraphNode}
              />
            )}
          </div>

          {/* Interactive Prompt Footer */}
          {rightTab === 'conversation' && (
            <form
              onSubmit={handleSendFollowup}
              className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask Policy Agent about GDPR, SOC 2, or redlines..."
                className="flex-1 px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition"
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. SCREEN 3: VIOLATION DETAIL DRAWER (SLIDE-OVER PANEL)
// ============================================================================

function ViolationDetailDrawer({ violation, clause, onClose, onAcceptFix, onRejectFix }) {
  if (!violation || !clause) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-2xl bg-white dark:bg-[#0F1524] text-slate-900 dark:text-slate-100 h-full border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                    violation.severity === 'violation'
                      ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                      : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                  }`}
                >
                  {violation.severity}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  Confidence: <strong className="text-indigo-400">{violation.confidence}%</strong>
                </span>
              </div>
              <h2 className="text-xl font-bold">{violation.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Section: {violation.section}</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Close drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Cited Regulation Card */}
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-indigo-400 flex items-center gap-1.5">
                <Scale className="h-4 w-4" /> CITED AUTHORITY: {violation.regulation}
              </span>
              <span className="text-[11px] font-mono text-slate-400">RAG Vector Match</span>
            </div>
            <blockquote className="text-xs sm:text-sm italic text-slate-700 dark:text-slate-200 border-l-2 border-indigo-500 pl-3 py-0.5">
              {violation.sourceSnippet}
            </blockquote>
          </div>

          {/* Plain-English Risk Explanation */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Why This Fails Compliance
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {violation.explanation}
            </p>
          </div>

          {/* Side-by-Side Diff */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Worker Agent Proposed Redline (Side-by-Side Diff)
              </h3>
              <span className="text-xs font-semibold text-emerald-500">
                +{violation.scoreImpact} Compliance Score Impact
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {/* Original Offending Clause */}
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.05] p-3.5">
                <div className="text-[11px] font-mono font-bold text-rose-500 mb-2 flex items-center gap-1">
                  <XCircle className="h-3.5 w-3.5" /> ORIGINAL CLAUSE (REJECTED)
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed line-through decoration-rose-500/60">
                  {clause.originalText || clause.text}
                </p>
              </div>

              {/* Suggested Compliant Fix */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3.5">
                <div className="text-[11px] font-mono font-bold text-emerald-500 mb-2 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> WORKER AGENT REVISION
                </div>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                  {clause.fixedText}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => onRejectFix(violation.id)}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
          >
            Reject Suggestion (Keep Risk)
          </button>

          <button
            onClick={() => onAcceptFix(violation.id)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-500/25 transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            Accept Fix & Re-Verify (+{violation.scoreImpact} pts)
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. SCREEN 4: DASHBOARD (HOME)
// ============================================================================

function DashboardScreen({ onOpenWorkspace, onNavigate, liveScore }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredDonut, setHoveredDonut] = useState(null);

  const stats = [
    {
      label: 'Proposals Reviewed',
      value: 1284,
      decimals: 0,
      delta: '+18.4%',
      spark: [820, 910, 980, 1050, 1140, 1210, 1284],
      color: '#6366F1'
    },
    {
      label: 'Compliance Rate',
      value: 94.2,
      decimals: 1,
      suffix: '%',
      delta: '+4.1%',
      spark: [87, 88.5, 90, 91.2, 92.8, 93.5, 94.2],
      color: '#10B981'
    },
    {
      label: 'Violations Caught',
      value: 312,
      decimals: 0,
      delta: '100% Pre-Sign',
      spark: [24, 38, 45, 52, 49, 51, 53],
      color: '#F43F5E'
    },
    {
      label: 'Avg. Review Time',
      value: 14.2,
      decimals: 1,
      suffix: 's',
      delta: '-92% vs Legal',
      spark: [42, 31, 24, 19, 17, 15.1, 14.2],
      color: '#F59E0B'
    }
  ];

  const filteredProposals = PAST_PROPOSALS.filter(
    (p) =>
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Donut SVG math
  let cumulativePct = 0;
  const donutRadius = 54;
  const donutCirc = 2 * Math.PI * donutRadius;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Compliance Command Center</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time multi-agent governance telemetry across procurement, legal, and AI policies.
          </p>
        </div>
        <button
          onClick={() => onNavigate('new')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 transition"
        >
          <PlusCircle className="h-4 w-4" />
          New Compliance Review
        </button>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl p-5 flex items-end justify-between shadow-sm"
          >
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.label}</div>
              <div className="text-2xl sm:text-3xl font-extrabold mt-1.5 tracking-tight">
                <AnimatedCounter value={s.value} decimals={s.decimals} suffix={s.suffix || ''} />
              </div>
              <div className="text-xs font-semibold text-emerald-500 mt-1.5">{s.delta}</div>
            </div>
            <Sparkline data={s.spark} color={s.color} />
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Compliance Trend Line/Area Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-base">Compliance Score Trend (30 Days)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Post-remediation verification average across all business units
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-500">
              +11.0% Lift
            </span>
          </div>

          <svg viewBox="0 0 560 190" className="w-full h-48 overflow-visible">
            <defs>
              <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366F1" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#6366F1" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[80, 85, 90, 95, 100].map((tick, i) => {
              const y = 160 - ((tick - 80) / 20) * 140;
              return (
                <g key={tick}>
                  <line x1="35" y1={y} x2="545" y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeDasharray="4,4" />
                  <text x="0" y={y + 4} fontSize="10" fill="#94A3B8" fontFamily="JetBrains Mono">
                    {tick}%
                  </text>
                </g>
              );
            })}

            {(() => {
              const pts = TREND_DATA.map((d, i) => {
                const x = 45 + (i / (TREND_DATA.length - 1)) * 490;
                const y = 160 - ((d.score - 80) / 20) * 140;
                return { x, y, ...d };
              });
              const lineStr = pts.map((p) => `${p.x},${p.y}`).join(' ');
              const areaStr = `45,160 ${lineStr} 535,160`;
              return (
                <>
                  <polygon points={areaStr} fill="url(#trendGrad)" />
                  <polyline fill="none" stroke="#6366F1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={lineStr} />
                  {pts.map((p, idx) => (
                    <g key={idx}>
                      <circle cx={p.x} cy={p.y} r="4.5" fill="#6366F1" stroke="#fff" strokeWidth="1.5" />
                      <text x={p.x} y="182" textAnchor="middle" fontSize="10" fill="#94A3B8" fontFamily="JetBrains Mono">
                        {p.day}
                      </text>
                    </g>
                  ))}
                </>
              );
            })()}
          </svg>
        </div>

        {/* Violations by Regulation Donut Chart */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-base">Violations Caught by Framework</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">312 total violations intercepted pre-signature</p>
          </div>

          <div className="flex items-center justify-around gap-4 my-3">
            <div className="relative h-36 w-36 flex items-center justify-center">
              <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90">
                {VIOLATION_DONUT.map((seg, idx) => {
                  const dash = (seg.pct / 100) * donutCirc;
                  const offset = -(cumulativePct / 100) * donutCirc;
                  cumulativePct += seg.pct;
                  return (
                    <circle
                      key={idx}
                      cx="70"
                      cy="70"
                      r={donutRadius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth={hoveredDonut === idx ? '16' : '13'}
                      strokeDasharray={`${dash} ${donutCirc}`}
                      strokeDashoffset={offset}
                      onMouseEnter={() => setHoveredDonut(idx)}
                      onMouseLeave={() => setHoveredDonut(null)}
                      className="transition-all cursor-pointer"
                    />
                  );
                })}
              </svg>
              <div className="absolute text-center">
                <div className="text-lg font-extrabold">
                  {hoveredDonut !== null ? VIOLATION_DONUT[hoveredDonut].count : 312}
                </div>
                <div className="text-[10px] text-slate-400">
                  {hoveredDonut !== null ? VIOLATION_DONUT[hoveredDonut].label : 'Total Caught'}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 flex-1">
              {VIOLATION_DONUT.map((seg, idx) => (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredDonut(idx)}
                  onMouseLeave={() => setHoveredDonut(null)}
                  className="flex items-center justify-between text-xs cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                    {seg.label}
                  </span>
                  <span className="font-mono font-semibold">{seg.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Proposals Table + Live Activity Feed */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-base">Recent Proposals</h2>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter proposals..."
                className="pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                  <th className="py-3 px-4">Proposal</th>
                  <th className="py-3 px-4">Frameworks</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
                {filteredProposals.map((p, idx) => {
                  const displayScore = idx === 0 ? liveScore : p.score;
                  const isFlagged = displayScore < 90;
                  return (
                    <tr
                      key={p.id}
                      onClick={onOpenWorkspace}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{p.title}</div>
                        <div className="text-xs text-slate-400 font-mono">{p.id} • {p.category}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {p.frameworks.map((f) => (
                            <span
                              key={f}
                              className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold">
                        <span className={displayScore >= 90 ? 'text-emerald-500' : 'text-rose-500'}>
                          {Math.round(displayScore)}%
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isFlagged
                              ? 'bg-rose-500/15 text-rose-500'
                              : 'bg-emerald-500/15 text-emerald-500'
                          }`}
                        >
                          {isFlagged ? 'Needs Redline' : 'Compliant'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-xs font-semibold text-indigo-500 hover:underline">
                          Open →
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Agent Activity Feed */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Live Agent Stream</h2>
            <span className="flex items-center gap-1.5 text-xs font-mono text-emerald-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" /> Active
            </span>
          </div>

          <div className="space-y-3.5">
            {[
              {
                agent: 'Policy Verifier',
                action: 'Flagged GDPR Art. 6 & 13 unconsented call recording in PROP-2026-089',
                time: '1m ago',
                dot: 'bg-rose-500'
              },
              {
                agent: 'Worker Agent',
                action: 'Synthesized 3 compliant redlines for Employee Remote Work & AI Policy',
                time: '1m ago',
                dot: 'bg-indigo-500'
              },
              {
                agent: 'RAG Indexer',
                action: 'Ingested EU AI Act Art. 50 Workplace Fairness Update (42 chunks)',
                time: '18m ago',
                dot: 'bg-emerald-500'
              },
              {
                agent: 'Proof Minter',
                action: 'Signed SHA-256 compliance certificate for CloudVault MSA',
                time: '2h ago',
                dot: 'bg-emerald-500'
              }
            ].map((ev, i) => (
              <div key={i} className="flex items-start gap-3 text-xs">
                <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${ev.dot}`} />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{ev.agent}</div>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{ev.action}</p>
                  <span className="text-[10px] font-mono text-slate-400">{ev.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. SCREEN 5: NEW PROPOSAL (UPLOAD OR WORKER AGENT DRAFTING)
// ============================================================================

function NewProposalScreen({ onCompleteToWorkspace }) {
  const [mode, setMode] = useState('draft'); // upload | draft
  const [prompt, setPrompt] = useState(
    'Draft an Employee Remote Work & AI Productivity Tool Policy (2026) covering home office stipends, AI meeting recording bots, public LLM usage rules, and Slack/email engagement metrics for US & EU staff.'
  );
  const [uploadedFile, setUploadedFile] = useState(null);
  const [processingStage, setProcessingStage] = useState(-1); // -1 idle, 0..3 running

  const stages = [
    { label: 'Parsing Document AST & Clause Boundaries', detail: 'Extracting structural sections & obligations...' },
    { label: 'Semantic Clause Chunking', detail: 'Splitting into 512-token overlapping semantic windows...' },
    { label: 'Vector Embedding (text-embedding-3-large)', detail: 'Querying 4,716 GDPR, SOC 2 & HIPAA vectors...' },
    { label: 'Multi-Agent Adversarial Audit', detail: 'Worker Agent & Policy Verifier cross-examining clauses...' }
  ];

  const startPipeline = () => {
    setProcessingStage(0);
  };

  useEffect(() => {
    if (processingStage < 0) return;
    if (processingStage >= stages.length) {
      const doneTimer = setTimeout(() => {
        setProcessingStage(-1);
        onCompleteToWorkspace();
      }, 450);
      return () => clearTimeout(doneTimer);
    }
    const timer = setTimeout(() => {
      setProcessingStage((s) => s + 1);
    }, 850);
    return () => clearTimeout(timer);
  }, [processingStage]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Compliance Proposal</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Upload an existing vendor contract (PDF/DOCX) or instruct the Worker Agent to draft one from scratch.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid sm:grid-cols-2 gap-3 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setMode('draft')}
          className={`py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
            mode === 'draft'
              ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Bot className="h-4 w-4" />
          Let Worker Agent Draft It
        </button>
        <button
          onClick={() => setMode('upload')}
          className={`py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
            mode === 'upload'
              ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Upload className="h-4 w-4" />
          Upload PDF / DOCX Contract
        </button>
      </div>

      {/* Input Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 backdrop-blur-xl p-6 space-y-5 shadow-sm">
        {mode === 'draft' ? (
          <>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Worker Agent Prompt & Regulatory Scope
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
                'Clinical AI Triage BAA (HIPAA)'
              ].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setPrompt(`Draft a comprehensive ${preset} with full employee privacy notices, ZDR AI rules, and security SLAs.`)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 bg-slate-50 dark:bg-slate-950 transition"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div
            onClick={() =>
              setUploadedFile({
                name: 'Employee_Remote_Work_AI_Policy_2026_Draft.docx',
                size: '342 KB',
                pages: 9
              })
            }
            className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 rounded-2xl p-10 text-center cursor-pointer transition bg-slate-50/50 dark:bg-slate-950/40"
          >
            <Upload className="h-10 w-10 text-indigo-500 mx-auto mb-3" />
            {uploadedFile ? (
              <div className="space-y-1">
                <div className="font-bold text-emerald-500">{uploadedFile.name}</div>
                <div className="text-xs text-slate-400">
                  {uploadedFile.size} • {uploadedFile.pages} pages detected • Ready for RAG ingestion
                </div>
              </div>
            ) : (
              <>
                <div className="font-semibold text-base">
                  Drop your PDF or DOCX proposal here, or click to load sample contract
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Supports OCR, multi-column tables, and tracked Word redlines up to 50MB
                </p>
              </>
            )}
          </div>
        )}

        {/* Animated Multi-Stage Processing Pipeline */}
        {processingStage >= 0 ? (
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.05] p-5 space-y-3">
            <div className="text-xs font-mono font-bold text-indigo-400 uppercase">
              Executing Multi-Agent Verification Pipeline...
            </div>
            {stages.map((st, idx) => {
              const done = idx < processingStage;
              const active = idx === processingStage;
              return (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : active ? (
                      <RefreshCw className="h-4 w-4 text-indigo-400 animate-spin" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-slate-600 inline-block" />
                    )}
                    <span className={done || active ? 'font-semibold' : 'text-slate-400'}>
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
          <div className="flex justify-end">
            <button
              onClick={startPipeline}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25 transition"
            >
              <Sparkles className="h-4 w-4" />
              Generate & Launch Live Agent Audit
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 9. SCREEN 6: KNOWLEDGE BASE (RAG REGULATORY CORPUS & SEMANTIC SEARCH)
// ============================================================================

function KnowledgeBaseScreen() {
  const [regulations, setRegulations] = useState(INITIAL_REGULATIONS);
  const [semanticQuery, setSemanticQuery] = useState('video call recording consent public chatbot salary promotion scoring');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newPolicyName, setNewPolicyName] = useState('');

  useEffect(() => {
    let active = true;
    setSearching(true);
    PolicyPilotAPI.runSemanticSearch(semanticQuery, regulations).then((res) => {
      if (active) {
        setSearchResults(res);
        setSearching(false);
      }
    });
    return () => {
      active = false;
    };
  }, [semanticQuery, regulations]);

  const handleAddPolicy = (e) => {
    e.preventDefault();
    if (!newPolicyName.trim()) return;
    const added = {
      id: `reg-${Date.now()}`,
      code: `CUSTOM-POL-${regulations.length + 1}`,
      title: newPolicyName.trim(),
      category: 'Uploaded Policy',
      chunks: 248,
      lastUpdated: '2026-12-13',
      status: 'Active',
      tags: ['Custom', 'Indexed', 'Vectorized'],
      passages: [
        {
          id: `p-${Date.now()}`,
          article: 'Section 1.1 Mandatory Governance',
          title: newPolicyName.trim(),
          text: `All enterprise systems governed by ${newPolicyName.trim()} must enforce strict encryption, audit logging, and 24-hour incident escalation.`,
          keywords: ['encryption', 'audit', 'breach', 'notification', 'transfer']
        }
      ]
    };
    setRegulations([added, ...regulations]);
    setNewPolicyName('');
    setShowUploadModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Regulatory Knowledge Base (RAG Corpus)</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            4,716 vectorized statutory chunks indexed in pgvector with hybrid BM25 + dense retrieval.
          </p>
        </div>
        <button
          onClick={() => setShowUploadModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 transition"
        >
          <Upload className="h-4 w-4" />
          Upload Internal Policy
        </button>
      </div>

      {/* Live Semantic Search Box */}
      <div className="rounded-2xl border border-indigo-500/30 bg-white dark:bg-slate-900/80 backdrop-blur-xl p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-bold text-indigo-400 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> LIVE SEMANTIC VECTOR RETRIEVAL TESTER
          </span>
          <span className="text-xs text-slate-400">Model: text-embedding-3-large</span>
        </div>

        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={semanticQuery}
            onChange={(e) => setSemanticQuery(e.target.value)}
            placeholder="Query legal obligations (e.g., cross-border transfer, AES-256, AI model training)..."
            className="w-full pl-10 pr-4 py-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            'video call recording consent opt-out',
            'public LLM chatbot source code salary',
            'automated performance scoring promotion manager',
            '30 days transcript deletion retention'
          ].map((chip) => (
            <button
              key={chip}
              onClick={() => setSemanticQuery(chip)}
              className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-500/15 hover:text-indigo-400 transition"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Ranked Passages */}
        <div className="space-y-2.5 pt-2">
          {searching ? (
            <div className="text-xs font-mono text-slate-400">Computing cosine similarity...</div>
          ) : searchResults.length === 0 ? (
            <div className="text-xs text-slate-400">No matching passages found. Try another legal concept.</div>
          ) : (
            searchResults.slice(0, 3).map((res) => (
              <div
                key={res.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono font-bold text-indigo-400">
                    {res.regCode} • {res.article}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/15 text-emerald-500">
                    {res.similarity}% Match
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  “{res.text}”
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Indexed Frameworks Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {regulations.map((reg) => (
          <div
            key={reg.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-bold text-indigo-400">{reg.code}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-500">
                  {reg.status}
                </span>
              </div>
              <h3 className="font-bold text-base">{reg.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{reg.category}</p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {reg.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  >
                    #{t}
                  </span>
                ))}
              </div>
              <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>{reg.chunks.toLocaleString()} chunks</span>
                <span>Updated {reg.lastUpdated}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Upload Policy Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleAddPolicy}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Ingest New Policy Document</h3>
              <button type="button" onClick={() => setShowUploadModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              PolicyPilot automatically chunks, embeds, and activates new policies for real-time agent verification.
            </p>
            <input
              type="text"
              required
              value={newPolicyName}
              onChange={(e) => setNewPolicyName(e.target.value)}
              placeholder="e.g., ISO 42001 AI Management Standard v1.0"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white"
              >
                Embed & Activate
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 10. SCREEN 7: AUDIT LOG & EXPORTABLE CERTIFICATE MODAL
// ============================================================================

function AuditLogScreen({ liveScore, onOpenReportModal }) {
  const [frameworkFilter, setFrameworkFilter] = useState('ALL');

  const filtered = PAST_PROPOSALS.filter((item) =>
    frameworkFilter === 'ALL' ? true : item.frameworks.includes(frameworkFilter)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Immutable Compliance Audit Log</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cryptographically hashed verification trails ready for SOC 2, GDPR Art. 30, and board audits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['ALL', 'GDPR', 'SOC 2', 'HIPAA'].map((fw) => (
            <button
              key={fw}
              onClick={() => setFrameworkFilter(fw)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                frameworkFilter === fw
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {fw}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-3.5 px-4">Audit Hash</th>
                <th className="py-3.5 px-4">Proposal Title</th>
                <th className="py-3.5 px-4">Reviewer</th>
                <th className="py-3.5 px-4">Final Score</th>
                <th className="py-3.5 px-4 text-right">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
              {filtered.map((row, idx) => {
                const score = idx === 0 ? Math.round(liveScore) : row.score;
                return (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-mono text-xs text-indigo-400">{row.hash}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold">{row.title}</div>
                      <div className="text-xs text-slate-400">{row.id} • {row.updated}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-300">{row.reviewer}</td>
                    <td className="py-3.5 px-4 font-mono font-bold">
                      <span className={score >= 90 ? 'text-emerald-500' : 'text-rose-500'}>{score}%</span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => onOpenReportModal({ ...row, score })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20 transition"
                      >
                        <FileCheck className="h-3.5 w-3.5" />
                        Preview Proof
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

function ExportReportModal({ report, doc, violations, onClose }) {
  const [downloaded, setDownloaded] = useState(false);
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
      violationsSummary: Object.values(violations)
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.id}-Compliance-Proof.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-emerald-500" />
            <span className="font-bold">Executive Compliance Proof Certificate</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06]">
            <div>
              <div className="text-xs font-mono text-emerald-500 uppercase">Cryptographic Attestation</div>
              <h3 className="text-lg font-bold mt-0.5">{report.title}</h3>
              <p className="text-xs font-mono text-slate-400 mt-1">
                SHA-256 Proof: {report.hash || '0x9f84c29a771b402d88f1e41b'}
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-extrabold text-emerald-500">{Math.round(report.score)}%</div>
              <div className="text-xs text-slate-400">Compliance Score</div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Clause-by-Clause Audit Lineage
            </h4>
            {doc.clauses.map((c) => {
              const v = c.violationId ? violations[c.violationId] : null;
              const status = v?.status === 'accepted' ? 'Remediated' : v ? 'Flagged' : 'Verified';
              return (
                <div
                  key={c.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                >
                  <span className="font-semibold">{c.section}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-mono ${
                      status === 'Flagged'
                        ? 'bg-rose-500/15 text-rose-500'
                        : 'bg-emerald-500/15 text-emerald-500'
                    }`}
                  >
                    {status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
          <span className="text-xs text-slate-400">
            {downloaded ? '✓ Downloaded JSON Audit Proof' : 'Ready for SOC 2 / Legal Export'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700"
            >
              Close
            </button>
            <button
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Download Signed Proof (.JSON)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 11. COMMAND PALETTE (CMD+K)
// ============================================================================

function CommandPalette({ open, onClose, onNavigate, onRunDemo, onResetDemo, onToggleTheme }) {
  const [query, setQuery] = useState('');

  if (!open) return null;

  const actions = [
    { id: 'ws', label: 'Go to Live Agent Workspace', shortcut: 'G W', run: () => onNavigate('workspace') },
    { id: 'db', label: 'Go to Compliance Dashboard', shortcut: 'G D', run: () => onNavigate('dashboard') },
    { id: 'np', label: 'Create New Proposal / Upload Contract', shortcut: 'G N', run: () => onNavigate('new') },
    { id: 'kb', label: 'Search Regulatory Knowledge Base (RAG)', shortcut: 'G K', run: () => onNavigate('knowledge') },
    { id: 'al', label: 'View Immutable Audit Log', shortcut: 'G A', run: () => onNavigate('audit') },
    { id: 'demo', label: 'Run Live Demo Scenario', shortcut: '▶', run: onRunDemo },
    { id: 'reset', label: 'Reset Demo State to Initial Violations', shortcut: '⇧ D', run: onResetDemo },
    { id: 'theme', label: 'Toggle Dark / Light Theme', shortcut: 'T', run: onToggleTheme }
  ].filter((a) => a.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-slate-950/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <Command className="h-4 w-4 text-indigo-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or jump to screen..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <button onClick={onClose} className="text-xs text-slate-400 hover:text-slate-200">
            ESC
          </button>
        </div>
        <div className="p-2 max-h-72 overflow-y-auto space-y-1">
          {actions.map((act) => (
            <button
              key={act.id}
              onClick={() => {
                act.run();
                onClose();
              }}
              className="w-full px-3 py-2.5 rounded-xl text-left text-sm flex items-center justify-between hover:bg-indigo-600 hover:text-white transition"
            >
              <span>{act.label}</span>
              <kbd className="text-[11px] font-mono opacity-70 px-1.5 py-0.5 rounded bg-slate-200/50 dark:bg-slate-800">
                {act.shortcut}
              </kbd>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 12. MAIN APP SHELL & KEYNOTE AUTO-DEMO ORCHESTRATOR
// ============================================================================

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [screen, setScreen] = useState('landing'); // landing | workspace | dashboard | new | knowledge | audit
  const [doc, setDoc] = useState(INITIAL_PROPOSAL_DOC);
  const [violations, setViolations] = useState(INITIAL_VIOLATIONS);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [reasoningSteps] = useState(INITIAL_REASONING_STEPS);
  const [activeClauseId, setActiveClauseId] = useState('cl-2');
  const [drawerViolationId, setDrawerViolationId] = useState(null);
  const [exportReportData, setExportReportData] = useState(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Auto-Demo Orchestration State
  const [isDemoRunning, setIsDemoRunning] = useState(false);
  const [demoProgressText, setDemoProgressText] = useState('');
  const [activeGraphNode, setActiveGraphNode] = useState('policy');
  const demoTimersRef = useRef([]);

  // Sync Tailwind dark class on root wrapper
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  // Calculate dynamic Compliance Score from violation states
  const complianceScore = useMemo(() => {
    const base = 54;
    const gained = Object.values(violations).reduce(
      (acc, v) => (v.status === 'accepted' ? acc + v.scoreImpact : acc),
      0
    );
    // 54 + 18 + 16 + 9 = 97
    return Math.min(97, base + gained);
  }, [violations]);

  const clearDemoTimers = () => {
    demoTimersRef.current.forEach((t) => clearTimeout(t));
    demoTimersRef.current = [];
  };

  const resetDemoState = useCallback(() => {
    clearDemoTimers();
    setIsDemoRunning(false);
    setDemoProgressText('');
    setDoc(INITIAL_PROPOSAL_DOC);
    setViolations(INITIAL_VIOLATIONS);
    setMessages(INITIAL_MESSAGES);
    setActiveClauseId('cl-2');
    setDrawerViolationId(null);
    setActiveGraphNode('policy');
    showToast('Reset to starting state (Score: 54%, 3 issues flagged)');
  }, [showToast]);

  // Keyboard shortcuts: Cmd+K and Shift+D
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        resetDemoState();
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setDrawerViolationId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetDemoState]);

  const handleAcceptFix = useCallback(
    (violationId) => {
      setViolations((prev) => ({
        ...prev,
        [violationId]: { ...prev[violationId], status: 'accepted' }
      }));
      setDrawerViolationId(null);
      setActiveGraphNode('approve');
      showToast('Redline accepted — Compliance Score recalculated');
    },
    [showToast]
  );

  const handleRejectFix = useCallback(
    (violationId) => {
      setViolations((prev) => ({
        ...prev,
        [violationId]: { ...prev[violationId], status: 'rejected' }
      }));
      setDrawerViolationId(null);
      showToast('Redline rejected — Risk logged in audit trail');
    },
    [showToast]
  );

  const handleAcceptAllFixes = useCallback(() => {
    setViolations((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        next[k] = { ...next[k], status: 'accepted' };
      });
      return next;
    });
    setActiveGraphNode('approve');
    showToast('All AI redlines applied • Proposal verified at 97%');
  }, [showToast]);

  // SIGNATURE "WOW" 25-SECOND AUTO-PLAY DEMO SCENARIO
  const runAutoDemoScenario = useCallback(() => {
    clearDemoTimers();
    setDoc(INITIAL_PROPOSAL_DOC);
    setViolations(INITIAL_VIOLATIONS);
    setMessages(INITIAL_MESSAGES.slice(0, 1));
    setScreen('workspace');
    setIsDemoRunning(true);
    setActiveGraphNode('ingest');
    setDemoProgressText('Step 1/5: Ingesting Employee Remote Work & AI Tool Policy (2026)...');

    const schedule = [
      {
        delay: 1800,
        fn: () => {
          setActiveGraphNode('rag');
          setDemoProgressText('Step 2/5: Policy Agent checking 4,716 GDPR, SOC 2 & EU AI Act rules...');
          setMessages(INITIAL_MESSAGES.slice(0, 2));
          setActiveClauseId('cl-2');
        }
      },
      {
        delay: 4200,
        fn: () => {
          setActiveGraphNode('policy');
          setDemoProgressText('Step 3/5: Flagged unconsented call recording, public LLM leaks & AI bonus scoring...');
          setMessages(INITIAL_MESSAGES);
          setActiveClauseId('cl-3');
        }
      },
      {
        delay: 7000,
        fn: () => {
          setActiveGraphNode('revise');
          setDemoProgressText('Step 4/5: Applying GDPR Art. 6 & 13 Call Recording Consent Redline (54% → 72%)...');
          setViolations((p) => ({ ...p, 'viol-1': { ...p['viol-1'], status: 'accepted' } }));
          setActiveClauseId('cl-2');
        }
      },
      {
        delay: 9800,
        fn: () => {
          setDemoProgressText('Step 4/5: Enforcing Zero-Data-Retention Enterprise AI Endpoints (72% → 88%)...');
          setViolations((p) => ({ ...p, 'viol-2': { ...p['viol-2'], status: 'accepted' } }));
          setActiveClauseId('cl-3');
        }
      },
      {
        delay: 12500,
        fn: () => {
          setDemoProgressText('Step 5/5: Requiring Human Manager Review for Promotions (88% → 97%)...');
          setViolations((p) => ({ ...p, 'viol-3': { ...p['viol-3'], status: 'accepted' } }));
          setActiveClauseId('cl-4');
          setActiveGraphNode('approve');
        }
      },
      {
        delay: 15200,
        fn: () => {
          setIsDemoRunning(false);
          setDemoProgressText('');
          showToast('Verification Complete: Policy remediated from 54% → 97% with cryptographic proof!');
        }
      }
    ];

    demoTimersRef.current = schedule.map((item) => setTimeout(item.fn, item.delay));
  }, [showToast]);

  if (screen === 'landing') {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <LandingScreen
          onLaunchDemo={() => setScreen('workspace')}
          onStartAutoDemo={runAutoDemoScenario}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
        />
      </div>
    );
  }

  const navItems = [
    { id: 'workspace', label: 'Agent Workspace', icon: ShieldCheck },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'new', label: 'New Proposal', icon: PlusCircle },
    { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
    { id: 'audit', label: 'Audit Log', icon: History }
  ];

  const activeViolation = drawerViolationId ? violations[drawerViolationId] : null;
  const activeClauseForDrawer = activeViolation
    ? doc.clauses.find((c) => c.id === activeViolation.clauseId)
    : null;

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F19] dark:text-slate-100 flex flex-col">
        {/* Persistent Top Navigation Shell */}
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/90 bg-white/85 dark:bg-[#0B0F19]/85 backdrop-blur-xl">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            {/* Brand + Nav Links */}
            <div className="flex items-center gap-6">
              <button
                onClick={() => setScreen('landing')}
                className="flex items-center gap-2.5 text-left"
              >
                <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/25">
                  <ShieldCheck className="h-4 w-4 text-white" />
                </div>
                <span className="font-bold text-lg tracking-tight">PolicyPilot</span>
              </button>

              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = screen === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setScreen(item.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                        active
                          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCmdOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900 text-slate-500 hover:border-indigo-500/50 transition"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Command</span>
                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-800">⌘K</kbd>
              </button>

              <button
                onClick={resetDemoState}
                title="Reset Scenario (Shift+D)"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                onClick={() => setDarkMode(!darkMode)}
                aria-label="Toggle color theme"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
              </button>
            </div>
          </div>

          {/* Mobile Nav Bar */}
          <div className="flex md:hidden overflow-x-auto px-4 py-2 gap-1.5 border-t border-slate-200 dark:border-slate-800">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setScreen(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 flex items-center gap-1.5 ${
                    screen === item.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Live Auto-Demo Floating Banner */}
        {isDemoRunning && (
          <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 text-white px-4 py-2.5 text-xs sm:text-sm font-medium flex flex-wrap items-center justify-center gap-4 shadow-lg">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 animate-spin" />
              {demoProgressText}
            </span>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs sm:text-sm font-semibold shadow-2xl border border-white/10 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
            {toast}
          </div>
        )}

        {/* Active Screen Viewport */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
          {screen === 'workspace' && (
            <LiveWorkspaceScreen
              doc={doc}
              violations={violations}
              messages={messages}
              reasoningSteps={reasoningSteps}
              complianceScore={complianceScore}
              activeClauseId={activeClauseId}
              setActiveClauseId={setActiveClauseId}
              onOpenViolation={(vId) => setDrawerViolationId(vId)}
              onAcceptAllFixes={handleAcceptAllFixes}
              onRunAutoDemo={runAutoDemoScenario}
              isDemoRunning={isDemoRunning}
              activeGraphNode={activeGraphNode}
              onOpenExportModal={() =>
                setExportReportData({
                  id: doc.id,
                  title: doc.title,
                  score: complianceScore,
                  hash: '0x9f84c29a771b402d88f1e41b'
                })
              }
            />
          )}

          {screen === 'dashboard' && (
            <DashboardScreen
              liveScore={complianceScore}
              onOpenWorkspace={() => setScreen('workspace')}
              onNavigate={setScreen}
            />
          )}

          {screen === 'new' && (
            <NewProposalScreen
              onCompleteToWorkspace={() => {
                resetDemoState();
                setScreen('workspace');
                showToast('New proposal analyzed — 4 compliance items flagged for review');
              }}
            />
          )}

          {screen === 'knowledge' && <KnowledgeBaseScreen />}

          {screen === 'audit' && (
            <AuditLogScreen
              liveScore={complianceScore}
              onOpenReportModal={(row) => setExportReportData(row)}
            />
          )}
        </main>

        {/* Violation Detail Slide-Over Drawer */}
        <ViolationDetailDrawer
          violation={activeViolation}
          clause={activeClauseForDrawer}
          onClose={() => setDrawerViolationId(null)}
          onAcceptFix={handleAcceptFix}
          onRejectFix={handleRejectFix}
        />

        {/* Export Certificate Modal */}
        <ExportReportModal
          report={exportReportData}
          doc={doc}
          violations={violations}
          onClose={() => setExportReportData(null)}
        />

        {/* Cmd+K Command Palette */}
        <CommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          onNavigate={setScreen}
          onRunDemo={runAutoDemoScenario}
          onResetDemo={resetDemoState}
          onToggleTheme={() => setDarkMode((d) => !d)}
        />
      </div>
    </div>
  );
}