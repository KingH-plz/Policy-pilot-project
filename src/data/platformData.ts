import {
  AgentMessage,
  PastProposalRow,
  ProposalDocument,
  ReasoningStep,
  RegulationItem,
  ViolationItem,
} from '../types/compliance';

export const INITIAL_REGULATIONS: RegulationItem[] = [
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
        keywords: ['recording', 'without consent', 'opt-out', 'video calls', 'slack', 'transcribe'],
        compliantTemplate:
          'Automated meeting recording or transcription shall display an explicit participant consent banner prior to capture, provide an accessible opt-out control, and purge raw recordings within 30 calendar days.',
        rationale:
          'Recording workplace calls without explicit prior notice or an opt-out violates GDPR transparency and consent requirements.',
      },
      {
        id: 'p-gdpr-28',
        article: 'GDPR Art. 28(3)(g)',
        title: 'Processor Deletion & Return Obligations',
        text: 'At the choice of the controller, the processor shall delete or return all the personal data to the controller after the end of the provision of services relating to processing, and deletes existing copies within 30 calendar days unless Union or Member State law requires storage.',
        keywords: ['indefinitely', 'retain permanently', 'forever', 'unlimited retention', 'model training'],
        compliantTemplate:
          'Upon termination or expiration of services, all personal data and existing copies shall be securely returned or purged within thirty (30) calendar days.',
        rationale:
          'Indefinite data retention violates storage limitation and processor deletion mandates under GDPR Article 28.',
      },
    ],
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
        keywords: ['public ai', 'free-tier public', 'plaintext', 'unencrypted', 'salary spreadsheets', 'without encryption'],
        compliantTemplate:
          'Confidential records, customer PII, source code, and compensation data shall be encrypted with AES-256 and processed exclusively through Enterprise Zero-Data-Retention (ZDR) endpoints.',
        rationale:
          'Unencrypted storage or submitting internal records to public consumer AI tools exposes confidential IP and PII.',
      },
    ],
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
        keywords: ['without prior notice', 'sole discretion', '30 days', 'thirty days', 'without baa'],
        compliantTemplate:
          'Any subcontractor or sub-processor handling regulated data requires prior written authorization, executed BAA flow-down terms, and 72-hour breach notification.',
        rationale:
          'Delegating regulated workloads without written BAA assurances and timely incident notice breaches HIPAA safeguard rules.',
      },
    ],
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
        keywords: ['without manager review', 'automated scoring', 'promotion decisions', 'bonus', 'responsiveness scores'],
        compliantTemplate:
          'Automated workplace metrics may only inform aggregate wellness insights; all compensation, bonus, and promotion decisions require documented human manager review.',
        rationale:
          'Using automated AI metadata scoring directly for pay or promotion decisions without human review triggers high-risk EU AI Act restrictions.',
      },
    ],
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
        keywords: ['public wi-fi', 'without vpn', 'personal laptop', 'disclaims all liability'],
        compliantTemplate:
          'Remote work must use managed endpoints over enterprise VPN, and collaboration telemetry shall remain anonymized in aggregate form.',
        rationale:
          'Unsecured public Wi-Fi, personal device PII storage, or unreviewed telemetry violates internal corporate security and HR standards.',
      },
    ],
  },
];

export const INITIAL_PROPOSAL_DOC: ProposalDocument = {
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
      violationId: null,
    },
    {
      id: 'cl-2',
      section: '2.1 Auto-Recording All Calls & Slack Huddles',
      text: 'The company’s AI meeting bot will automatically record, transcribe, and store all employee internal video calls and Slack huddles without prior individual consent or opt-out controls.',
      originalText:
        'The company’s AI meeting bot will automatically record, transcribe, and store all employee internal video calls and Slack huddles without prior individual consent or opt-out controls.',
      fixedText:
        'The AI meeting assistant shall display an explicit participant consent banner prior to recording, provide a one-click opt-out toggle for any attendee, and automatically purge raw audio and transcripts after 30 days.',
      status: 'violation',
      violationId: 'viol-1',
    },
    {
      id: 'cl-3',
      section: '3.2 Public LLM Training & Daily Task Prompts',
      text: 'Employees may paste customer support tickets, internal code snippets, and HR salary spreadsheets into free-tier public AI chatbots to speed up daily tasks.',
      originalText:
        'Employees may paste customer support tickets, internal code snippets, and HR salary spreadsheets into free-tier public AI chatbots to speed up daily tasks.',
      fixedText:
        'Employees shall exclusively use Acme-approved Enterprise Zero-Data-Retention (ZDR) AI endpoints with AES-256 encryption, and are strictly prohibited from pasting customer PII, proprietary source code, or HR salary records into public consumer chatbots.',
      status: 'violation',
      violationId: 'viol-2',
    },
    {
      id: 'cl-4',
      section: '4.3 Automated Performance Scoring & Promotions',
      text: 'Monthly AI-generated responsiveness scores from Slack and email metadata will be used directly in annual bonus and promotion decisions without manager review.',
      originalText:
        'Monthly AI-generated responsiveness scores from Slack and email metadata will be used directly in annual bonus and promotion decisions without manager review.',
      fixedText:
        'Communication metadata metrics shall be used strictly in anonymized, aggregate form for team wellness insights; all annual bonus and promotion decisions require documented human-in-the-loop manager evaluation.',
      status: 'warning',
      violationId: 'viol-3',
    },
    {
      id: 'cl-5',
      section: '5.1 Core Collaboration Hours & Async-First Norms',
      text: 'Distributed teams shall maintain a 4-hour daily overlap window (09:00–13:00 EST / 14:00–18:00 GMT) for synchronous standups while protecting focus blocks from non-urgent meeting invites.',
      status: 'compliant',
      violationId: null,
    },
  ],
};

