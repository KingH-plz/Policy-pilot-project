import {
  AgentMessage,
  ProposalDocument,
  ReasoningStep,
  RegulationItem,
  StudioPolicyAgent,
  StudioRule,
  ViolationItem,
} from '../types/compliance';
import { getAuthHeaders } from './authService';
import { getBackendEndpoints } from './backendConfig';

export interface WorkspaceEvaluationResult {
  doc: ProposalDocument;
  violations: Record<string, ViolationItem>;
  reasoningSteps: ReasoningStep[];
  messages: AgentMessage[];
  engine?: string;
}

async function parseErrorResponse(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (data?.error) return data.error;
  } catch {
    // fall back to generic message
  }
  return fallback;
}

export async function fetchRulesFromBackend(): Promise<RegulationItem[]> {
  const { rules } = getBackendEndpoints();
  const res = await fetch(rules, {
    method: 'GET',
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorResponse(res, 'Failed to load rules from backend.'));
  }
  const data = (await res.json()) as { rules: RegulationItem[] };
  return data.rules;
}

export async function createRuleOnBackend(
  reg: RegulationItem
): Promise<RegulationItem> {
  const { rules } = getBackendEndpoints();
  const res = await fetch(rules, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify(reg),
  });
  if (!res.ok) {
    throw new Error(await parseErrorResponse(res, 'Could not add rule on the backend.'));
  }
  const data = (await res.json()) as { rule: RegulationItem };
  return data.rule;
}

export async function toggleRuleOnBackend(regId: string): Promise<RegulationItem> {
  const { rules } = getBackendEndpoints();
  const res = await fetch(`${rules}/${encodeURIComponent(regId)}/toggle`, {
    method: 'PATCH',
    headers: {
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorResponse(res, 'Could not toggle rule status on the backend.'));
  }
  const data = (await res.json()) as { rule: RegulationItem };
  return data.rule;
}

export async function evaluateProposalOnBackend(payload: {
  title: string;
  counterparty: string;
  rawText: string;
}): Promise<WorkspaceEvaluationResult> {
  const { evaluateProposal } = getBackendEndpoints();
  const res = await fetch(evaluateProposal, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(
      await parseErrorResponse(res, 'Backend AI evaluation failed. Please try again.')
    );
  }
  return (await res.json()) as WorkspaceEvaluationResult;
}

export async function draftProposalOnBackend(
  prompt: string
): Promise<WorkspaceEvaluationResult> {
  const { draftProposal } = getBackendEndpoints();
  const res = await fetch(draftProposal, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok) {
    throw new Error(
      await parseErrorResponse(res, 'Backend AI drafting failed. Please try again.')
    );
  }
  return (await res.json()) as WorkspaceEvaluationResult;
}

export interface CustomAgentBuildResult {
  agent: StudioPolicyAgent;
  rules: StudioRule[];
  engine?: string;
}

export interface AgentSemanticEvaluationResult {
  score: number;
  summary: string;
  clauses: Array<{
    index: number;
    status: 'compliant' | 'violation' | 'warning';
    ruleTitle?: string;
    citation?: string;
    rationale: string;
    suggestedRewrite: string;
  }>;
  engine?: string;
}

export async function fetchCustomAgentsFromBackend(): Promise<{
  agents: StudioPolicyAgent[];
  rules: StudioRule[];
}> {
  const { agents } = getBackendEndpoints();
  const res = await fetch(agents, {
    method: 'GET',
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorResponse(res, 'Could not load custom agents.'));
  }
  return (await res.json()) as {
    agents: StudioPolicyAgent[];
    rules: StudioRule[];
  };
}

export async function buildAgentFromConditionOnBackend(payload: {
  condition: string;
  agentName?: string;
}): Promise<CustomAgentBuildResult> {
  const { buildAgent } = getBackendEndpoints();
  const res = await fetch(buildAgent, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(
      await parseErrorResponse(res, 'Could not build AI agent from condition.')
    );
  }
  return (await res.json()) as CustomAgentBuildResult;
}

export async function deleteCustomAgentOnBackend(agentId: string): Promise<void> {
  const { agents } = getBackendEndpoints();
  await fetch(`${agents}/${encodeURIComponent(agentId)}`, {
    method: 'DELETE',
    headers: {
      ...getAuthHeaders(),
    },
    credentials: 'include',
  }).catch(() => {
    // Allow client deletion even if agent was only created locally
  });
}

export async function evaluateWithAgentOnBackend(payload: {
  docTitle: string;
  clauses: string[];
  agentName: string;
  condition?: string;
  rules: StudioRule[];
}): Promise<AgentSemanticEvaluationResult> {
  const { evaluateAgent } = getBackendEndpoints();
  const res = await fetch(evaluateAgent, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(
      await parseErrorResponse(res, 'Live AI agent evaluation failed.')
    );
  }
  return (await res.json()) as AgentSemanticEvaluationResult;
}
