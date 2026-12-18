import {
  PendingAiRuleProposal,
  StudioClauseEvaluation,
  StudioDocument,
  StudioPolicyAgent,
  StudioRule,
} from '../types/compliance';

export const STARTER_POLICY_AGENTS: StudioPolicyAgent[] = [
  {
    id: 'agent-gdpr',
    name: 'GDPR Privacy Agent',
    sourceDocName: 'GDPR_Core_Playbook.txt',
    description: 'Checks breach deadlines, sub-processor notice, and data transfers.',
    createdAt: 'Built-in',
  },
  {
    id: 'agent-security',
    name: 'AI & Security Agent',
    sourceDocName: 'InfoSec_AI_Policy.txt',
    description: 'Blocks public AI training, long retention, and weak encryption.',
    createdAt: 'Built-in',
  },
];

export const STARTER_STUDIO_RULES: Record<string, StudioRule> = {
  gdpr_breach: {
    id: 'rule-gdpr-33',
    title: '72-Hour Breach Notification SLA',
    citation: 'GDPR Art. 33(1)',
    severity: 'violation',
    enabled: true,
    triggers: ['10 business days', 'ten (10) business days', '14 days', '30 days after'],
    suggestedFix:
      'In the event of a confirmed Personal Data Breach, Processor shall notify Controller without undue delay and no later than twenty-four (24) hours after detection.',
    rationale:
      'Delayed breach notice prevents the Controller from meeting mandatory 72-hour regulatory reporting deadlines.',
    agentId: 'agent-gdpr',
    agentName: 'GDPR Privacy Agent',
  },
  gdpr_transfers: {
    id: 'rule-gdpr-28-44',
    title: 'Prior Sub-Processor Approval & Transfer Safeguards',
    citation: 'GDPR Art. 28(2) & Art. 44',
    severity: 'violation',
    enabled: true,
    triggers: ['without prior written notice', 'singapore', 'unapproved sub-processor', 'third country'],
    suggestedFix:
      'Processor shall obtain prior written authorization from Controller at least 30 days before engaging any sub-processor and shall execute EU Standard Contractual Clauses for cross-border transfers.',
    rationale:
      'Unilateral sub-processor onboarding and unguarded third-country transfers violate GDPR processor and transfer rules.',
    agentId: 'agent-gdpr',
    agentName: 'GDPR Privacy Agent',
  },
  ai_training: {
    id: 'rule-sec-09',
    title: 'Zero AI Model Training & Post-Termination Erasure',
    citation: 'CORP-SEC-09 & GDPR Art. 28(3)(g)',
    severity: 'violation',
    enabled: true,
    triggers: ['model training', 'train machine learning', '24 months', 'twenty-four (24) months'],
    suggestedFix:
      'Customer Data shall never be used to train or fine-tune machine learning models, and all Personal Data shall be permanently deleted within 30 days of termination.',
    rationale:
      'Retaining data for 24 months or using it for model training violates data minimization, erasure duties, and internal AI governance.',
    agentId: 'agent-security',
    agentName: 'AI & Security Agent',
  },
  soc2_encryption: {
    id: 'rule-soc2-cc6',
    title: 'Plaintext or Weak Transport Encryption Warning',
    citation: 'SOC 2 CC6.1',
    severity: 'warning',
    enabled: true,
    triggers: ['http://', 'tls 1.0', 'tls 1.1', 'unencrypted'],
    suggestedFix:
      'All data in transit must be encrypted using TLS 1.3 and data at rest protected with AES-256 encryption.',
    rationale:
      'Legacy or unencrypted transport protocols weaken confidentiality controls under SOC 2.',
    agentId: 'agent-security',
    agentName: 'AI & Security Agent',
  },
};

