import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  Shield,
  Sun,
  UserCheck,
} from 'lucide-react';
import {
  AuthError,
  DEV_DEMO_ACCOUNTS,
  getDevDemoHint,
  login,
  validateLoginInput,
} from '../services/authService';
import { AuthSession, UserRole } from '../types/compliance';
import { PolicyPilotLogo } from './PolicyPilotLogo';

interface LoginScreenProps {
  darkMode: boolean;
  setDarkMode: (next: boolean) => void;
  onSuccess: (session: AuthSession) => void;
  onGoToRegister: () => void;
  onBackHome: () => void;
}

export function LoginScreen({
  darkMode,
  setDarkMode,
  onSuccess,
  onGoToRegister,
  onBackHome,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errors = validateLoginInput({ email, password });
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    setSubmitting(true);
    try {
      const session = await login({ email, password });
      onSuccess(session);
    } catch (err) {
      if (err instanceof AuthError) {
        if (err.field) {
          setFieldErrors({ [err.field]: err.message });
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleFillDemo = (role: UserRole) => {
    const hint = getDevDemoHint(role);
    setEmail(hint.email);
    setPassword(hint.passcode);
    setFieldErrors({});
    setFormError(null);
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#F6F7FB] text-slate-900 dark:bg-[#060913] dark:text-slate-100 flex flex-col">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-48 -left-40 h-[520px] w-[520px] rounded-full bg-indigo-500/20 blur-[130px]" />
        <div className="absolute bottom-0 -right-32 h-[480px] w-[480px] rounded-full bg-violet-600/15 blur-[130px]" />
        <div className="hero-grid absolute inset-0 opacity-60" />
      </div>

      {/* Top bar */}
      <header className="relative z-20 border-b border-slate-200/60 dark:border-white/[0.06] bg-white/60 dark:bg-[#060913]/60 backdrop-blur-xl">
        <div className="max-w-7xl w-full mx-auto px-5 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-3 cursor-pointer rounded-xl shrink-0"
            aria-label="PolicyPilot home"
          >
            <PolicyPilotLogo className="h-9 w-9 drop-shadow-[0_6px_14px_rgba(37,99,235,0.35)]" />
            <span className="text-left leading-none">
              <span className="block text-xl font-extrabold tracking-tight">
                <span className="text-black dark:text-white">Policy</span>
                <span className="text-blue-600 dark:text-blue-400">Pilot</span>
              </span>
              <span className="mt-1 hidden sm:block text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                Compliance workspace
              </span>
            </span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] transition cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </button>
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] transition cursor-pointer"
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main auth card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-[460px] space-y-5">
          <div className="relative">
            <div className="absolute -inset-px rounded-[28px] bg-gradient-to-br from-indigo-500/50 via-violet-500/20 to-cyan-400/30 opacity-70 blur-[1px]" />
            <div className="relative rounded-[27px] border border-white/60 dark:border-white/10 bg-white/90 dark:bg-[#0B1020]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl shadow-indigo-950/20">
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                  <Lock className="h-3 w-3" />
                  Mock authentication preview
                </div>
                <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Welcome back
                </h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                  Sign in to open your compliance dashboard and review queue.
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs sm:text-sm text-rose-700 dark:text-rose-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => ({ ...prev, email: undefined }));
                        }
                        if (formError) setFormError(null);
                      }}
                      placeholder="you@company.com"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-white/[0.03] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition ${
                        fieldErrors.email
                          ? 'border-rose-500/70'
                          : 'border-slate-300 dark:border-white/10'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p id="login-email-error" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({ ...prev, password: undefined }));
                        }
                        if (formError) setFormError(null);
                      }}
                      placeholder="Enter your password"
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                      className={`w-full pl-10 pr-10 py-2.5 rounded-xl border bg-slate-50 dark:bg-white/[0.03] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition ${
                        fieldErrors.password
                          ? 'border-rose-500/70'
                          : 'border-slate-300 dark:border-white/10'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p id="login-password-error" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="group w-full py-3 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 shadow-lg shadow-indigo-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Login
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={onGoToRegister}
                  className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </p>
            </div>
          </div>

          {/* Development Role Testing Box */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/75 dark:bg-[#0B1020]/75 backdrop-blur-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                Development test accounts
              </span>
              <span className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                Click to fill
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {DEV_DEMO_ACCOUNTS.map((demo) => {
                const isAdmin = demo.role === 'admin';
                return (
                  <button
                    key={demo.email}
                    type="button"
                    onClick={() => handleFillDemo(demo.role)}
                    className="text-left rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.03] hover:border-indigo-500/50 hover:bg-indigo-500/[0.06] p-3 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      {isAdmin ? (
                        <Shield className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                      ) : (
                        <UserCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      )}
                      {demo.label}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {demo.email}
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      {demo.summary}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
