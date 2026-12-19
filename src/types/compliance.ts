export type AppScreen =
  | 'landing'
  | 'login'
  | 'register'
  | 'studio'
  | 'workspace'
  | 'dashboard'
  | 'new'
  | 'knowledge'
  | 'audit';

export type UserRole = 'reviewer' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  organization: string;
  role: UserRole;
  plan: string;
  createdAt: string;
}

export interface AuthSession {
  user: AuthUser;
  accessToken: string;
  tokenType: 'Bearer';
  expiresAt: string;
}

export type ViolationStatus = 'open' | 'accepted' | 'edited' | 'rejected';

export interface StudioRule {
  id: string;
  title: string;
  citation: string;
  severity: 'violation' | 'warning';
  enabled: boolean;
  triggers: string[];
  suggestedFix: string;
  rationale: string;
  agentId?: string;
  agentName?: string;
}

export interface StudioPolicyAgent {
  id: string;
  name: string;
  sourceDocName: string;
  description: string;
  createdAt: string;
  condition?: string;
  sourceType?: 'condition' | 'document' | 'builtin';
}

export interface PendingAiRuleProposal {
  engineLabel: string;
  title: string;
  citation: string;
  severity: 'violation' | 'warning';
  triggers: string[];
  suggestedFix: string;
  rationale: string;
  command: string;
}

export interface StudioDocument {
  id: string;
  name: string;
  tag: string;
  content: string;
  originalFile?: File;
  formatLabel?: string;
  pageCount?: number;
}

export interface StudioAuditLog {
  time: string;
  actor: string;
  text: string;
}

export interface StudioClauseEvaluation {
  index: number;
  label: string;
  text: string;
  status: 'compliant' | 'violation' | 'warning';
  matches: StudioRule[];
  primaryRule: StudioRule | null;
  suggestedRewrite: string;
}

export interface RegulationPassage {
  id: string;
  article: string;
  title: string;
  text: string;
  keywords: string[];
  compliantTemplate?: string;
  rationale?: string;
}

export interface RegulationItem {
  id: string;
  code: string;
  title: string;
  category: string;
  chunks: number;
  lastUpdated: string;
  status: 'Active' | 'Paused';
  tags: string[];
  passages: RegulationPassage[];
}

export interface ProposalClause {
  id: string;
  section: string;
  text: string;
  originalText?: string;
  fixedText?: string;
  status: 'compliant' | 'violation' | 'warning';
  violationId: string | null;
}

export interface ProposalDocument {
  id: string;
  title: string;
  counterparty: string;
  author: string;
  createdAt: string;
  regulations: string[];
  clauses: ProposalClause[];
}

export interface ViolationItem {
  id: string;
  clauseId: string;
  section: string;
  severity: 'violation' | 'warning';
  title: string;
  regulation: string;
  sourceSnippet: string;
  explanation: string;
  confidence: number;
  scoreImpact: number;
  status: ViolationStatus;
  editedText?: string;
  decisionNote?: string;
}

export interface AgentMessage {
  id: string;
  agent: 'worker' | 'policy' | 'user';
  name: string;
  role: string;
  timestamp: string;
  content: string;
  citation?: string | null;
  violationId?: string;
  whySummary?: string;
}

export interface ReasoningStep {
  id: string;
  stepNumber: number;
  clauseId: string;
  violationId: string | null;
  section: string;
  retrievedDoc: string;
  verdict: 'compliant' | 'violation' | 'warning';
  confidence: number;
  latency: string;
  summary: string;
  ragPassage: string;
}

export interface PastProposalRow {
  id: string;
  title: string;
  category: string;
  frameworks: string[];
  score: number;
  status: string;
  updated: string;
  reviewer: string;
  hash: string;
}

export interface SemanticSearchResult extends RegulationPassage {
  regCode: string;
  regTitle: string;
  similarity: number;
}