export const STARTER_STUDIO_DOCUMENTS: StudioDocument[] = [
  {
    id: 'doc-risky-dpa',
    name: 'CloudPulse_Master_DPA_v1.txt',
    tag: 'Risky DPA (Score 54)',
    content: [
      '1. Scope of Processing: Processor shall process telemetry data strictly on documented instructions from Controller for analytics delivery.',
      '2. Sub-Processors & Transfers: Processor may engage sub-processors and transfer data to affiliate servers in Singapore without prior written notice to Controller.',
      '3. Incident Reporting: Processor shall notify Controller of any confirmed Personal Data Breach within ten (10) business days after internal forensics conclude.',
      '4. Retention & AI Training: Processor may retain raw event logs for twenty-four (24) months for model training and internal benchmarking.',
    ].join('\n\n'),
  },
  {
    id: 'doc-compliant-msa',
    name: 'Verified_Enterprise_MSA_v3.txt',
    tag: 'Compliant MSA (Score 100)',
    content: [
      '1. Scope of Processing: Processor shall process Personal Data strictly on documented instructions from Controller.',
      '2. Sub-Processors & Transfers: Processor shall obtain prior written authorization from Controller at least 30 days before engaging any sub-processor and execute EU Standard Contractual Clauses.',
      '3. Incident Reporting: Processor shall notify Controller without undue delay and within 24 hours of confirming a Personal Data Breach.',
      '4. Retention & Erasure: Customer Data is strictly excluded from model training and permanently deleted within 30 days of termination.',
    ].join('\n\n'),
  },
  {
    id: 'doc-vendor-sow',
    name: 'Analytics_Vendor_SOW_Draft.txt',
    tag: 'Mixed Risks (Score 64)',
    content: [
      '1. Service Overview: Vendor will provide dashboard reporting and API webhooks for product usage metrics.',
      '2. Sub-Processor Notice: Vendor reserves the right to route traffic through third country nodes without prior written notice.',
      '3. Security Transport: Legacy webhook endpoints may operate over http:// during initial beta testing.',
    ].join('\n\n'),
  },
];

export function synthesizeRuleFromPrompt(promptText: string): PendingAiRuleProposal {
  const lower = promptText.toLowerCase();
  let title = 'Custom Policy Guardrail';
  let citation = 'POLICY-CUSTOM-01';
  let severity: 'violation' | 'warning' = 'violation';
  let triggers = ['unapproved', 'without notice', 'unlimited retention'];
  let suggestedFix =
    'Clause revised to require explicit written approval, statutory timelines, and strict data protection controls.';
  let rationale =
    'Synthesized from your policy prompt to catch non-compliant wording before contract execution.';

  if (lower.includes('breach') || lower.includes('24 hour') || lower.includes('72 hour')) {
    title = 'Rapid Security Breach Escalation';
    citation = 'GDPR Art. 33(1)';
    severity = 'violation';
    triggers = ['10 business days', 'ten (10) business days', '72 hours', 'late breach'];
    suggestedFix =
      'Vendor shall notify Controller within 24 hours of confirming any security incident or personal data breach.';
    rationale = 'Ensures timely breach escalation ahead of statutory reporting windows.';
  } else if (lower.includes('training') || lower.includes('ai') || lower.includes('30 days')) {
    title = 'No AI Training & Prompt Data Erasure';
    citation = 'CORP-SEC-09';
    severity = 'violation';
    triggers = ['model training', 'train machine learning', '24 months', 'twenty-four (24) months'];
    suggestedFix =
      'Customer prompts and outputs shall never be used for model training and shall be purged within 30 days of termination.';
    rationale = 'Protects proprietary and regulated inputs from unauthorized model training.';
  } else if (lower.includes('encrypt') || lower.includes('http') || lower.includes('tls')) {
    title = 'Modern Transport Security Check';
    citation = 'SOC 2 CC6.1';
    severity = 'warning';
    triggers = ['http://', 'tls 1.0', 'tls 1.1', 'plaintext'];
    suggestedFix =
      'All endpoints and data transfers must enforce HTTPS with TLS 1.2+ / TLS 1.3.';
    rationale = 'Flags unencrypted or legacy transport references in technical clauses.';
  } else if (lower.includes('sub-processor') || lower.includes('transfer')) {
    title = 'Sub-Processor Notice & Data Localization';
    citation = 'GDPR Art. 28(2) & Art. 44';
    severity = 'violation';
    triggers = ['without prior written notice', 'third country', 'singapore'];
    suggestedFix =
      'Processor shall obtain 30 days prior written authorization before engaging any sub-processor or transferring data outside approved regions.';
    rationale = 'Prevents unauthorized sub-processor delegation and unguarded regional transfers.';
  }

  const command = [
    `CREATE_POLICY_RULE {`,
    `  id: "rule-${Date.now().toString().slice(-5)}",`,
    `  citation: "${citation}",`,
    `  severity: "${severity}",`,
    `  triggers: [${triggers.map((t) => `"${t}"`).join(', ')}],`,
    `  action: "FLAG_AND_SUGGEST_REWRITE"`,
    `}`,
  ].join('\n');

  return {
    engineLabel: 'Policy Rule Synthesizer',
    title,
    citation,
    severity,
    triggers,
    suggestedFix,
    rationale,
    command,
  };
}

