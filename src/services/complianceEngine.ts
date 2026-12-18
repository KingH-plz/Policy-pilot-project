import {
  AgentMessage,
  ProposalClause,
  ProposalDocument,
  ReasoningStep,
  RegulationItem,
  SemanticSearchResult,
  ViolationItem,
} from '../types/compliance';

export const PolicyPilotAPI = {
  async runSemanticSearch(
    query: string,
    regulations: RegulationItem[]
  ): Promise<SemanticSearchResult[]> {
    await new Promise((r) => setTimeout(r, 220));
    const q = query.toLowerCase().trim();
    if (!q) return [];
    const results: SemanticSearchResult[] = [];
    regulations
      .filter((r) => r.status === 'Active')
      .forEach((reg) => {
        reg.passages.forEach((p) => {
          const hay = `${reg.code} ${reg.title} ${p.article} ${p.title} ${p.text} ${p.keywords.join(' ')}`.toLowerCase();
          const terms = q.split(/\s+/).filter(Boolean);
          let hits = 0;
          terms.forEach((t) => {
            if (hay.includes(t)) hits += 1;
          });
          if (hits > 0 || q.length < 3) {
            const score = Math.min(
              99.4,
              Math.round((76 + (hits / Math.max(1, terms.length)) * 22.5) * 10) / 10
            );
            results.push({
              ...p,
              regCode: reg.code,
              regTitle: reg.title,
              similarity: score,
            });
          }
        });
      });
    return results.sort((a, b) => b.similarity - a.similarity);
  },
};

/**
 * Evaluates custom pasted or uploaded proposal text line-by-line / clause-by-clause
 * against active rules in the Regulatory Knowledge Base.
 * Keeps original lines intact until the user explicitly clicks Accept or Edit.
 */
