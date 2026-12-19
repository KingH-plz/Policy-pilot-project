import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
  UserCheck,
} from 'lucide-react';
import {
  AuthError,
  MIN_PASSWORD_LENGTH,
  register,
  validateRegistrationInput,
} from '../services/authService';
import { AuthSession } from '../types/compliance';
import { PolicyPilotLogo } from './PolicyPilotLogo';

interface RegisterScreenProps {
  darkMode: boolean;
  setDarkMode: (next: boolean) => void;
  onSuccess: (session: AuthSession) => void;
  onGoToLogin: () => void;
  onBackHome: () => void;
}

export function RegisterScreen({
  darkMode,
  setDarkMode,
  onSuccess,
  onGoToLogin,
  onBackHome,
}: RegisterScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordLongEnough = password.length >= MIN_PASSWORD_LENGTH;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errors = validateRegistrationInput({
      email,
      password,
      fullName,
      organization,
    });
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    setSubmitting(true);
    try {
      const session = await register({
        email,
        password,
        fullName,
        organization,
      });
      onSuccess(session);
    } catch (err) {
      if (err instanceof AuthError) {
        if (err.field) {
          setFieldErrors({ [err.field]: err.message });
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Unable to create your account right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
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

      {/* Main registration card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-[480px]">
          <div className="relative">
            <div className="absolute -inset-px rounded-[28px] bg-gradient-to-br from-indigo-500/50 via-violet-500/20 to-cyan-400/30 opacity-70 blur-[1px]" />
            <div className="relative rounded-[27px] border border-white/60 dark:border-white/10 bg-white/90 dark:bg-[#0B1020]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl shadow-indigo-950/20">
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                  <UserCheck className="h-3 w-3" />
                  Create workspace account
                </div>
                <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Get started with PolicyPilot
                </h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                  Create your account to draft and review policy proposals.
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
                    htmlFor="register-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                  >
                    Email address <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="register-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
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
                      aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-white/[0.03] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition ${
                        fieldErrors.email
                          ? 'border-rose-500/70'
                          : 'border-slate-300 dark:border-white/10'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p id="register-email-error" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="register-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                  >
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="register-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({ ...prev, password: undefined }));
                        }
                        if (formError) setFormError(null);
                      }}
                      placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby="register-password-hint"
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
                  <p
                    id="register-password-hint"
                    className={`mt-1.5 flex items-center gap-1.5 text-xs ${
                      fieldErrors.password
                        ? 'text-rose-600 dark:text-rose-400'
                        : passwordLongEnough
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {passwordLongEnough && !fieldErrors.password ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : null}
                    {fieldErrors.password ??
                      `Minimum ${MIN_PASSWORD_LENGTH} characters required.`}
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="register-full-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                    >
                      Full name <span className="font-normal normal-case text-slate-400">(optional)</span>
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="register-full-name"
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Alex Rivera"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-org"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                    >
                      Organization <span className="font-normal normal-case text-slate-400">(optional)</span>
                    </label>
                    <div className="relative">
                      <Building2 className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="register-org"
                        name="organization"
                        type="text"
                        autoComplete="organization"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="Acme Corp"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                      />
                    </div>
                  </div>
                </div>

                {/* Explicit note — no role selector provided */}
                <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.06] px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <UserCheck className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                  <span>
                    New accounts are automatically assigned the{' '}
                    <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      reviewer
                    </span>{' '}
                    role. Admin permissions are managed by workspace administrators.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="group w-full py-3 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 shadow-lg shadow-indigo-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Register
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={onGoToLogin}
                  className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