export function buildStudioClauseRewrite(originalClause: string, fixText: string): string {
  const match = originalClause.match(/^(\d+\.\s*[^:]+:\s*)/);
  const prefix = match ? match[1] : '';
  return prefix + fixText;
}

export function evaluateStudioDocument(
  doc: StudioDocument,
  rules: StudioRule[]
): { evaluations: StudioClauseEvaluation[]; score: number } {
  const blocks = doc.content
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const activeRules = rules.filter((r) => r.enabled);
  let penalty = 0;

  const evaluations: StudioClauseEvaluation[] = blocks.map((clauseText, idx) => {
    const lower = clauseText.toLowerCase();
    const matches = activeRules.filter((rule) =>
      rule.triggers.some((trig) => trig.trim() && lower.includes(trig.trim().toLowerCase()))
    );

    let status: 'compliant' | 'violation' | 'warning' = 'compliant';
    if (matches.some((m) => m.severity === 'violation')) {
      status = 'violation';
      penalty += 16;
    } else if (matches.length > 0) {
      status = 'warning';
      penalty += 7;
    }

    const primaryRule = matches[0] || null;
    const suggestedRewrite = primaryRule
      ? buildStudioClauseRewrite(clauseText, primaryRule.suggestedFix)
      : clauseText;

    return {
      index: idx,
      label: `Clause ${idx + 1}`,
      text: clauseText,
      status,
      matches,
      primaryRule,
      suggestedRewrite,
    };
  });

  const score =
    blocks.length === 0 ? 100 : Math.max(15, Math.min(100, Math.round(100 - penalty)));

  return { evaluations, score };
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'must', 'shall', 'should', 'never',
  'without', 'from', 'into', 'any', 'all', 'not', 'are', 'will', 'can', 'may',
  'data', 'customer', 'company', 'policy', 'rule', 'clause', 'only', 'when',
  'before', 'after', 'within', 'more', 'than', 'using', 'used', 'allow', 'allowed',
]);

/**
 * Converts an uploaded or pasted policy document into a named Policy Agent
 * with structured rules ready to check proposals against.
 */
