export interface AccountProfile {
  fullName: string;
  email: string;
  role: string;
  organization: string;
  plan: string;
}

export interface UsageMetric {
  id: string;
  label: string;
  used: number;
  limit: number;
  unit: string;
}

export const DEFAULT_ACCOUNT_PROFILE: AccountProfile = {
  fullName: 'Alex Rivera',
  email: 'alex.rivera@policypilot.ai',
  role: 'Compliance Lead',
  organization: 'Acme Corp Legal & InfoSec',
  plan: 'Team Pro',
};

const STORAGE_BASE_URL_KEY = 'policypilot_api_base_url';

export function getApiBaseUrl(): string {
  const envUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
  try {
    const saved = localStorage.getItem(STORAGE_BASE_URL_KEY);
    if (saved && saved.trim()) return saved.trim().replace(/\/+$/, '');
  } catch {
    // ignore storage errors in sandboxed frames
  }
  return (envUrl && envUrl.trim() ? envUrl.trim() : '/api').replace(/\/+$/, '');
}

export function setApiBaseUrl(url: string): string {
  const normalized = (url.trim() || '/api').replace(/\/+$/, '');
  try {
    localStorage.setItem(STORAGE_BASE_URL_KEY, normalized);
  } catch {
    // ignore storage errors
  }
  return normalized;
}

/**
 * Standard REST endpoints expected on the Python/FastAPI or Express backend.
 * Keep API keys strictly on the backend and call these /api/* proxy routes.
 */
export function getBackendEndpoints() {
  const base = getApiBaseUrl();
  return {
    health: `${base}/health`,
    authLogin: `${base}/auth/login`,
    authRegister: `${base}/auth/register`,
    authLogout: `${base}/auth/logout`,
    authMe: `${base}/auth/me`,
    authDevSwitch: `${base}/auth/dev-switch`,
    rules: `${base}/rules`,
    proposals: `${base}/proposals`,
    evaluateProposal: `${base}/proposals/evaluate`,
    draftProposal: `${base}/proposals/draft`,
    agents: `${base}/agents`,
    buildAgent: `${base}/agents/build`,
    evaluateAgent: `${base}/agents/evaluate`,
    rewriteClause: `${base}/proposals/rewrite`,
    auditLogs: `${base}/audit-logs`,
    account: `${base}/account`,
    usage: `${base}/usage`,
  };
}

export async function testBackendConnection(): Promise<{
  connected: boolean;
  message: string;
}> {
  const { health } = getBackendEndpoints();
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    const res = await fetch(health, {
      method: 'GET',
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        aiConfigured?: boolean;
        model?: string;
        activeRulesCount?: number;
      };
      const aiNote = data.aiConfigured
        ? `Live AI ready (${data.model ?? 'gemini-helium'}).`
        : 'Add GEMINI_API_KEY in Settings > Secrets to enable live AI auditing.';
      return {
        connected: true,
        message: `Connected to backend (${data.activeRulesCount ?? 0} active rules). ${aiNote}`,
      };
    }
    return {
      connected: false,
      message: `Backend responded with HTTP ${res.status} at ${health}.`,
    };
  } catch {
    return {
      connected: false,
      message: `No live server detected at ${health}.`,
    };
  }
}
