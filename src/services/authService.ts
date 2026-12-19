import { AuthSession, AuthUser, UserRole } from '../types/compliance';
import { getBackendEndpoints } from './backendConfig';

/**
 * PolicyPilot authentication & session service connected to the Express backend.
 *
 * - Sends HttpOnly cookie credentials (`credentials: 'include'`) and attaches
 *   the in-memory Bearer token (`Authorization: Bearer <token>`) when present.
 * - Never persists access tokens or passwords to localStorage/sessionStorage.
 * - All password hashing (scrypt + salt) and RBAC enforcement run on server.ts.
 */
export const MIN_PASSWORD_LENGTH = 8;

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'DUPLICATE_EMAIL'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR';

export class AuthError extends Error {
  code: AuthErrorCode;
  field?: 'email' | 'password';

  constructor(code: AuthErrorCode, message: string, field?: 'email' | 'password') {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.field = field;
  }
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName?: string;
  organization?: string;
}

export interface DevDemoAccountInfo {
  email: string;
  role: UserRole;
  fullName: string;
  organization: string;
  label: string;
  summary: string;
}

export const DEV_DEMO_ACCOUNTS: readonly DevDemoAccountInfo[] = [
  {
    email: 'reviewer@policypilot.ai',
    role: 'reviewer',
    fullName: 'Alex Rivera',
    organization: 'Acme Corp Legal & InfoSec',
    label: 'Reviewer Demo',
    summary: 'Create & evaluate proposals. Read-only Knowledge Base.',
  },
  {
    email: 'admin@policypilot.ai',
    role: 'admin',
    fullName: 'MHK',
    organization: 'PolicyPilot Compliance Ops',
    label: 'Admin Demo',
    summary: 'Full access, including adding & toggling Knowledge Base rules.',
  },
] as const;

const DEV_DEMO_PASSCODES: Record<string, string> = {
  'reviewer@policypilot.ai': 'Reviewer123!',
  'admin@policypilot.ai': 'Admin123!',
};

type SessionListener = (session: AuthSession | null) => void;

let currentSession: AuthSession | null = null;
const sessionListeners = new Set<SessionListener>();

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function notifySessionListeners(): void {
  sessionListeners.forEach((listener) => listener(currentSession));
}

function setSession(next: AuthSession | null): void {
  currentSession = next;
  notifySessionListeners();
}

export function validateEmailFormat(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateLoginInput(credentials: LoginCredentials): {
  email?: string;
  password?: string;
} {
  const errors: { email?: string; password?: string } = {};
  const emailErr = validateEmailFormat(credentials.email);
  if (emailErr) errors.email = emailErr;
  if (!credentials.password) {
    errors.password = 'Password is required.';
  }
  return errors;
}

export function validateRegistrationInput(payload: RegisterPayload): {
  email?: string;
  password?: string;
} {
  const errors: { email?: string; password?: string } = {};
  const emailErr = validateEmailFormat(payload.email);
  if (emailErr) errors.email = emailErr;
  if (!payload.password) {
    errors.password = 'Password is required.';
  } else if (payload.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
  }
  return errors;
}

export function getDevDemoHint(role: UserRole): { email: string; passcode: string } {
  const account = DEV_DEMO_ACCOUNTS.find((a) => a.role === role) ?? DEV_DEMO_ACCOUNTS[0];
  return {
    email: account.email,
    passcode: DEV_DEMO_PASSCODES[normalizeEmail(account.email)] ?? '',
  };
}

export function getCurrentSession(): AuthSession | null {
  if (!currentSession) return null;
  if (new Date(currentSession.expiresAt).getTime() <= Date.now()) {
    setSession(null);
    return null;
  }
  return currentSession;
}

export function getAuthToken(): string | null {
  return getCurrentSession()?.accessToken ?? null;
}

export function getAuthHeaders(): Record<string, string> {
  const session = getCurrentSession();
  if (!session) return {};
  return {
    Authorization: `${session.tokenType} ${session.accessToken}`,
  };
}

export function subscribeSession(listener: SessionListener): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

export async function hydrateSession(): Promise<AuthSession | null> {
  const { authMe } = getBackendEndpoints();
  try {
    const res = await fetch(authMe, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      setSession(null);
      return null;
    }
    const data = (await res.json()) as { user: AuthUser };
    if (!data?.user) return null;
    const hydrated: AuthSession = {
      user: data.user,
      accessToken: currentSession?.accessToken ?? '',
      tokenType: 'Bearer',
      expiresAt:
        currentSession?.expiresAt ??
        new Date(Date.now() + 1000 * 60 * 60 * 8).toISOString(),
    };
    setSession(hydrated);
    return hydrated;
  } catch {
    return currentSession;
  }
}

export async function updateSessionProfile(
  updates: Partial<Pick<AuthUser, 'fullName' | 'organization'>>
): Promise<AuthSession | null> {
  const session = getCurrentSession();
  if (!session) return null;

  const { account } = getBackendEndpoints();
  const res = await fetch(account, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify(updates),
  });

  if (!res.ok) {
    throw new Error('Could not update account details on the server.');
  }
  const data = (await res.json()) as { user: AuthUser };
  const nextSession: AuthSession = { ...session, user: data.user };
  setSession(nextSession);
  return nextSession;
}