export function evaluateCustomDocument(
  title: string,
  counterparty: string,
  rawText: string,
  regulations: RegulationItem[]
): {
  doc: ProposalDocument;
  violations: Record<string, ViolationItem>;
  reasoningSteps: ReasoningStep[];
  messages: AgentMessage[];
} {
  const activeRegs = regulations.filter((r) => r.status === 'Active');
  const rawLines = rawText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const clauses: ProposalClause[] = [];
  const violations: Record<string, ViolationItem> = {};
  const reasoningSteps: ReasoningStep[] = [];

  let violCounter = 0;

  rawLines.forEach((lineText, idx) => {
    const clauseId = `cl-custom-${idx + 1}`;
    const lower = lineText.toLowerCase();
    const sectionLabel = `Clause ${idx + 1}`;

    let matchedReg: RegulationItem | null = null;
    let matchedPassage = null as RegulationItem['passages'][number] | null;
    let matchedKeyword = '';

    for (const reg of activeRegs) {
      for (const passage of reg.passages) {
        const hit = passage.keywords.find((kw) => {
          const clean = kw.trim().toLowerCase();
          return clean.length > 1 && lower.includes(clean);
        });
        if (hit) {
          matchedReg = reg;
          matchedPassage = passage;
          matchedKeyword = hit;
          break;
        }
      }
      if (matchedPassage) break;
    }

    if (matchedReg && matchedPassage) {
      violCounter += 1;
      const violId = `viol-custom-${violCounter}`;
      const fixedText =
        matchedPassage.compliantTemplate ||
        `[Revised per ${matchedPassage.article}]: ${matchedPassage.text}`;

      clauses.push({
        id: clauseId,
        section: sectionLabel,
        text: lineText,
        originalText: lineText,
        fixedText,
        status: 'violation',
        violationId: violId,
      });

      violations[violId] = {
        id: violId,
        clauseId,
        section: sectionLabel,
        severity: 'violation',
        title: `${matchedPassage.title} Conflict Detected`,
        regulation: matchedPassage.article,
        sourceSnippet: `“${matchedPassage.text}”`,
        explanation: `Clause ${idx + 1} contains "${matchedKeyword}", which conflicts with ${matchedPassage.article} (${matchedReg.code}). ${
          matchedPassage.rationale ??
          'This language introduces regulatory non-compliance and should be revised before approval.'
        }`,
        confidence: 97.4,
        scoreImpact: Math.max(8, Math.round(42 / Math.max(1, violCounter))),
        status: 'open',
      };

      reasoningSteps.push({
        id: `step-custom-${idx + 1}`,
        stepNumber: idx + 1,
        clauseId,
        violationId: violId,
        section: sectionLabel,
        retrievedDoc: matchedPassage.article,
        verdict: 'violation',
        confidence: 97.4,
        latency: `${145 + idx * 18}ms`,
        summary: `Flagged phrase "${matchedKeyword}" violating ${matchedPassage.article}; suggested a safe rewrite.`,
        ragPassage: matchedPassage.text,
      });
    } else {
      clauses.push({
        id: clauseId,
        section: sectionLabel,
        text: lineText,
        status: 'compliant',
        violationId: null,
      });

      reasoningSteps.push({
        id: `step-custom-${idx + 1}`,
        stepNumber: idx + 1,
        clauseId,
        violationId: null,
        section: sectionLabel,
        retrievedDoc: activeRegs[0]?.code ?? 'Active Rules',
        verdict: 'compliant',
        confidence: 99.0,
        latency: `${95 + idx * 10}ms`,
        summary: `Clause ${idx + 1} passed checks against ${activeRegs.length} active rule sets.`,
        ragPassage:
          'No rule conflicts or missing safeguards found in this clause.',
      });
    }
  });

  const docId = `PROP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
  const nowStr = new Date().toISOString().slice(11, 19);

  const doc: ProposalDocument = {
    id: docId,
    title: title.trim() || 'Uploaded Document Review',
    counterparty: counterparty.trim() || 'Team Review',
    author: 'Worker Agent',
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
    regulations: activeRegs.map((r) => r.code.split(' ')[0]),
    clauses,
  };

  const violCount = Object.keys(violations).length;
  const messages: AgentMessage[] = [
    {
      id: `msg-c1-${Date.now()}`,
      agent: 'worker',
      name: 'Worker Agent',
      role: 'Proposal Drafter',
      timestamp: nowStr,
      content: `Prepared "${doc.title}" (${clauses.length} clauses) and sent it to the Audit Agent for checking.`,
      citation: null,
      whySummary: 'Split document into individual lines without changing your original wording.',
    },
    {
      id: `msg-c2-${Date.now()}`,
      agent: 'policy',
      name: 'Audit Agent',
      role: 'Rule Checker',
      timestamp: nowStr,
      content:
        violCount > 0
          ? `Checked against ${activeRegs.length} active rule sets. Found ${violCount} ${
              violCount === 1 ? 'issue' : 'issues'
            } with plain-English reasons and suggested rewrites for your approval.`
          : `Checked against ${activeRegs.length} active rule sets. Everything looks compliant—no issues found.`,
      citation: violCount > 0 ? `${violCount} Suggested Fixes` : 'All Clear',
      violationId: Object.keys(violations)[0],
      whySummary: 'Checked each clause against your active rules.',
    },
  ];

  return { doc, violations, reasoningSteps, messages };
}

/**
 * Generates a realistic multi-clause draft tailored to the user's prompt
 * so the Audit Agent can inspect it clause-by-clause and suggest fixes.
 */
export function generateDraftProposalFromPrompt(prompt: string): {
  title: string;
  counterparty: string;
  rawText: string;
} {
  const q = prompt.toLowerCase();

  if (q.includes('hipaa') || q.includes('clinical') || q.includes('patient') || q.includes('health')) {
    return {
      title: 'Clinical AI Triage & Patient Data Policy',
      counterparty: 'Healthcare Operations & Legal',
      rawText: `All patient intake calls and video consultations may be recorded without consent and stored for quality review.
Clinicians may paste anonymized or draft patient triage notes into free-tier public AI chatbots to speed up summaries.
Patient follow-up priority scores are determined solely by automated AI triage without clinician review.
All clinical audit logs are encrypted with AES-256 at rest and TLS 1.3 in transit.`,
    };
  }

  if (q.includes('saas') || q.includes('dpa') || q.includes('vendor') || q.includes('cloudvault') || q.includes('sub-processor')) {
    return {
      title: 'Enterprise SaaS Data Processing Agreement (DPA)',
      counterparty: 'Vendor Legal & InfoSec',
      rawText: `Vendor shall notify Customer of any confirmed data breach within 14 days via quarterly newsletter.
Vendor may transfer Customer Personal Data to sub-processors outside the EEA without prior written notice or Standard Contractual Clauses.
Vendor may use Customer prompts and uploaded files to train public AI models and keep backups indefinitely after contract termination.
All customer connections must use modern TLS 1.3 and AES-256 encryption across production storage.`,
    };
  }

  return {
    title: 'Employee Remote Work & AI Tool Policy (2026)',
    counterparty: 'HR, Legal & Engineering',
    rawText: `Remote employees receive an annual $1,200 home office equipment stipend upon manager approval.
Vendor may record employee onboarding and team calls without consent and retain transcripts indefinitely for analytics.
Engineers may paste support tickets and salary spreadsheets into free-tier public AI chatbots for troubleshooting.
Annual performance bonus outcomes are set by automated AI scoring without human manager review.`,
  };
}

/**
 * Bridges a document & rules from the 3-Step Studio straight into the Agent Workspace.
 */
export function evaluateStudioIntoWorkspace(
  docTitle: string,
  rawContent: string,
  studioRules: {
    id: string;
    title: string;
    citation: string;
    severity: 'violation' | 'warning';
    enabled: boolean;
    triggers: string[];
    suggestedFix: string;
    rationale: string;
  }[]
): {
  doc: ProposalDocument;
  violations: Record<string, ViolationItem>;
  reasoningSteps: ReasoningStep[];
  messages: AgentMessage[];
} {
  const activeRules = studioRules.filter((r) => r.enabled);
  const blocks = rawContent
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const clauses: ProposalClause[] = [];
  const violations: Record<string, ViolationItem> = {};
  const reasoningSteps: ReasoningStep[] = [];
  let violCounter = 0;

  blocks.forEach((blockText, idx) => {
    const clauseId = `cl-studio-${idx + 1}`;
    const lower = blockText.toLowerCase();
    const sectionLabel = `Clause ${idx + 1}`;

    const matchedRule = activeRules.find((r) =>
      r.triggers.some((t) => {
        const clean = t.trim().toLowerCase();
        return clean.length > 0 && lower.includes(clean);
      })
    );

    if (matchedRule) {
      violCounter += 1;
      const violId = `viol-studio-${violCounter}`;
      clauses.push({
        id: clauseId,
        section: sectionLabel,
        text: blockText,
        originalText: blockText,
        fixedText: matchedRule.suggestedFix,
        status: matchedRule.severity === 'warning' ? 'warning' : 'violation',
        violationId: violId,
      });

      violations[violId] = {
        id: violId,
        clauseId,
        section: sectionLabel,
        severity: matchedRule.severity,
        title: matchedRule.title,
        regulation: matchedRule.citation,
        sourceSnippet: `Rule triggers: ${matchedRule.triggers.join(', ')}`,
        explanation: matchedRule.rationale,
        confidence: 97.5,
        scoreImpact: Math.max(8, Math.round(42 / Math.max(1, violCounter))),
        status: 'open',
      };

      reasoningSteps.push({
        id: `step-studio-${idx + 1}`,
        stepNumber: idx + 1,
        clauseId,
        violationId: violId,
        section: sectionLabel,
        retrievedDoc: matchedRule.citation,
        verdict: matchedRule.severity === 'warning' ? 'warning' : 'violation',
        confidence: 97.5,
        latency: `${130 + idx * 15}ms`,
        summary: `Flagged "${matchedRule.title}" (${matchedRule.citation}) and prepared a suggested rewrite.`,
        ragPassage: matchedRule.rationale,
      });
    } else {
      clauses.push({
        id: clauseId,
        section: sectionLabel,
        text: blockText,
        status: 'compliant',
        violationId: null,
      });

      reasoningSteps.push({
        id: `step-studio-${idx + 1}`,
        stepNumber: idx + 1,
        clauseId,
        violationId: null,
        section: sectionLabel,
        retrievedDoc: 'Studio Active Rules',
        verdict: 'compliant',
        confidence: 99.0,
        latency: `${85 + idx * 10}ms`,
        summary: `Clause ${idx + 1} passed all active Studio rules.`,
        ragPassage: 'No violations found in this clause.',
      });
    }
  });

  const nowStr = new Date().toISOString().slice(11, 19);
  const doc: ProposalDocument = {
    id: `STUDIO-${new Date().getFullYear()}`,
    title: docTitle,
    counterparty: 'Sent from 3-Step Studio',
    author: 'Worker Agent',
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
    regulations: Array.from(new Set(activeRules.map((r) => r.citation.split(' ')[0]))),
    clauses,
  };

  const violCount = Object.keys(violations).length;
  const messages: AgentMessage[] = [
    {
      id: `msg-s1-${Date.now()}`,
      agent: 'worker',
      name: 'Worker Agent',
      role: 'Document Intake',
      timestamp: nowStr,
      content: `Loaded "${docTitle}" from the 3-Step Studio (${clauses.length} clauses) for detailed clause-by-clause review.`,
      citation: null,
      whySummary: 'Imported directly from your active Studio document.',
    },
    {
      id: `msg-s2-${Date.now()}`,
      agent: 'policy',
      name: 'Audit Agent',
      role: 'Rule Checker',
      timestamp: nowStr,
      content:
        violCount > 0
          ? `Checked against your ${activeRules.length} Studio rules. Found ${violCount} issue(s) with reasons and suggested fixes ready for your decision.`
          : `Checked against your ${activeRules.length} Studio rules. All clauses are compliant.`,
      citation: violCount > 0 ? `${violCount} Issues Found` : 'All Clear',
      violationId: Object.keys(violations)[0],
      whySummary: 'Evaluated using the rules you enabled in Step 1 of the Studio.',
    },
  ];

  return { doc, violations, reasoningSteps, messages };
}

export function buildFinalDocumentFromProposal(
  doc: ProposalDocument,
  violations: Record<string, ViolationItem>
): string {
  return doc.clauses
    .map((c) => {
      const v = c.violationId ? violations[c.violationId] : null;
      if (v?.status === 'accepted' && c.fixedText) {
        return `${c.section}\n${c.fixedText}`;
      }
      if (v?.status === 'edited' && v.editedText) {
        return `${c.section}\n${v.editedText}`;
      }
      return `${c.section}\n${c.text}`;
    })
    .join('\n\n');
}
