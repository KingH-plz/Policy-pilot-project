import { AuthSession, AuthUser, UserRole } from '../types/compliance';
import { getBackendEndpoints } from './backendConfig';

/**
 * Frontend-only mock authentication & in-memory session service.
 *
 * Integration Guide (when the real backend is pushed):
 * 1. Flip USE_MOCK_AUTH to false (or drive it from an env flag).
 * 2. Implement the fetch() calls marked with TODO below against:
 *      - POST {endpoints.authLogin}    -> AuthSession
 *      - POST {endpoints.authRegister} -> AuthSession
 *      - POST {endpoints.authLogout}   -> void
 *      - GET  {endpoints.authMe}       -> AuthUser
 * 3. Prefer HttpOnly Secure SameSite cookies on the backend for long-lived
 *    sessions; short-lived access tokens stay in JS memory via this module
 *    (never stored in localStorage or sessionStorage).
 * 4. Move all password hashing (scrypt/argon2/bcrypt) and role enforcement
 *    to the backend server.
 */
const USE_MOCK_AUTH = true;
const MOCK_LATENCY_MS = 350;
const SESSION_DURATION_MS = 1000 * 60 * 60 * 8; // 8 hours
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

/**
 * Mock-only development test passphrases so forms can be exercised manually.
 * Never ship mock seeds or client-side auth checks to production.
 */
const DEV_MOCK_SEED_INPUT: Record<string, string> = {
  'reviewer@policypilot.ai': 'Reviewer123!',
  'admin@policypilot.ai': 'Admin123!',
};

interface MockUserRecord {
  user: AuthUser;
  salt: string;
  passwordDigest: string;
}

type SessionListener = (session: AuthSession | null) => void;

// In-memory state (intentionally NOT persisted to localStorage / sessionStorage)
let currentSession: AuthSession | null = null;
const sessionListeners = new Set<SessionListener>();
const mockUsers = new Map<string, MockUserRecord>();
let seedPromise: Promise<void> | null = null;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function createRandomHex(bytes = 16): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 18)}`;
}

async function digestWithSalt(input: string, salt: string): Promise<string> {
  const material = `${salt}:${input}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(material);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer), (b) =>
      b.toString(16).padStart(2, '0')
    ).join('');
  }
  // Fallback strictly for insecure mock environments without Web Crypto.
  let h = 2166136261;
  for (let i = 0; i < material.length; i += 1) {
    h ^= material.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function notifySessionListeners(): void {
  sessionListeners.forEach((listener) => listener(currentSession));
}

function setSession(next: AuthSession | null): void {
  currentSession = next;
  notifySessionListeners();
}

function createSessionForUser(user: AuthUser): AuthSession {
  const now = Date.now();
  return {
    user: { ...user },
    accessToken: `mock_pp_${createRandomHex(24)}`,
    tokenType: 'Bearer',
    expiresAt: new Date(now + SESSION_DURATION_MS).toISOString(),
  };
}

async function ensureMockUsersSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    for (const demo of DEV_DEMO_ACCOUNTS) {
      const emailKey = normalizeEmail(demo.email);
      if (mockUsers.has(emailKey)) continue;
      const salt = createRandomHex(16);
      const rawSeed = DEV_MOCK_SEED_INPUT[emailKey] ?? '';
      const passwordDigest = await digestWithSalt(rawSeed, salt);
      mockUsers.set(emailKey, {
        user: {
          id: demo.role === 'admin' ? 'usr-admin-01' : 'usr-reviewer-01',
          email: emailKey,
          fullName: demo.fullName,
          organization: demo.organization,
          role: demo.role,
          plan: demo.role === 'admin' ? 'Enterprise Admin' : 'Team Pro',
          createdAt: '2026-01-15T09:00:00.000Z',
        },
        salt,
        passwordDigest,
      });
    }
  })();
  return seedPromise;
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
    passcode: DEV_MOCK_SEED_INPUT[normalizeEmail(account.email)] ?? '',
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

/**
 * Returns the active Bearer token held in memory (or null when signed out).
 * Ready for future backend API requests without writing tokens to Web Storage.
 */
export function getAuthToken(): string | null {
  return getCurrentSession()?.accessToken ?? null;
}

/**
 * Builds Authorization headers for future backend REST requests.
 */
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