export async function login(credentials: LoginCredentials): Promise<AuthSession> {
  const fieldErrors = validateLoginInput(credentials);
  if (fieldErrors.email || fieldErrors.password) {
    throw new AuthError(
      'VALIDATION_ERROR',
      fieldErrors.email ?? fieldErrors.password ?? 'Please check your login details.',
      fieldErrors.email ? 'email' : 'password'
    );
  }

  const { authLogin } = getBackendEndpoints();
  let res: Response;
  try {
    res = await fetch(authLogin, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email: normalizeEmail(credentials.email),
        password: credentials.password,
      }),
    });
  } catch {
    throw new AuthError(
      'NETWORK_ERROR',
      'Unable to reach the PolicyPilot backend server. Please try again.'
    );
  }

  const payload = (await res.json().catch(() => ({}))) as Partial<AuthSession> & {
    code?: AuthErrorCode;
    field?: 'email' | 'password';
    error?: string;
  };

  if (!res.ok || !payload.user) {
    throw new AuthError(
      payload.code ?? (res.status === 401 ? 'INVALID_CREDENTIALS' : 'NETWORK_ERROR'),
      payload.error ?? 'Invalid email or password.',
      payload.field
    );
  }

  const session: AuthSession = {
    user: payload.user,
    accessToken: payload.accessToken ?? '',
    tokenType: 'Bearer',
    expiresAt:
      payload.expiresAt ?? new Date(Date.now() + 1000 * 60 * 60 * 8).toISOString(),
  };
  setSession(session);
  return session;
}

export async function register(payload: RegisterPayload): Promise<AuthSession> {
  const fieldErrors = validateRegistrationInput(payload);
  if (fieldErrors.email || fieldErrors.password) {
    throw new AuthError(
      'VALIDATION_ERROR',
      fieldErrors.email ?? fieldErrors.password ?? 'Please check your registration details.',
      fieldErrors.email ? 'email' : 'password'
    );
  }

  const { authRegister } = getBackendEndpoints();
  let res: Response;
  try {
    res = await fetch(authRegister, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email: normalizeEmail(payload.email),
        password: payload.password,
        fullName: payload.fullName?.trim() || undefined,
        organization: payload.organization?.trim() || undefined,
      }),
    });
  } catch {
    throw new AuthError(
      'NETWORK_ERROR',
      'Unable to reach the PolicyPilot backend server. Please try again.'
    );
  }

  const data = (await res.json().catch(() => ({}))) as Partial<AuthSession> & {
    code?: AuthErrorCode;
    field?: 'email' | 'password';
    error?: string;
  };

  if (!res.ok || !data.user) {
    throw new AuthError(
      data.code ?? (res.status === 409 ? 'DUPLICATE_EMAIL' : 'NETWORK_ERROR'),
      data.error ?? 'Unable to create your account right now.',
      data.field
    );
  }

  const session: AuthSession = {
    user: data.user,
    accessToken: data.accessToken ?? '',
    tokenType: 'Bearer',
    expiresAt:
      data.expiresAt ?? new Date(Date.now() + 1000 * 60 * 60 * 8).toISOString(),
  };
  setSession(session);
  return session;
}

export async function logout(): Promise<void> {
  const { authLogout } = getBackendEndpoints();
  try {
    await fetch(authLogout, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
  } catch {
    // Always clear client session state even if network request fails.
  }
  setSession(null);
}

/**
 * Calls the dev-only role preview endpoint on the Express backend.
 */
export async function switchRoleForDev(role: UserRole): Promise<AuthSession> {
  const { authDevSwitch } = getBackendEndpoints();
  const res = await fetch(authDevSwitch, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ role }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'Could not switch preview role.');
  }

  const session = (await res.json()) as AuthSession;
  setSession(session);
  return session;
}
