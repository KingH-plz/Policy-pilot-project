import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

type UserRole = 'reviewer' | 'admin';

interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  organization: string;
  role: UserRole;
  plan: string;
  createdAt: string;
}

interface StoredUser {
  user: AuthUser;
  salt: string;
  passwordHash: string;
}

interface ServerSession {
  token: string;
  userId: string;
  expiresAt: number;
}

interface RegulationPassage {
  id: string;
  article: string;
  title: string;
  text: string;
  keywords: string[];
  compliantTemplate?: string;
  rationale?: string;
}

interface RegulationItem {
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

interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  detail: string;
}

interface AuthedRequest extends Request {
  authUser?: AuthUser;
  authToken?: string;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_COOKIE = 'pp_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const MIN_PASSWORD_LENGTH = 8;
const MODEL_NAME = 'gemini-helium';

// Shared Gemini client utility (server-side only)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// ---------- Password Hashing & Session Store ----------
function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const candidate = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

const usersByEmail = new Map<string, StoredUser>();
const usersById = new Map<string, StoredUser>();
const sessions = new Map<string, ServerSession>();

function seedUser(
  user: AuthUser,
  seedPassphrase: string
): void {
  const emailKey = normalizeEmail(user.email);
  const salt = crypto.randomBytes(16).toString('hex');
  const record: StoredUser = {
    user: { ...user, email: emailKey },
    salt,
    passwordHash: hashPassword(seedPassphrase, salt),
  };
  usersByEmail.set(emailKey, record);
  usersById.set(user.id, record);
}

// Seed default demo accounts matching PolicyPilot frontend
seedUser(
  {
    id: 'usr-reviewer-01',
    email: 'reviewer@policypilot.ai',
    fullName: 'Alex Rivera',
    organization: 'Acme Corp Legal & InfoSec',
    role: 'reviewer',
    plan: 'Team Pro',
    createdAt: '2026-01-15T09:00:00.000Z',
  },
  process.env.DEMO_REVIEWER_PASS || 'Reviewer123!'
);

seedUser(
  {
    id: 'usr-admin-01',
    email: 'admin@policypilot.ai',
    fullName: 'MHK',
    organization: 'PolicyPilot Compliance Ops',
    role: 'admin',
    plan: 'Enterprise Admin',
    createdAt: '2026-01-15T09:00:00.000Z',
  },
  process.env.DEMO_ADMIN_PASS || 'Admin123!'
);

// ---------- In-Memory Knowledge Base & Audit Store ----------
const regulationsStore: RegulationItem[] = [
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

const auditLogsStore: AuditLogEntry[] = [
  {
    id: 'aud-seed-1',
    timestamp: new Date().toISOString(),
    actor: 'System',
    role: 'system',
    action: 'BACKEND_STARTED',
    detail: 'PolicyPilot Express API mounted with 5 active regulatory rulebooks.',
  },
];

function recordAudit(actor: string, role: string, action: string, detail: string): void {
  auditLogsStore.unshift({
    id: `aud-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    timestamp: new Date().toISOString(),
    actor,
    role,
    action,
    detail,
  });
  if (auditLogsStore.length > 200) auditLogsStore.length = 200;
}

// ---------- Cookie & Auth Helpers ----------
function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE] || null;
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return req.secure || proto === 'https' || IS_PROD;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const secure = isHttpsRequest(req);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: secure ? 'none' : 'lax',
    secure,
    partitioned: secure,
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: secure ? 'none' : 'lax',
    secure,
    partitioned: secure,
    path: '/',
  });
}

function issueSession(user: AuthUser, req: Request, res: Response) {
  const token = `pp_${crypto.randomBytes(32).toString('hex')}`;
  const expiresAt = Date.now() + SESSION_TTL_MS;
  sessions.set(token, { token, userId: user.id, expiresAt });
  setSessionCookie(req, res, token);
  return {
    user: { ...user },
    accessToken: token,
    tokenType: 'Bearer' as const,
    expiresAt: new Date(expiresAt).toISOString(),
  };
}

function attachSession(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    next();
    return;
  }
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) sessions.delete(token);
    next();
    return;
  }
  const record = usersById.get(session.userId);
  if (record) {
    req.authUser = { ...record.user };
    req.authToken = token;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  if (req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Admin role is required for this action.' });
    return;
  }
  next();
}

// ---------- Gemini Helpers with Retry & Clear Error Propagation ----------
function getUpstreamStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const e = err as { status?: number; code?: number };
    if (typeof e.status === 'number') return e.status;
    if (typeof e.code === 'number') return e.code;
  }
  return 500;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const status = getUpstreamStatus(err);
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (status === 503 && rawMessage.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: rawMessage };
  }
  if (status === 401 || status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Gemini API key was rejected. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please retry shortly or check your billing tier in Settings > Secrets.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 502,
    message: `AI service request failed: ${rawMessage}`,
  };
}

async function runGeminiJson<T>(params: {
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
}): Promise<T> {
  const ai = getGeminiClient();
  if (!ai) {
    const missingErr = new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable live AI auditing.'
    );
    (missingErr as { status?: number }).status = 503;
    throw missingErr;
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: params.systemInstruction,
        input: params.input,
        generation_config: {
          thinking_level: params.thinkingLevel ?? 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.schema,
        },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error('Empty response received from Gemini model.');
      }
      return JSON.parse(text) as T;
    } catch (err) {
      lastError = err;
      const status = getUpstreamStatus(err);
      if (attempt === 0 && (status === 429 || status >= 500)) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function summarizeActiveRules(rules: RegulationItem[]): string {
  return rules
    .filter((r) => r.status === 'Active')
    .map((reg) => {
      const passages = reg.passages
        .map(
          (p) =>
            `  - ${p.article} (${p.title}): ${p.text}${
              p.compliantTemplate ? ` | Preferred template: ${p.compliantTemplate}` : ''
            }`
        )
        .join('\n');
      return `[${reg.code}] ${reg.title}\n${passages}`;
    })
    .join('\n\n');
}

// ---------- Express App Setup ----------
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(attachSession);

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'policypilot-backend',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: MODEL_NAME,
    activeRulesCount: regulationsStore.filter((r) => r.status === 'Active').length,
    timestamp: new Date().toISOString(),
  });
});

// ---------- Auth Routes ----------
app.post('/api/auth/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !isValidEmail(email)) {
    res.status(400).json({ code: 'VALIDATION_ERROR', field: 'email', error: 'Please enter a valid email address.' });
    return;
  }
  if (!password) {
    res.status(400).json({ code: 'VALIDATION_ERROR', field: 'password', error: 'Password is required.' });
    return;
  }

  const record = usersByEmail.get(email);
  if (!record || !verifyPassword(password, record.salt, record.passwordHash)) {
    res.status(401).json({
      code: 'INVALID_CREDENTIALS',
      error: 'Invalid email or password. Please verify your credentials or try a demo account.',
    });
    return;
  }

  const session = issueSession(record.user, req, res);
  recordAudit(record.user.fullName, record.user.role, 'LOGIN', `Signed in via /api/auth/login (${record.user.email}).`);
  res.json(session);
});

app.post('/api/auth/register', (req, res) => {
  const email = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const fullNameRaw = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const orgRaw = typeof req.body?.organization === 'string' ? req.body.organization.trim() : '';

  if (!email || !isValidEmail(email)) {
    res.status(400).json({ code: 'VALIDATION_ERROR', field: 'email', error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    res.status(400).json({
      code: 'VALIDATION_ERROR',
      field: 'password',
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
    });
    return;
  }
  if (usersByEmail.has(email)) {
    res.status(409).json({
      code: 'DUPLICATE_EMAIL',
      field: 'email',
      error: 'An account with this email already exists. Please sign in instead.',
    });
    return;
  }

  const derivedName =
    fullNameRaw.slice(0, 80) ||
    email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  // Always force reviewer role server-side regardless of payload
  const newUser: AuthUser = {
    id: `usr-${crypto.randomBytes(6).toString('hex')}`,
    email,
    fullName: derivedName,
    organization: orgRaw.slice(0, 120) || 'Independent Workspace',
    role: 'reviewer',
    plan: 'Team Reviewer',
    createdAt: new Date().toISOString(),
  };

  const salt = crypto.randomBytes(16).toString('hex');
  const record: StoredUser = {
    user: newUser,
    salt,
    passwordHash: hashPassword(password, salt),
  };
  usersByEmail.set(email, record);
  usersById.set(newUser.id, record);

  const session = issueSession(newUser, req, res);
  recordAudit(newUser.fullName, newUser.role, 'REGISTER', `Created reviewer account (${newUser.email}).`);
  res.status(201).json(session);
});

app.post('/api/auth/logout', (req: AuthedRequest, res) => {
  if (req.authToken) {
    sessions.delete(req.authToken);
  }
  if (req.authUser) {
    recordAudit(req.authUser.fullName, req.authUser.role, 'LOGOUT', 'Signed out.');
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req: AuthedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ error: 'No active session.' });
    return;
  }
  res.json({
    user: req.authUser,
    tokenType: 'Bearer',
  });
});

app.patch('/api/account', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const record = usersById.get(userId);
  if (!record) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim().slice(0, 80) : '';
  const organization = typeof req.body?.organization === 'string' ? req.body.organization.trim().slice(0, 120) : '';
  if (fullName) record.user.fullName = fullName;
  if (organization) record.user.organization = organization;
  recordAudit(record.user.fullName, record.user.role, 'PROFILE_UPDATED', 'Updated account details.');
  res.json({ user: { ...record.user } });
});

// Dev-only role preview switcher (strictly disabled in production)
if (!IS_PROD) {
  app.post('/api/auth/dev-switch', (req: AuthedRequest, res) => {
    const role: UserRole = req.body?.role === 'admin' ? 'admin' : 'reviewer';
    const targetEmail = role === 'admin' ? 'admin@policypilot.ai' : 'reviewer@policypilot.ai';
    const record = usersByEmail.get(targetEmail);
    if (!record) {
      res.status(404).json({ error: 'Demo account unavailable.' });
      return;
    }
    const session = issueSession(record.user, req, res);
    recordAudit(record.user.fullName, record.user.role, 'DEV_ROLE_SWITCH', `Switched dev preview session to ${role}.`);
    res.json(session);
  });
}

// ---------- Rules / Knowledge Base Routes ----------
app.get('/api/rules', (_req, res) => {
  res.json({ rules: regulationsStore });
});

app.post('/api/rules', requireAdmin, (req: AuthedRequest, res) => {
  const reg = req.body as Partial<RegulationItem>;
  if (!reg?.title || typeof reg.title !== 'string' || !reg.title.trim()) {
    res.status(400).json({ error: 'Rule title is required.' });
    return;
  }
  if (!Array.isArray(reg.passages) || reg.passages.length === 0) {
    res.status(400).json({ error: 'At least one rule passage is required.' });
    return;
  }

  const created: RegulationItem = {
    id: `reg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    code:
      typeof reg.code === 'string' && reg.code.trim()
        ? reg.code.trim().toUpperCase().slice(0, 40)
        : `CUSTOM-POL-${regulationsStore.length + 1}`,
    title: reg.title.trim().slice(0, 140),
    category:
      typeof reg.category === 'string' && reg.category.trim()
        ? reg.category.trim().slice(0, 80)
        : 'Internal Corporate Policy',
    chunks: Math.max(48, Number(reg.chunks) || 120),
    lastUpdated: new Date().toISOString().slice(0, 10),
    status: 'Active',
    tags: Array.isArray(reg.tags)
      ? reg.tags.filter((t): t is string => typeof t === 'string').slice(0, 6)
      : ['Custom', 'Rule'],
    passages: reg.passages.slice(0, 10).map((p, i) => ({
      id: `p-${Date.now()}-${i}`,
      article: typeof p.article === 'string' && p.article.trim() ? p.article.trim() : `Rule §${i + 1}`,
      title: typeof p.title === 'string' && p.title.trim() ? p.title.trim() : reg.title!.trim(),
      text: typeof p.text === 'string' ? p.text.trim() : '',
      keywords: Array.isArray(p.keywords)
        ? p.keywords.filter((k): k is string => typeof k === 'string' && k.trim().length > 0).slice(0, 15)
        : [],
      compliantTemplate: typeof p.compliantTemplate === 'string' ? p.compliantTemplate.trim() : undefined,
      rationale: typeof p.rationale === 'string' ? p.rationale.trim() : undefined,
    })),
  };

  regulationsStore.unshift(created);
  recordAudit(
    req.authUser!.fullName,
    req.authUser!.role,
    'RULE_ADDED',
    `Added rulebook "${created.code}" (${created.title}).`
  );
  res.status(201).json({ rule: created });
});

app.patch('/api/rules/:id/toggle', requireAdmin, (req: AuthedRequest, res) => {
  const rule = regulationsStore.find((r) => r.id === req.params.id);
  if (!rule) {
    res.status(404).json({ error: 'Rule not found.' });
    return;
  }
  rule.status = rule.status === 'Active' ? 'Paused' : 'Active';
  rule.lastUpdated = new Date().toISOString().slice(0, 10);
  recordAudit(
    req.authUser!.fullName,
    req.authUser!.role,
    'RULE_TOGGLED',
    `Set "${rule.code}" status to ${rule.status}.`
  );
  res.json({ rule });
});

// ---------- Audit Logs & Usage Routes ----------
app.get('/api/audit-logs', (_req, res) => {
  res.json({ logs: auditLogsStore });
});

app.get('/api/usage', (_req, res) => {
  res.json({
    activeRulesCount: regulationsStore.filter((r) => r.status === 'Active').length,
    totalAuditEvents: auditLogsStore.length,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

// ---------- Live Gemini Compliance Evaluation Route ----------
interface AiClauseAudit {
  section: string;
  originalText: string;
  status: 'compliant' | 'violation' | 'warning';
  severity?: 'violation' | 'warning';
  title?: string;
  regulation?: string;
  sourceSnippet?: string;
  explanation: string;
  suggestedFix?: string;
  confidence: number;
  scoreImpact: number;
}

interface AiEvaluationResponse {
  documentTitle: string;
  summary: string;
  clauses: AiClauseAudit[];
}

const EVALUATION_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    documentTitle: { type: 'string' },
    summary: { type: 'string' },
    clauses: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          section: { type: 'string' },
          originalText: { type: 'string' },
          status: { type: 'string', enum: ['compliant', 'violation', 'warning'] },
          title: { type: 'string' },
          regulation: { type: 'string' },
          sourceSnippet: { type: 'string' },
          explanation: { type: 'string' },
          suggestedFix: { type: 'string' },
          confidence: { type: 'number' },
          scoreImpact: { type: 'integer' },
        },
        required: [
          'section',
          'originalText',
          'status',
          'explanation',
          'confidence',
          'scoreImpact',
        ],
      },
    },
  },
  required: ['documentTitle', 'summary', 'clauses'],
};

function buildWorkspaceResult(
  title: string,
  counterparty: string,
  activeRegs: RegulationItem[],
  aiResult: AiEvaluationResponse,
  sourceNote: string
) {
  const clauses: Array<Record<string, unknown>> = [];
  const violations: Record<string, unknown> = {};
  const reasoningSteps: Array<Record<string, unknown>> = [];
  let violCounter = 0;
  const nowStr = new Date().toISOString().slice(11, 19);

  aiResult.clauses.forEach((c, idx) => {
    const clauseId = `cl-ai-${idx + 1}`;
    const isFlagged = c.status === 'violation' || c.status === 'warning';
    const sectionLabel = c.section?.trim() || `Clause ${idx + 1}`;

    if (isFlagged) {
      violCounter += 1;
      const violId = `viol-ai-${violCounter}`;
      const fixedText = c.suggestedFix?.trim() || c.originalText;
      const severity = c.status === 'warning' ? 'warning' : 'violation';
      const regulation = c.regulation?.trim() || activeRegs[0]?.code || 'Active Policy';
      const snippet = c.sourceSnippet?.trim() || `“${regulation} compliance requirement”`;
      const confidence = Math.max(55, Math.min(99.9, Number(c.confidence) || 92));
      const scoreImpact = Math.max(4, Math.min(30, Math.round(Number(c.scoreImpact) || (severity === 'violation' ? 16 : 9))));

      clauses.push({
        id: clauseId,
        section: sectionLabel,
        text: c.originalText,
        originalText: c.originalText,
        fixedText,
        status: severity,
        violationId: violId,
      });

      violations[violId] = {
        id: violId,
        clauseId,
        section: sectionLabel,
        severity,
        title: c.title?.trim() || `${regulation} Risk Identified`,
        regulation,
        sourceSnippet: snippet,
        explanation: c.explanation,
        confidence,
        scoreImpact,
        status: 'open',
      };

      reasoningSteps.push({
        id: `step-ai-${idx + 1}`,
        stepNumber: idx + 1,
        clauseId,
        violationId: violId,
        section: sectionLabel,
        retrievedDoc: regulation,
        verdict: severity,
        confidence,
        latency: `${420 + idx * 95}ms`,
        summary: c.explanation,
        ragPassage: snippet,
      });
    } else {
      const confidence = Math.max(60, Math.min(99.9, Number(c.confidence) || 97));
      clauses.push({
        id: clauseId,
        section: sectionLabel,
        text: c.originalText,
        status: 'compliant',
        violationId: null,
      });

      reasoningSteps.push({
        id: `step-ai-${idx + 1}`,
        stepNumber: idx + 1,
        clauseId,
        violationId: null,
        section: sectionLabel,
        retrievedDoc: c.regulation?.trim() || activeRegs[0]?.code || 'Active Rules',
        verdict: 'compliant',
        confidence,
        latency: `${290 + idx * 60}ms`,
        summary: c.explanation,
        ragPassage: c.sourceSnippet?.trim() || 'No conflicts found against active compliance rules.',
      });
    }
  });

  const doc = {
    id: `PROP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
    title: title.trim() || aiResult.documentTitle || 'AI Compliance Review',
    counterparty: counterparty.trim() || 'Team Review',
    author: `PolicyPilot Gemini Backend (${MODEL_NAME})`,
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
    regulations: activeRegs.map((r) => r.code.split(' ')[0]),
    clauses,
  };

  const violCount = Object.keys(violations).length;
  const messages = [
    {
      id: `msg-w-${Date.now()}`,
      agent: 'worker',
      name: 'Worker Agent',
      role: 'Live AI Intake',
      timestamp: nowStr,
      content: `${sourceNote} Submitted "${doc.title}" (${clauses.length} clauses) to Audit Agent powered by ${MODEL_NAME}.`,
      citation: null,
      whySummary: 'Processed server-side through the /api/proposals backend.',
    },
    {
      id: `msg-p-${Date.now() + 1}`,
      agent: 'policy',
      name: 'Audit Agent',
      role: 'Gemini Compliance Verifier',
      timestamp: nowStr,
      content: aiResult.summary,
      citation: violCount > 0 ? `${violCount} Live AI Findings` : 'All Clear',
      violationId: Object.keys(violations)[0],
      whySummary: `Evaluated live against ${activeRegs.length} active rulebooks.`,
    },
  ];

  return { doc, violations, reasoningSteps, messages };
}

app.post('/api/proposals/evaluate', async (req: AuthedRequest, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 180) : 'Submitted Proposal';
  const counterparty = typeof req.body?.counterparty === 'string' ? req.body.counterparty.trim().slice(0, 120) : 'Team Review';
  const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.trim() : '';

  if (!rawText) {
    res.status(400).json({ error: 'Please provide document text to evaluate.' });
    return;
  }
  if (rawText.length > 40000) {
    res.status(400).json({ error: 'Document text exceeds the 40,000-character limit.' });
    return;
  }

  const activeRegs = regulationsStore.filter((r) => r.status === 'Active');
  const rulesContext = summarizeActiveRules(activeRegs);

  try {
    const aiResult = await runGeminiJson<AiEvaluationResponse>({
      thinkingLevel: 'low',
      systemInstruction: `You are PolicyPilot's Audit Agent, an expert regulatory compliance verifier.
Analyze the submitted proposal clause by clause against the provided ACTIVE RULES.
Rules:
1. Preserve each clause's original wording verbatim in originalText.
2. Mark status as "violation" for clear rule breaches, "warning" for high-risk gaps or ambiguous language, or "compliant" when safe.
3. For every "violation" or "warning", cite the exact rule article in regulation, include a short sourceSnippet explaining the mandate, write a clear plain-English explanation, provide a concrete safer rewrite in suggestedFix, and set scoreImpact (violation: 12-22, warning: 6-12, compliant: 0).
4. Return concise, accurate confidence percentages (70-99).
5. Write a 1-2 sentence executive summary.`,
      input: `ACTIVE RULES:\n${rulesContext}\n\nDOCUMENT TITLE: ${title}\nPROPOSAL TEXT:\n${rawText}`,
      schema: EVALUATION_SCHEMA,
    });

    const workspace = buildWorkspaceResult(
      title,
      counterparty,
      activeRegs,
      aiResult,
      `Evaluated "${title}".`
    );

    recordAudit(
      req.authUser?.fullName ?? 'Guest Reviewer',
      req.authUser?.role ?? 'reviewer',
      'AI_EVALUATE',
      `Live Gemini audit of "${workspace.doc.title}" — ${Object.keys(workspace.violations).length} finding(s).`
    );

    res.json({ ...workspace, engine: MODEL_NAME });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/proposals/draft', async (req: AuthedRequest, res) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  if (!prompt) {
    res.status(400).json({ error: 'Please enter a prompt describing the policy to draft.' });
    return;
  }
  if (prompt.length > 4000) {
    res.status(400).json({ error: 'Prompt is too long (maximum 4,000 characters).' });
    return;
  }

  const activeRegs = regulationsStore.filter((r) => r.status === 'Active');
  const rulesContext = summarizeActiveRules(activeRegs);

  try {
    const aiResult = await runGeminiJson<AiEvaluationResponse>({
      thinkingLevel: 'low',
      systemInstruction: `You are PolicyPilot's dual Worker Agent + Audit Agent.
Step 1 (Worker Agent): Draft a realistic 4-to-5 clause policy/contract based on the user's prompt. Intentionally include 2 realistic compliance risks and 1 warning (subtle real-world draft mistakes such as unconsented recording, public AI data sharing, indefinite retention, or automated scoring without human review) alongside 1-2 clean compliant clauses so the reviewer can demonstrate human-in-the-loop redline sign-off.
Step 2 (Audit Agent): Audit every drafted clause against the provided ACTIVE RULES. Cite exact rule articles, explain risks in plain English, and supply compliant suggestedFix rewrites for every violation/warning.
Set scoreImpact to 12-20 for violations, 6-11 for warnings, and 0 for compliant clauses.`,
      input: `ACTIVE RULES:\n${rulesContext}\n\nUSER DRAFT REQUEST:\n${prompt}`,
      schema: EVALUATION_SCHEMA,
    });

    const workspace = buildWorkspaceResult(
      aiResult.documentTitle || 'AI-Drafted Policy Review',
      'Drafted by Worker Agent (Live Gemini)',
      activeRegs,
      aiResult,
      'Drafted a new policy from your prompt.'
    );

    recordAudit(
      req.authUser?.fullName ?? 'Guest Reviewer',
      req.authUser?.role ?? 'reviewer',
      'AI_DRAFT',
      `Drafted & audited "${workspace.doc.title}" via Gemini — ${Object.keys(workspace.violations).length} finding(s).`
    );

    res.json({ ...workspace, engine: MODEL_NAME });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ---------- Custom Condition-Based AI Agents ----------
interface CustomAgentRecord {
  agent: {
    id: string;
    name: string;
    sourceDocName: string;
    description: string;
    createdAt: string;
    condition?: string;
    sourceType: 'condition' | 'document';
  };
  rules: Array<{
    id: string;
    title: string;
    citation: string;
    severity: 'violation' | 'warning';
    enabled: boolean;
    triggers: string[];
    suggestedFix: string;
    rationale: string;
    agentId: string;
    agentName: string;
  }>;
}

const customAgentsStore: CustomAgentRecord[] = [];

const BUILD_AGENT_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    agentName: { type: 'string' },
    description: { type: 'string' },
    rules: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          citation: { type: 'string' },
          severity: { type: 'string', enum: ['violation', 'warning'] },
          triggers: {
            type: 'array',
            items: { type: 'string' },
          },
          suggestedFix: { type: 'string' },
          rationale: { type: 'string' },
        },
        required: [
          'title',
          'citation',
          'severity',
          'triggers',
          'suggestedFix',
          'rationale',
        ],
      },
    },
  },
  required: ['agentName', 'description', 'rules'],
};

const AGENT_EVALUATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    score: { type: 'integer' },
    summary: { type: 'string' },
    clauses: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          index: { type: 'integer' },
          status: { type: 'string', enum: ['compliant', 'violation', 'warning'] },
          ruleTitle: { type: 'string' },
          citation: { type: 'string' },
          rationale: { type: 'string' },
          suggestedRewrite: { type: 'string' },
        },
        required: ['index', 'status', 'rationale', 'suggestedRewrite'],
      },
    },
  },
  required: ['score', 'summary', 'clauses'],
};

app.get('/api/agents', (_req, res) => {
  res.json({
    agents: customAgentsStore.map((entry) => entry.agent),
    rules: customAgentsStore.flatMap((entry) => entry.rules),
  });
});

app.post('/api/agents/build', async (req: AuthedRequest, res) => {
  const condition =
    typeof req.body?.condition === 'string' ? req.body.condition.trim() : '';
  const requestedName =
    typeof req.body?.agentName === 'string' ? req.body.agentName.trim().slice(0, 80) : '';

  if (condition.length < 8) {
    res.status(400).json({
      error: 'Please describe the condition your AI agent should check (at least a short sentence).',
    });
    return;
  }
  if (condition.length > 4000) {
    res.status(400).json({
      error: 'Condition description exceeds the 4,000-character limit.',
    });
    return;
  }

  try {
    const aiResult = await runGeminiJson<{
      agentName: string;
      description: string;
      rules: Array<{
        title: string;
        citation: string;
        severity: 'violation' | 'warning';
        triggers: string[];
        suggestedFix: string;
        rationale: string;
      }>;
    }>({
      thinkingLevel: 'low',
      systemInstruction: `You are PolicyPilot's Agent Architect.
Given a user's plain-English checking condition, design a focused compliance-checking AI Agent and 2 to 5 concrete, enforceable rules derived strictly from that condition.
Guidelines:
1. If the user gave an agentName, use it; otherwise create a crisp 2-4 word name (e.g., "Vendor Retention Guard", "Refund Policy Checker").
2. Write a 1-sentence plain-English description of what this agent checks.
3. For each rule:
   - title: short clear name.
   - citation: short rule ID or relevant framework reference (e.g., "CUSTOM-RET-01", "GDPR Art. 33", "SOC 2 CC6.1").
   - severity: "violation" for strict breaches or "warning" for caution items.
   - triggers: 3 to 6 concise lowercase words or short phrases commonly appearing in violating clauses (so fast keyword scanning catches them immediately).
   - rationale: 1 clear sentence explaining why a clause breaks this condition.
   - suggestedFix: a compliant, drop-in replacement sentence that satisfies the user's condition.`,
      input: `${requestedName ? `PREFERRED AGENT NAME: ${requestedName}\n` : ''}USER CONDITION:\n${condition}`,
      schema: BUILD_AGENT_SCHEMA,
    });