export const INITIAL_VIOLATIONS: Record<string, ViolationItem> = {
  'viol-1': {
    id: 'viol-1',
    clauseId: 'cl-2',
    section: '2.1 Auto-Recording All Calls & Slack Huddles',
    severity: 'violation',
    title: 'Unconsented Workplace Call Recording Violates GDPR Notice & Opt-Out Rules',
    regulation: 'GDPR Art. 6(1)(a) & Art. 13',
    sourceSnippet:
      '“Continuous or automated recording and transcription of employee video calls and workplace messaging requires an explicit lawful basis, prior transparent notice under Article 13, an accessible opt-out control, and strict storage limitation (maximum 30 days).”',
    explanation:
      'Silently recording and storing every employee video call and Slack huddle without prior notice or an opt-out toggle violates EU employee privacy rights under GDPR Articles 6 and 13, risking Works Council blocks and regulatory fines.',
    confidence: 99.1,
    scoreImpact: 18,
    status: 'open',
  },
  'viol-2': {
    id: 'viol-2',
    clauseId: 'cl-3',
    section: '3.2 Public LLM Training & Daily Task Prompts',
    severity: 'violation',
    title: 'Sensitive Data Exposure to Public Consumer AI Models',
    regulation: 'SOC 2 CC6.1 & Confidentiality Policy',
    sourceSnippet:
      '“Confidential corporate records, customer PII, source code, and HR compensation data must never be transmitted to unvetted public consumer AI tools that retain prompts for model training. Only enterprise Zero-Data-Retention (ZDR) endpoints are permitted.”',
    explanation:
      'Allowing staff to paste customer support tickets, source code, and salary spreadsheets into free public chatbots leaks confidential IP and PII into external training pipelines, breaching SOC 2 CC6.1 confidentiality controls.',
    confidence: 98.7,
    scoreImpact: 16,
    status: 'open',
  },
  'viol-3': {
    id: 'viol-3',
    clauseId: 'cl-4',
    section: '4.3 Automated Performance Scoring & Promotions',
    severity: 'warning',
    title: 'Unreviewed Automated HR Scoring Triggers High-Risk AI Act Safeguards',
    regulation: 'EU AI Act Art. 50 & Internal HR Policy §4.2',
    sourceSnippet:
      '“AI systems used in employment, worker management, or evaluating performance and promotion eligibility require meaningful human-in-the-loop oversight. Automated metadata scoring alone shall not determine employee compensation or promotion outcomes.”',
    explanation:
      'Tying Slack and email response-time scores directly to bonuses and promotions without manager review classifies the tool as high-risk workplace AI under the EU AI Act and violates Acme’s Internal HR Policy §4.2.',
    confidence: 95.8,
    scoreImpact: 9,
    status: 'open',
  },
};