export function buildPolicyAgentFromDocument(
  agentNameInput: string,
  docName: string,
  rawPolicyText: string
): { agent: StudioPolicyAgent; rules: StudioRule[] } {
  const agentName = agentNameInput.trim() || 'Custom Policy Agent';
  const agentId = `agent-${Date.now()}`;

  const lines = rawPolicyText
    .split(/\n+/)
    .map((l) => l.replace(/^[\d.\-*•]+\s*/, '').trim())
    .filter((l) => l.length >= 16);

  const sourceLines = lines.length > 0 ? lines : [rawPolicyText.trim()].filter(Boolean);

  const generatedRules: StudioRule[] = sourceLines.slice(0, 12).map((line, idx) => {
    const lower = line.toLowerCase();

    if (lower.includes('breach') || lower.includes('incident') || lower.includes('24 hour') || lower.includes('72 hour')) {
      return {
        id: `rule-${agentId}-${idx + 1}`,
        title: `${agentName}: Breach Notification Rule`,
        citation: `${agentName.toUpperCase().replace(/\s+/g, '-')}-0${idx + 1}`,
        severity: 'violation',
        enabled: true,
        triggers: ['10 business days', 'ten (10) business days', '14 days', 'delayed breach'],
        suggestedFix: line,
        rationale: `Violates ${agentName} policy: "${line}"`,
        agentId,
        agentName,
      };
    }

    if (lower.includes('consent') || lower.includes('record') || lower.includes('transcript')) {
      return {
        id: `rule-${agentId}-${idx + 1}`,
        title: `${agentName}: Recording & Consent Rule`,
        citation: `${agentName.toUpperCase().replace(/\s+/g, '-')}-0${idx + 1}`,
        severity: 'violation',
        enabled: true,
        triggers: ['without consent', 'record employee', 'record calls', 'indefinitely'],
        suggestedFix: line,
        rationale: `Violates ${agentName} policy: "${line}"`,
        agentId,
        agentName,
      };
    }

    if (lower.includes('public ai') || lower.includes('chatbot') || lower.includes('model training') || lower.includes('train')) {
      return {
        id: `rule-${agentId}-${idx + 1}`,
        title: `${agentName}: Safe AI & No-Training Rule`,
        citation: `${agentName.toUpperCase().replace(/\s+/g, '-')}-0${idx + 1}`,
        severity: 'violation',
        enabled: true,
        triggers: ['public ai', 'free-tier', 'chatbot', 'model training', 'train machine learning'],
        suggestedFix: line,
        rationale: `Violates ${agentName} policy: "${line}"`,
        agentId,
        agentName,
      };
    }

    if (lower.includes('sub-processor') || lower.includes('transfer') || lower.includes('third country')) {
      return {
        id: `rule-${agentId}-${idx + 1}`,
        title: `${agentName}: Transfer & Sub-Processor Rule`,
        citation: `${agentName.toUpperCase().replace(/\s+/g, '-')}-0${idx + 1}`,
        severity: 'violation',
        enabled: true,
        triggers: ['without prior written notice', 'third country', 'singapore', 'unapproved sub-processor'],
        suggestedFix: line,
        rationale: `Violates ${agentName} policy: "${line}"`,
        agentId,
        agentName,
      };
    }

    if (lower.includes('encrypt') || lower.includes('tls') || lower.includes('http') || lower.includes('password') || lower.includes('usb')) {
      return {
        id: `rule-${agentId}-${idx + 1}`,
        title: `${agentName}: Security Control Rule`,
        citation: `${agentName.toUpperCase().replace(/\s+/g, '-')}-0${idx + 1}`,
        severity: 'warning',
        enabled: true,
        triggers: ['http://', 'tls 1.0', 'tls 1.1', 'unencrypted', 'share passwords', 'usb'],
        suggestedFix: line,
        rationale: `Violates ${agentName} security policy: "${line}"`,
        agentId,
        agentName,
      };
    }

    // General keyword extraction for arbitrary custom policy lines
    const tokens = lower
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
    const uniqueKeywords = Array.from(new Set(tokens)).slice(0, 4);
    const shortTitle =
      line.length > 46 ? `${line.slice(0, 44).trim()}...` : line;

    return {
      id: `rule-${agentId}-${idx + 1}`,
      title: shortTitle,
      citation: `${agentName.toUpperCase().replace(/\s+/g, '-')}-0${idx + 1}`,
      severity: 'violation',
      enabled: true,
      triggers: uniqueKeywords.length > 0 ? uniqueKeywords : ['unapproved'],
      suggestedFix: line,
      rationale: `Required by ${agentName} (${docName}): "${line}"`,
      agentId,
      agentName,
    };
  });

  const agent: StudioPolicyAgent = {
    id: agentId,
    name: agentName,
    sourceDocName: docName || 'Uploaded_Policy.txt',
    description: `${generatedRules.length} rule(s) built from ${docName || 'uploaded policy'}.`,
    createdAt: new Date().toTimeString().slice(0, 5),
  };

  return { agent, rules: generatedRules };
}