export function updateSessionProfile(updates: Partial<Pick<AuthUser, 'fullName' | 'organization'>>): AuthSession | null {
  const session = getCurrentSession();
  if (!session) return null;
  const emailKey = normalizeEmail(session.user.email);
  const nextUser: AuthUser = {
    ...session.user,
    fullName: updates.fullName?.trim() || session.user.fullName,
    organization: updates.organization?.trim() || session.user.organization,
  };
  const existing = mockUsers.get(emailKey);
  if (existing) {
    mockUsers.set(emailKey, { ...existing, user: nextUser });
  }
  const nextSession: AuthSession = { ...session, user: nextUser };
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

  if (!USE_MOCK_AUTH) {
    const { authLogin } = getBackendEndpoints();
    const res = await fetch(authLogin, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email: normalizeEmail(credentials.email),
        password: credentials.password,
      }),
    });
    if (!res.ok) {
      throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password.');
    }
    const session = (await res.json()) as AuthSession;
    setSession(session);
    return session;
  }

  await ensureMockUsersSeeded();
  await delay(MOCK_LATENCY_MS);

  const emailKey = normalizeEmail(credentials.email);
  const record = mockUsers.get(emailKey);
  if (!record) {
    throw new AuthError(
      'INVALID_CREDENTIALS',
      'Invalid email or password. Please verify your credentials or try a demo account.'
    );
  }

  const candidateDigest = await digestWithSalt(credentials.password, record.salt);
  if (candidateDigest !== record.passwordDigest) {
    throw new AuthError(
      'INVALID_CREDENTIALS',
      'Invalid email or password. Please verify your credentials or try a demo account.'
    );
  }

  const session = createSessionForUser(record.user);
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

  const emailKey = normalizeEmail(payload.email);
  const derivedName =
    payload.fullName?.trim() ||
    emailKey
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  const organization = payload.organization?.trim() || 'Independent Workspace';

  if (!USE_MOCK_AUTH) {
    const { authRegister } = getBackendEndpoints();
    const res = await fetch(authRegister, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email: emailKey,
        password: payload.password,
        fullName: payload.fullName?.trim() || undefined,
        organization: payload.organization?.trim() || undefined,
      }),
    });
    if (res.status === 409) {
      throw new AuthError(
        'DUPLICATE_EMAIL',
        'An account with this email already exists. Please sign in instead.',
        'email'
      );
    }
    if (!res.ok) {
      throw new AuthError('NETWORK_ERROR', 'Unable to create account right now.');
    }
    const session = (await res.json()) as AuthSession;
    setSession(session);
    return session;
  }

  await ensureMockUsersSeeded();
  await delay(MOCK_LATENCY_MS);

  if (mockUsers.has(emailKey)) {
    throw new AuthError(
      'DUPLICATE_EMAIL',
      'An account with this email already exists. Please sign in instead.',
      'email'
    );
  }

  const salt = createRandomHex(16);
  const passwordDigest = await digestWithSalt(payload.password, salt);

  // All newly registered users automatically receive the 'reviewer' role.
  const newUser: AuthUser = {
    id: `usr-${createRandomHex(6)}`,
    email: emailKey,
    fullName: derivedName,
    organization,
    role: 'reviewer',
    plan: 'Team Reviewer',
    createdAt: new Date().toISOString(),
  };

  mockUsers.set(emailKey, { user: newUser, salt, passwordDigest });
  const session = createSessionForUser(newUser);
  setSession(session);
  return session;
}

export async function logout(): Promise<void> {
  if (!USE_MOCK_AUTH) {
    const { authLogout } = getBackendEndpoints();
    try {
      await fetch(authLogout, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
      });
    } catch {
      // Clear local session regardless of remote logout response.
    }
  } else {
    await delay(120);
  }
  setSession(null);
}

/**
 * Development helper to test both Reviewer and Admin UI experiences quickly.
 * Clearly scoped for mock frontend preview only — never rely on client roles
 * for real authorization once the backend is connected.
 */
export async function switchRoleForDev(role: UserRole): Promise<AuthSession> {
  await ensureMockUsersSeeded();
  const active = getCurrentSession();
  if (active) {
    const nextSession: AuthSession = {
      ...active,
      user: { ...active.user, role },
    };
    setSession(nextSession);
    return nextSession;
  }

  const demo = DEV_DEMO_ACCOUNTS.find((a) => a.role === role) ?? DEV_DEMO_ACCOUNTS[0];
  const record = mockUsers.get(normalizeEmail(demo.email));
  if (record) {
    const session = createSessionForUser(record.user);
    setSession(session);
    return session;
  }

  const fallbackSession = createSessionForUser({
    id: `usr-dev-${role}`,
    email: demo.email,
    fullName: demo.fullName,
    organization: demo.organization,
    role,
    plan: role === 'admin' ? 'Enterprise Admin' : 'Team Pro',
    createdAt: new Date().toISOString(),
  });
  setSession(fallbackSession);
  return fallbackSession;
}