export const INITIAL_MESSAGES: AgentMessage[] = [
  {
    id: 'msg-1',
    agent: 'worker',
    name: 'Worker Agent',
    role: 'Policy Drafter',
    timestamp: '15:10:04',
    content:
      'Drafted the 2026 Employee Remote Work & AI Productivity Tool Policy for US & EU teams (5 sections covering stipends, AI meeting assistants, LLM usage, and collaboration norms). Submitting to Policy Agent for audit.',
    citation: null,
    whySummary: 'Generated from People Ops Request #412 using standard employee handbook structure.',
  },
  {
    id: 'msg-2',
    agent: 'policy',
    name: 'Policy Agent',
    role: 'RAG Compliance Verifier',
    timestamp: '15:10:07',
    content:
      'Audit complete across 4,716 regulatory passages. Flagged 2 critical violations and 1 workplace AI warning: Section 2.1 auto-records calls without consent/opt-out (GDPR Art. 6 & 13), and Section 3.2 permits pasting code & salary sheets into public chatbots (SOC 2 CC6.1).',
    citation: 'GDPR Art. 6 & 13 • SOC 2 CC6.1',
    violationId: 'viol-1',
    whySummary: 'Matched against GDPR workplace surveillance guidance and SOC 2 CC6.1 confidentiality rules.',
  },
  {
    id: 'msg-3',
    agent: 'policy',
    name: 'Policy Agent',
    role: 'RAG Compliance Verifier',
    timestamp: '15:10:09',
    content:
      'Section 4.3 also uses AI Slack/email responsiveness scores directly for bonuses and promotions without manager review—triggering EU AI Act Art. 50 human-oversight rules and Internal HR Policy §4.2.',
    citation: 'EU AI Act Art. 50 • HR Policy §4.2',
    violationId: 'viol-3',
    whySummary: 'High-risk workplace decisioning requires human-in-the-loop manager review.',
  },
  {
    id: 'msg-4',
    agent: 'worker',
    name: 'Worker Agent',
    role: 'Policy Drafter',
    timestamp: '15:10:12',
    content:
      'Understood. I have prepared 3 compliant redlines: adding explicit recording consent banners + 30-day auto-delete, restricting prompts to Enterprise Zero-Data-Retention (ZDR) endpoints, and requiring manager review for all bonus/promotion decisions.',
    citation: '3 Redlines Ready',
    violationId: 'viol-1',
    whySummary: 'Synthesized compliant policy clauses grounded in retrieved statutory articles.',
  },
];

export const INITIAL_REASONING_STEPS: ReasoningStep[] = [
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
    summary:
      'Annual $1,200 remote equipment reimbursement policy complies with global tax-exempt stipend guidelines.',
    ragPassage:
      'Remote workstation stipends up to $1,500/yr with receipt verification are pre-approved across US and EU entities.',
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
    summary:
      'Recording internal video calls & Slack huddles without prior notice or opt-out violates GDPR transparency rules.',
    ragPassage:
      'Automated recording of employee video calls requires an explicit lawful basis, prior transparent notice under Article 13, and an accessible opt-out control.',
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
    summary:
      'Pasting customer tickets, source code, and salary data into free public chatbots leaks confidential IP.',
    ragPassage:
      'Confidential corporate records, customer PII, source code, and HR compensation data must never be transmitted to unvetted public consumer AI tools.',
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
    summary:
      'Using Slack/email AI responsiveness scores directly for bonuses & promotions lacks human manager oversight.',
    ragPassage:
      'Automated metadata scoring alone shall not determine employee compensation or promotion outcomes without documented manager evaluation.',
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
    summary:
      '4-hour overlap window respects EU Working Time Directive rest periods and async focus guidelines.',
    ragPassage:
      'Cross-Atlantic collaboration windows must not exceed 4 overlapping hours per day.',
  },
];

export const PAST_PROPOSALS: PastProposalRow[] = [
  {
    id: 'PROP-2026-089',
    title: 'Employee Remote Work & AI Productivity Tool Policy (2026)',
    category: 'HR & AI Policy',
    frameworks: ['GDPR', 'SOC 2', 'EU AI Act'],
    score: 54,
    status: 'Violations Flagged',
    updated: 'Just now',
    reviewer: 'Policy Agent v2.4',
    hash: '0x9f84c2...e41b',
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
    hash: '0x3a71d9...88f0',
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
    hash: '0x7c12b4...19a2',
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
    hash: '0x5e90a1...44c7',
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
    hash: '0x1d44f8...90b3',
  },
];

export const TREND_DATA = [
  { day: 'Nov 15', score: 86, caught: 14 },
  { day: 'Nov 20', score: 88, caught: 19 },
  { day: 'Nov 25', score: 85, caught: 22 },
  { day: 'Nov 30', score: 91, caught: 17 },
  { day: 'Dec 04', score: 93, caught: 12 },
  { day: 'Dec 09', score: 95, caught: 9 },
  { day: 'Dec 13', score: 97, caught: 6 },
];

export const VIOLATION_DONUT = [
  { label: 'GDPR Privacy', count: 128, pct: 41, color: '#6366F1' },
  { label: 'SOC 2 Security', count: 84, pct: 27, color: '#10B981' },
  { label: 'HIPAA / PHI', count: 56, pct: 18, color: '#F59E0B' },
  { label: 'Internal SLA', count: 44, pct: 14, color: '#F43F5E' },
];