    const agentId = `agent-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const finalName = requestedName || aiResult.agentName?.trim().slice(0, 80) || 'Custom Condition Agent';
    const createdAt = new Date().toTimeString().slice(0, 5);

    const agent = {
      id: agentId,
      name: finalName,
      sourceDocName: 'AI Condition',
      description: aiResult.description?.trim() || condition.slice(0, 140),
      createdAt,
      condition,
      sourceType: 'condition' as const,
    };

    const generatedRules = (aiResult.rules ?? []).slice(0, 6).map((r, idx) => ({
      id: `rule-${agentId}-${idx + 1}`,
      title: r.title?.trim() || `${finalName} Rule ${idx + 1}`,
      citation: r.citation?.trim() || `COND-0${idx + 1}`,
      severity: r.severity === 'warning' ? ('warning' as const) : ('violation' as const),
      enabled: true,
      triggers: Array.isArray(r.triggers)
        ? r.triggers
            .map((t) => String(t).trim().toLowerCase())
            .filter((t) => t.length > 0)
            .slice(0, 8)
        : [],
      suggestedFix:
        r.suggestedFix?.trim() ||
        'Revise this clause to satisfy the configured compliance condition.',
      rationale:
        r.rationale?.trim() || `Checks against condition: ${condition.slice(0, 120)}`,
      agentId,
      agentName: finalName,
    }));

    if (generatedRules.length === 0) {
      res.status(502).json({
        error: 'Gemini did not return any checking rules. Please try describing the condition more clearly.',
      });
      return;
    }

    customAgentsStore.unshift({ agent, rules: generatedRules });
    if (customAgentsStore.length > 50) customAgentsStore.length = 50;

    recordAudit(
      req.authUser?.fullName ?? 'Guest Reviewer',
      req.authUser?.role ?? 'reviewer',
      'AGENT_BUILT_FROM_CONDITION',
      `Built AI agent "${finalName}" with ${generatedRules.length} rule(s) from plain-English condition.`
    );

    res.status(201).json({ agent, rules: generatedRules, engine: MODEL_NAME });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.delete('/api/agents/:id', (req: AuthedRequest, res) => {
  const idx = customAgentsStore.findIndex((entry) => entry.agent.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Custom agent not found.' });
    return;
  }
  const removed = customAgentsStore.splice(idx, 1)[0];
  recordAudit(
    req.authUser?.fullName ?? 'Guest Reviewer',
    req.authUser?.role ?? 'reviewer',
    'AGENT_DELETED',
    `Removed custom agent "${removed.agent.name}".`
  );
  res.json({ ok: true });
});

app.post('/api/agents/evaluate', async (req: AuthedRequest, res) => {
  const docTitle =
    typeof req.body?.docTitle === 'string' ? req.body.docTitle.trim().slice(0, 160) : 'Proposal';
  const clauses = Array.isArray(req.body?.clauses)
    ? req.body.clauses
        .map((c: unknown) => (typeof c === 'string' ? c.trim() : ''))
        .filter((c: string) => c.length > 0)
        .slice(0, 25)
    : [];
  const agentName =
    typeof req.body?.agentName === 'string' ? req.body.agentName.trim().slice(0, 80) : 'PolicyPilot Agent';
  const condition =
    typeof req.body?.condition === 'string' ? req.body.condition.trim().slice(0, 4000) : '';
  const rulesList = Array.isArray(req.body?.rules) ? req.body.rules.slice(0, 20) : [];

  if (clauses.length === 0) {
    res.status(400).json({ error: 'No document clauses provided to evaluate.' });
    return;
  }

  const numberedClauses = clauses
    .map((text: string, idx: number) => `Clause index ${idx}: ${text}`)
    .join('\n\n');

  const rulesSummary = rulesList
    .map((r: { title?: string; citation?: string; severity?: string; rationale?: string }) =>
      `- [${r.citation ?? 'RULE'}] (${r.severity ?? 'violation'}) ${r.title ?? ''}: ${r.rationale ?? ''}`
    )
    .join('\n');

  try {
    const aiResult = await runGeminiJson<{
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
    }>({
      thinkingLevel: 'low',
      systemInstruction: `You are "${agentName}", a specialized compliance-checking AI agent.
Evaluate EVERY numbered clause semantically against the user's checking CONDITION and ACTIVE RULES (catch paraphrased or implied violations even when exact keywords are absent).
Return one entry per clause index (0 to ${clauses.length - 1}).
- For compliant clauses: status="compliant", suggestedRewrite=original clause verbatim, rationale="Satisfies agent condition."
- For violations/warnings: cite the best matching rule/condition ID in citation, explain why in plain English in rationale, and write a clean compliant replacement clause in suggestedRewrite (preserving any leading numbering like "2. Title: ").
- Compute an overall compliance score from 15 to 100.`,
      input: `AGENT NAME: ${agentName}
${condition ? `PRIMARY CONDITION:\n${condition}\n` : ''}
ACTIVE RULES:
${rulesSummary || '(Use the primary condition directly.)'}

DOCUMENT TITLE: ${docTitle}
CLAUSES:
${numberedClauses}`,
      schema: AGENT_EVALUATE_SCHEMA,
    });

    const returnedByIndex = new Map<number, (typeof aiResult.clauses)[number]>();
    for (const item of aiResult.clauses ?? []) {
      const idx = Math.round(Number(item.index));
      if (Number.isInteger(idx) && idx >= 0 && idx < clauses.length) {
        returnedByIndex.set(idx, item);
      }
    }
    const normalizedClauses = clauses.map((origText: string, idx: number) => {
      const match = returnedByIndex.get(idx);
      if (!match) {
        return {
          index: idx,
          status: 'compliant' as const,
          ruleTitle: agentName,
          citation: 'Primary Condition',
          rationale: 'No issues detected for this clause.',
          suggestedRewrite: origText,
        };
      }
      return {
        index: idx,
        status:
          match.status === 'violation' || match.status === 'warning'
            ? match.status
            : ('compliant' as const),
        ruleTitle: match.ruleTitle || agentName,
        citation: match.citation || 'Primary Condition',
        rationale: match.rationale || 'Reviewed against agent condition.',
        suggestedRewrite:
          match.status === 'compliant'
            ? origText
            : match.suggestedRewrite?.trim() || origText,
      };
    });

    const clampedScore = Math.max(15, Math.min(100, Math.round(Number(aiResult.score) || 100)));

    recordAudit(
      req.authUser?.fullName ?? 'Guest Reviewer',
      req.authUser?.role ?? 'reviewer',
      'AGENT_LIVE_EVALUATE',
      `"${agentName}" ran semantic Gemini check on "${docTitle}" -> Score ${clampedScore}/100.`
    );

    res.json({
      score: clampedScore,
      summary: aiResult.summary,
      clauses: normalizedClauses,
      engine: MODEL_NAME,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// JSON 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ---------- Vite Middleware (Dev) or Static Assets (Prod) ----------
async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[PolicyPilot server error]:', err.message);
    res.status(500).json({ error: 'Internal server error.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    const aiState = process.env.GEMINI_API_KEY?.trim() ? 'configured' : 'missing';
    console.log(
      `[PolicyPilot] Server listening on http://0.0.0.0:${PORT} (mode=${IS_PROD ? 'prod' : 'dev'}, GEMINI_API_KEY=${aiState})`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start PolicyPilot server:', err);
  process.exit(1);
});
