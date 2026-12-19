import { FormEvent, useEffect, useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Database,
  LogIn,
  LogOut,
  Moon,
  Palette,
  Server,
  Shield,
  ShieldCheck,
  Sun,
  User,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import {
  AccountProfile,
  getApiBaseUrl,
  getBackendEndpoints,
  setApiBaseUrl,
  testBackendConnection,
} from '../services/backendConfig';
import { AuthUser, UserRole } from '../types/compliance';
import { COLOR_SCHEMES, ColorSchemeId } from '../services/colorThemes';

export type SettingsTab = 'account' | 'appearance' | 'usage' | 'backend';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  account: AccountProfile;
  currentUser: AuthUser | null;
  userRole: UserRole;
  onSaveAccount: (next: AccountProfile) => void;
  onSwitchRoleDev: (role: UserRole) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  activeRulesCount: number;
  proposalsCheckedCount: number;
  onShowToast: (msg: string) => void;
  colorScheme: ColorSchemeId;
  onChangeColorScheme: (scheme: ColorSchemeId) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  audioGuideEnabled: boolean;
  onToggleAudioGuide: () => void;
  robotVisible: boolean;
  onSetRobotVisible: (visible: boolean) => void;
  initialTab?: SettingsTab;
}

export function SettingsModal({
  open,
  onClose,
  account,
  currentUser,
  userRole,
  onSaveAccount,
  onSwitchRoleDev,
  onOpenLogin,
  onLogout,
  activeRulesCount,
  proposalsCheckedCount,
  onShowToast,
  colorScheme,
  onChangeColorScheme,
  darkMode,
  onToggleDarkMode,
  audioGuideEnabled,
  onToggleAudioGuide,
  robotVisible,
  onSetRobotVisible,
  initialTab = 'account',
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [draftAccount, setDraftAccount] = useState<AccountProfile>(account);
  const [apiBaseInput, setApiBaseInput] = useState<string>(() => getApiBaseUrl());

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [initialTab, open]);

  useEffect(() => {
    if (open) {
      setDraftAccount(account);
    }
  }, [account, open]);
  const [testingConn, setTestingConn] = useState(false);
  const [connResult, setConnResult] = useState<{
    connected: boolean;
    message: string;
  } | null>(null);
  const [copiedEnv, setCopiedEnv] = useState(false);

  if (!open) return null;

  const initials = draftAccount.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const usageMeters = [
    {
      label: 'Proposals Checked (Monthly)',
      used: Math.max(14, proposalsCheckedCount),
      limit: 500,
      unit: 'proposals',
      barColor: 'bg-indigo-600',
    },
    {
      label: 'AI Rewrite Credits',
      used: 380,
      limit: 2000,
      unit: 'credits',
      barColor: 'bg-emerald-500',
    },
    {
      label: 'Active Compliance Rules',
      used: activeRulesCount,
      limit: 50,
      unit: 'rules',
      barColor: 'bg-violet-500',
    },
    {
      label: 'Team Reviewer Seats',
      used: 4,
      limit: 10,
      unit: 'seats',
      barColor: 'bg-amber-500',
    },
  ];

  const envTemplate = `VITE_API_BASE_URL="${apiBaseInput || '/api'}"
DATABASE_URL="postgresql://postgres:PASSWORD@HOST:5432/policypilot"
SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
OPENAI_API_KEY="YOUR_OPENAI_API_KEY"
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"`;

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    onSaveAccount(draftAccount);
    onShowToast('Account details saved');
  };

  const handleSaveEndpoint = () => {
    const saved = setApiBaseUrl(apiBaseInput);
    setApiBaseInput(saved);
    onShowToast(`Backend API base path set to ${saved}`);
  };

  const handleTestConnection = async () => {
    setApiBaseUrl(apiBaseInput);
    setTestingConn(true);
    const res = await testBackendConnection();
    setConnResult(res);
    setTestingConn(false);
  };

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(envTemplate);
      setCopiedEnv(true);
      window.setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      setCopiedEnv(false);
    }
  };

  const endpoints = getBackendEndpoints();

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-4 animate-fadeIn"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] sm:max-h-[88vh] animate-slideUp"
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950/70">
          <div>
            <h2 id="settings-title" className="text-lg font-bold tracking-tight">Workspace Settings</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage your account, monthly usage limits, and backend connection
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body Split */}
        <div className="flex-1 grid md:grid-cols-12 overflow-hidden">
          {/* Left Settings Navigation */}
          <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 p-2 sm:p-3 flex md:flex-col gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setTab('account')}
              className={`flex-1 md:flex-none w-auto md:w-full px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-semibold flex items-center justify-center md:justify-start gap-2 whitespace-nowrap transition cursor-pointer ${
                tab === 'account'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
              }`}
            >
              <User className="h-4 w-4" />
              Account Details
            </button>

            <button
              type="button"
              onClick={() => setTab('appearance')}
              className={`flex-1 md:flex-none w-auto md:w-full px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-semibold flex items-center justify-center md:justify-start gap-2 whitespace-nowrap transition cursor-pointer ${
                tab === 'appearance'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
              }`}
            >
              <Palette className="h-4 w-4" />
              Color Schemes
            </button>

            <button
              type="button"
              onClick={() => setTab('usage')}
              className={`flex-1 md:flex-none w-auto md:w-full px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-semibold flex items-center justify-center md:justify-start gap-2 whitespace-nowrap transition cursor-pointer ${
                tab === 'usage'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
              }`}
            >
              <Activity className="h-4 w-4" />
              Usage &amp; Limits
            </button>

            <button
              type="button"
              onClick={() => setTab('backend')}
              className={`flex-1 md:flex-none w-auto md:w-full px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-semibold flex items-center justify-center md:justify-start gap-2 whitespace-nowrap transition cursor-pointer ${
                tab === 'backend'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
              }`}
            >
              <Database className="h-4 w-4" />
              Backend &amp; API Setup
            </button>
          </aside>

          {/* Right Panel Content */}
          <div className="md:col-span-8 p-4 sm:p-6 overflow-y-auto">
            {tab === 'account' && (
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold flex items-center justify-center text-base shrink-0">
                    {initials || 'AR'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-base truncate">
                      {draftAccount.fullName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {draftAccount.email} · {draftAccount.plan}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${
                        userRole === 'admin'
                          ? 'border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300'
                          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {userRole === 'admin' ? (
                        <Shield className="h-3 w-3" />
                      ) : (
                        <UserCheck className="h-3 w-3" />
                      )}
                      {userRole}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-4 w-4" />
                      {currentUser ? 'Signed in' : 'Guest'}
                    </span>
                  </div>
                </div>

                {/* Dev Role Preview Switcher */}
                <div className="p-4 rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.05] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Development Role Preview
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Quickly test Reviewer vs Admin UI permissions while mock auth is active.
                      </p>
                    </div>
                    {currentUser ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLogout();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 transition cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Logout
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenLogin();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        Sign In
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['reviewer', 'admin'] as const).map((roleOption) => {
                      const active = userRole === roleOption;
                      return (
                        <button
                          key={roleOption}
                          type="button"
                          onClick={() => onSwitchRoleDev(roleOption)}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition cursor-pointer ${
                            active
                              ? roleOption === 'admin'
                                ? 'border-violet-500 bg-violet-600 text-white shadow-sm'
                                : 'border-emerald-500 bg-emerald-600 text-white shadow-sm'
                              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-500/50'
                          }`}
                        >
                          {roleOption === 'admin' ? (
                            <Shield className="h-3.5 w-3.5" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" />
                          )}
                          {roleOption}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={draftAccount.fullName}
                      onChange={(e) =>
                        setDraftAccount({ ...draftAccount, fullName: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Work Email
                    </label>
                    <input
                      type="email"
                      value={draftAccount.email}
                      disabled={Boolean(currentUser)}
                      onChange={(e) =>
                        setDraftAccount({ ...draftAccount, email: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-65"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Assigned Role (managed by system)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={userRole === 'admin' ? 'Admin' : 'Reviewer'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/70 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Organization
                    </label>
                    <input
                      type="text"
                      value={draftAccount.organization}
                      onChange={(e) =>
                        setDraftAccount({
                          ...draftAccount,
                          organization: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20 transition cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save Account Details
                  </button>
                </div>
              </form>
            )}

            {tab === 'appearance' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Choose Your Color Scheme &amp; Background
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      10 curated themes that update the page background color, ambient glow, cards, buttons, and highlights instantly.
                    </p>
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    {COLOR_SCHEMES.length} Themes
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {COLOR_SCHEMES.map((scheme) => {
                    const active = colorScheme === scheme.id;
                    const previewBg = darkMode ? scheme.bgDarkSwatch : scheme.bgLightSwatch;
                    return (
                      <button
                        key={scheme.id}
                        type="button"
                        onClick={() => {
                          onChangeColorScheme(scheme.id);
                          onShowToast(`Switched theme to ${scheme.name}`);
                        }}
                        className={`group relative rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                          active
                            ? 'border-indigo-500 bg-indigo-500/[0.08] ring-2 ring-indigo-500/30 shadow-md'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-600 hover:-translate-y-0.5'
                        }`}
                      >
                        {/* Live mini background + accent preview strip */}
                        <div
                          className="mb-3 h-10 w-full rounded-xl border border-black/10 dark:border-white/10 p-2 flex items-center justify-between overflow-hidden"
                          style={{
                            backgroundColor: previewBg,
                            backgroundImage: `radial-gradient(circle at 18% 50%, ${scheme.glowRgba}, transparent 62%)`,
                          }}
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-3.5 w-3.5 rounded-md shadow-sm"
                              style={{ backgroundColor: scheme.primarySwatch }}
                            />
                            <span
                              className="h-2 w-10 rounded-full opacity-80"
                              style={{ backgroundColor: scheme.secondarySwatch }}
                            />
                          </div>
                          <div className="flex items-center gap-1" title="Light & dark background swatches">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: scheme.bgLightSwatch }}
                            />
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-white/20"
                              style={{ backgroundColor: scheme.bgDarkSwatch }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {scheme.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {scheme.tagline}
                            </div>
                          </div>
                          {active && (
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Display Mode + Robot & Audio Assistant */}
                <div className="grid sm:grid-cols-2 gap-3 pt-1">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold">Display Mode</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {darkMode ? 'Dark canvas' : 'Light canvas'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleDarkMode}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold hover:border-indigo-500/50 cursor-pointer"
                    >
                      {darkMode ? (
                        <>
                          <Sun className="h-3.5 w-3.5 text-amber-400" />
                          Light
                        </>
                      ) : (
                        <>
                          <Moon className="h-3.5 w-3.5 text-slate-700" />
                          Dark
                        </>
                      )}
                    </button>
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold">Audio Hover Guide</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Robot narrates hovered items
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleAudioGuide}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                        audioGuideEnabled
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      {audioGuideEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Compass className="h-4 w-4 text-indigo-500" />
                    <div>
                      <div className="text-xs font-bold">Roaming Robot Assistant</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Keep the PolicyPilot robot floating across every screen
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSetRobotVisible(!robotVisible)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                      robotVisible
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {robotVisible ? 'Shown' : 'Hidden'}
                  </button>
                </div>
              </div>
            )}

            {tab === 'usage' && (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.06] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                      Current Plan
                    </div>
                    <div className="text-lg font-bold mt-0.5">{account.plan}</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Monthly usage resets on the 1st of each month
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-emerald-500">
                    In Good Standing
                  </span>
                </div>

                <div className="space-y-4">
                  {usageMeters.map((m) => {
                    const pct = Math.min(100, Math.round((m.used / m.limit) * 100));
                    return (
                      <div
                        key={m.label}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {m.label}
                          </span>
                          <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                            {m.used.toLocaleString()} / {m.limit.toLocaleString()} {m.unit} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-sm bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${m.barColor} transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'backend' && (
              <div className="space-y-5">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Server className="h-4 w-4 text-indigo-500" />
                      <h3 className="text-sm font-bold">Backend API Route</h3>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      FastAPI / Express Proxy
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Point this to your backend server or use <code className="font-mono text-indigo-500">/api</code> proxy routes. Keep database credentials and AI API keys strictly in server environment variables.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={apiBaseInput}
                      onChange={(e) => setApiBaseInput(e.target.value)}
                      placeholder="/api or http://localhost:8000/api"
                      className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={handleSaveEndpoint}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Save Path
                    </button>
                    <button
                      type="button"
                      onClick={handleTestConnection}
                      disabled={testingConn}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer disabled:opacity-60"
                    >
                      {testingConn ? 'Testing...' : 'Test Connection'}
                    </button>
                  </div>

                  {connResult && (
                    <div
                      className={`p-3 rounded-xl text-xs border ${
                        connResult.connected
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {connResult.message}
                    </div>
                  )}
                </div>

                {/* Server Env Variables & Endpoint Reference */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">
                      Server Environment Variables (.env / Secrets)
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyEnv}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:underline cursor-pointer"
                    >
                      {copiedEnv ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy .env Template
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
                    {envTemplate}
                  </pre>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                      Ready API Endpoints:
                    </div>
                    <div className="font-mono grid sm:grid-cols-2 gap-1">
                      <span>POST {endpoints.authLogin}</span>
                      <span>POST {endpoints.authRegister}</span>
                      <span>POST {endpoints.authLogout}</span>
                      <span>GET {endpoints.authMe}</span>
                      <span>GET {endpoints.rules}</span>
                      <span>POST {endpoints.evaluateProposal}</span>
                      <span>GET {endpoints.proposals}</span>
                      <span>GET {endpoints.auditLogs}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
