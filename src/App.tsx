import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  History,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Moon,
  PlusCircle,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import {
  INITIAL_MESSAGES,
  INITIAL_PROPOSAL_DOC,
  INITIAL_REASONING_STEPS,
  INITIAL_REGULATIONS,
  INITIAL_VIOLATIONS,
} from './data/platformData';
import {
  evaluateStudioIntoWorkspace,
} from './services/complianceEngine';
import {
  createRuleOnBackend,
  draftProposalOnBackend,
  evaluateProposalOnBackend,
  fetchRulesFromBackend,
  toggleRuleOnBackend,
} from './services/apiClient';
import {
  AccountProfile,
  DEFAULT_ACCOUNT_PROFILE,
} from './services/backendConfig';
import {
  getCurrentSession,
  hydrateSession,
  logout as authLogout,
  subscribeSession,
  switchRoleForDev,
  updateSessionProfile,
} from './services/authService';
import {
  AgentMessage,
  AppScreen,
  AuthSession,
  ProposalDocument,
  ReasoningStep,
  RegulationItem,
  UserRole,
  ViolationItem,
} from './types/compliance';
import { LandingScreen } from './components/LandingScreen';
import { LoginScreen } from './components/LoginScreen';
import { RegisterScreen } from './components/RegisterScreen';
import { PolicyPilotLogo } from './components/PolicyPilotLogo';
import { ComplianceStudioScreen } from './components/ComplianceStudioScreen';
import { LiveWorkspaceScreen } from './components/LiveWorkspaceScreen';
import { ViolationDetailDrawer } from './components/ViolationDetailDrawer';
import { DashboardScreen } from './components/DashboardScreen';
import { NewProposalScreen } from './components/NewProposalScreen';
import { KnowledgeBaseScreen } from './components/KnowledgeBaseScreen';
import { AuditLogScreen } from './components/AuditLogScreen';
import { ExportReportModal } from './components/ExportReportModal';
import { CommandPalette } from './components/CommandPalette';
import { SettingsModal, SettingsTab } from './components/SettingsModal';
import { RobotCompanion } from './components/RobotCompanion';
import {
  applyColorScheme,
  ColorSchemeId,
  getColorSchemeMeta,
  loadSavedColorScheme,
} from './services/colorThemes';

const THEME_STORAGE_KEY = 'policypilot_theme';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved === 'dark';
    } catch {
      // ignore storage errors
    }
    return true;
  });
  const [screen, setScreen] = useState<AppScreen>('landing');
  const [regulations, setRegulations] =
    useState<RegulationItem[]>(INITIAL_REGULATIONS);
  const [doc, setDoc] = useState<ProposalDocument>(INITIAL_PROPOSAL_DOC);
  const [violations, setViolations] =
    useState<Record<string, ViolationItem>>(INITIAL_VIOLATIONS);
  const [messages, setMessages] = useState<AgentMessage[]>(INITIAL_MESSAGES);
  const [reasoningSteps, setReasoningSteps] = useState<ReasoningStep[]>(
    INITIAL_REASONING_STEPS
  );
  const [activeClauseId, setActiveClauseId] = useState('cl-2');
  const [drawerViolationId, setDrawerViolationId] = useState<string | null>(
    null
  );
  const [exportReportData, setExportReportData] = useState<{
    id: string;
    title: string;
    score: number;
    hash?: string;
  } | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] =
    useState<SettingsTab>('account');
  const [colorScheme, setColorScheme] = useState<ColorSchemeId>(() =>
    loadSavedColorScheme()
  );
  const [audioGuideEnabled, setAudioGuideEnabled] = useState(false);
  const [robotVisible, setRobotVisible] = useState(true);
  const [session, setSession] = useState<AuthSession | null>(() =>
    getCurrentSession()
  );
  const [account, setAccount] = useState<AccountProfile>(DEFAULT_ACCOUNT_PROFILE);
  const [proposalsCheckedCount, setProposalsCheckedCount] = useState(142);
  const [toast, setToast] = useState<string | null>(null);
  const [activeGraphNode, setActiveGraphNode] = useState('policy');
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    applyColorScheme(colorScheme);
  }, [colorScheme]);

  const activeSchemeMeta = useMemo(
    () => getColorSchemeMeta(colorScheme),
    [colorScheme]
  );

  const openSettingsTab = useCallback((tab: SettingsTab) => {
    setSettingsInitialTab(tab);
    setSettingsOpen(true);
  }, []);

  const currentUser = session?.user ?? null;
  const currentRole: UserRole = currentUser?.role ?? 'reviewer';

  useEffect(() => {
    const unsub = subscribeSession((nextSession) => {
      setSession(nextSession);
    });
    void hydrateSession();
    void fetchRulesFromBackend()
      .then((serverRules) => {
        if (Array.isArray(serverRules) && serverRules.length > 0) {
          setRegulations(serverRules);
        }
      })
      .catch(() => {
        // Keep bundled fallback rules visible if server is unreachable
      });
    return unsub;
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setAccount(DEFAULT_ACCOUNT_PROFILE);
      return;
    }
    setAccount({
      fullName: currentUser.fullName,
      email: currentUser.email,
      role: currentUser.role === 'admin' ? 'Admin' : 'Reviewer',
      organization: currentUser.organization,
      plan: currentUser.plan,
    });
  }, [currentUser]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode);
    root.style.colorScheme = darkMode ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const complianceScore = useMemo(() => {
    const items = Object.values(violations);
    if (items.length === 0) return 100;
    const totalImpact = items.reduce((acc, v) => acc + v.scoreImpact, 0);
    const base = Math.max(40, 97 - totalImpact);
    const gained = items.reduce(
      (acc, v) =>
        v.status === 'accepted' || v.status === 'edited'
          ? acc + v.scoreImpact
          : acc,
      0
    );
    return Math.min(97, base + gained);
  }, [violations]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setSettingsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setSettingsOpen(false);
        setDrawerViolationId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAcceptFix = useCallback(
    (violationId: string) => {
      setViolations((prev) => ({
        ...prev,
        [violationId]: { ...prev[violationId], status: 'accepted' },
      }));
      setDrawerViolationId(null);
      setActiveGraphNode('approve');
      showToast('Redline accepted — Compliance Score recalculated');
    },
    [showToast]
  );

  const handleEditFix = useCallback(
    (violationId: string, editedText: string) => {
      setViolations((prev) => ({
        ...prev,
        [violationId]: {
          ...prev[violationId],
          status: 'edited',
          editedText,
        },
      }));
      setDrawerViolationId(null);
      setActiveGraphNode('approve');
      showToast('Custom edit applied — Compliance Score recalculated');
    },
    [showToast]
  );

  const handleRejectFix = useCallback(
    (violationId: string, note?: string) => {
      setViolations((prev) => ({
        ...prev,
        [violationId]: {
          ...prev[violationId],
          status: 'rejected',
          decisionNote: note,
        },
      }));
      setDrawerViolationId(null);
      showToast('Suggestion rejected — Original clause preserved');
    },
    [showToast]
  );

  const handleRevertFix = useCallback(
    (violationId: string) => {
      setViolations((prev) => ({
        ...prev,
        [violationId]: {
          ...prev[violationId],
          status: 'open',
          editedText: undefined,
          decisionNote: undefined,
        },
      }));
      showToast('Reverted clause to open review');
    },
    [showToast]
  );

  const handleAcceptAllFixes = useCallback(() => {
    setViolations((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (next[k].status === 'open') {
          next[k] = { ...next[k], status: 'accepted' };
        }
      });
      return next;
    });
    setActiveGraphNode('approve');
    showToast('All pending AI redlines applied');
  }, [showToast]);

  const handleAnalyzeCustomDocument = useCallback(
    async (payload: {
      title: string;
      counterparty: string;
      rawText: string;
    }): Promise<string | null> => {
      try {
        const result = await evaluateProposalOnBackend(payload);
        setDoc(result.doc);
        setViolations(result.violations);
        setReasoningSteps(result.reasoningSteps);
        setMessages(result.messages);
        setActiveClauseId(result.doc.clauses[0]?.id ?? '');
        setActiveGraphNode(
          Object.keys(result.violations).length > 0 ? 'policy' : 'approve'
        );
        setScreen('workspace');
        setProposalsCheckedCount((c) => c + 1);
        const count = Object.keys(result.violations).length;
        showToast(
          count > 0
            ? `Analyzed "${result.doc.title}" via Gemini — ${count} finding(s) flagged`
            : `Analyzed "${result.doc.title}" via Gemini — all clauses compliant`
        );
        return null;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach backend AI evaluation route.';
        showToast(message);
        return message;
      }
    },
    [showToast]
  );

  const handleDraftWithAI = useCallback(
    async (prompt: string): Promise<string | null> => {
      try {
        const result = await draftProposalOnBackend(prompt);
        setDoc(result.doc);
        setViolations(result.violations);
        setReasoningSteps(result.reasoningSteps);
        setMessages(result.messages);
        setActiveClauseId(result.doc.clauses[0]?.id ?? '');
        setActiveGraphNode(
          Object.keys(result.violations).length > 0 ? 'policy' : 'approve'
        );
        setScreen('workspace');
        setProposalsCheckedCount((c) => c + 1);
        const count = Object.keys(result.violations).length;
        showToast(
          count > 0
            ? `Drafted & audited "${result.doc.title}" via Gemini — ${count} finding(s)`
            : `Drafted & audited "${result.doc.title}" via Gemini — all compliant`
        );
        return null;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach backend AI drafting route.';
        showToast(message);
        return message;
      }
    },
    [showToast]
  );

  const handleSendStudioToWorkspace = useCallback(
    (payload: {
      title: string;
      content: string;
      rules: Parameters<typeof evaluateStudioIntoWorkspace>[2];
    }) => {
      const result = evaluateStudioIntoWorkspace(
        payload.title,
        payload.content,
        payload.rules
      );
      setDoc(result.doc);
      setViolations(result.violations);
      setReasoningSteps(result.reasoningSteps);
      setMessages(result.messages);
      setActiveClauseId(result.doc.clauses[0]?.id ?? '');
      setActiveGraphNode(
        Object.keys(result.violations).length > 0 ? 'policy' : 'approve'
      );
      setScreen('workspace');
      const count = Object.keys(result.violations).length;
      showToast(
        count > 0
          ? `Opened "${result.doc.title}" in Agent Workspace (${count} issue(s) flagged)`
          : `Opened "${result.doc.title}" in Agent Workspace (All compliant)`
      );
    },
    [showToast]
  );

  const handleAddRegulation = useCallback(
    (reg: RegulationItem) => {
      if (currentRole !== 'admin') {
        showToast('Admin role required to add Knowledge Base rules');
        return;
      }
      void createRuleOnBackend(reg)
        .then((saved) => {
          setRegulations((prev) => [saved, ...prev]);
          showToast(`Activated rule "${saved.code}" on backend Knowledge Base`);
        })
        .catch((err) => {
          showToast(
            err instanceof Error
              ? err.message
              : 'Admin sign-in required to add Knowledge Base rules.'
          );
        });
    },
    [currentRole, showToast]
  );

  const handleToggleRegulationStatus = useCallback(
    (regId: string) => {
      if (currentRole !== 'admin') {
        showToast('Admin role required to toggle Knowledge Base rules');
        return;
      }
      void toggleRuleOnBackend(regId)
        .then((updated) => {
          setRegulations((prev) =>
            prev.map((r) => (r.id === updated.id ? updated : r))
          );
          showToast(`Set "${updated.code}" status to ${updated.status}`);
        })
        .catch((err) => {
          showToast(
            err instanceof Error
              ? err.message
              : 'Admin sign-in required to toggle Knowledge Base rules.'
          );
        });
    },
    [currentRole, showToast]
  );

  const handleAuthSuccess = useCallback(
    (nextSession: AuthSession, mode: 'login' | 'register') => {
      setSession(nextSession);
      setScreen('dashboard');
      showToast(
        mode === 'register'
          ? `Account created as ${nextSession.user.role} — Welcome, ${nextSession.user.fullName}`
          : `Signed in as ${nextSession.user.fullName} (${nextSession.user.role})`
      );
    },
    [showToast]
  );

  const handleLogout = useCallback(async () => {
    await authLogout();
    setSession(null);
    setScreen('landing');
    showToast('Signed out successfully');
  }, [showToast]);

  const handleSwitchRoleDev = useCallback(
    async (role: UserRole) => {
      try {
        const nextSession = await switchRoleForDev(role);
        setSession(nextSession);
        showToast(`Dev preview switched to ${role.toUpperCase()} role`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to switch preview role.'
        );
      }
    },
    [showToast]
  );

  const handleSaveAccount = useCallback(
    (next: AccountProfile) => {
      setAccount(next);
      if (getCurrentSession()) {
        void updateSessionProfile({
          fullName: next.fullName,
          organization: next.organization,
        }).catch((err) => {
          showToast(
            err instanceof Error
              ? err.message
              : 'Failed to save account changes to server.'
          );
        });
      }
    },
    [showToast]
  );

  const sharedSettingsAndRobot = (
    <>
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        account={account}
        currentUser={currentUser}
        userRole={currentRole}
        onSaveAccount={handleSaveAccount}
        onSwitchRoleDev={handleSwitchRoleDev}
        onOpenLogin={() => setScreen('login')}
        onLogout={handleLogout}
        activeRulesCount={regulations.filter((r) => r.status === 'Active').length}
        proposalsCheckedCount={proposalsCheckedCount}
        onShowToast={showToast}
        colorScheme={colorScheme}
        onChangeColorScheme={setColorScheme}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        audioGuideEnabled={audioGuideEnabled}
        onToggleAudioGuide={() => setAudioGuideEnabled((a) => !a)}
        robotVisible={robotVisible}
        onSetRobotVisible={setRobotVisible}
        initialTab={settingsInitialTab}
      />
      <RobotCompanion
        screen={screen}
        audioEnabled={audioGuideEnabled}
        onToggleAudio={() => setAudioGuideEnabled((a) => !a)}
        visible={robotVisible}
        onSetVisible={setRobotVisible}
        onOpenThemes={() => openSettingsTab('appearance')}
      />
    </>
  );

  if (screen === 'landing') {
    return (
      <>
        <LandingScreen
          onEnterStudio={() => setScreen('studio')}
          onEnterWorkspace={() => setScreen('workspace')}
          onOpenLogin={() => setScreen('login')}
          onOpenRegister={() => setScreen('register')}
          onOpenDashboard={() => setScreen('dashboard')}
          onOpenThemes={() => openSettingsTab('appearance')}
          audioGuideEnabled={audioGuideEnabled}
          onToggleAudioGuide={() => setAudioGuideEnabled((a) => !a)}
          activeSchemeName={activeSchemeMeta.name}
          currentUser={currentUser}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
        />
        {sharedSettingsAndRobot}
      </>
    );
  }

  if (screen === 'login') {
    return (
      <>
        <LoginScreen
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onSuccess={(s) => handleAuthSuccess(s, 'login')}
          onGoToRegister={() => setScreen('register')}
          onBackHome={() => setScreen('landing')}
        />
        {sharedSettingsAndRobot}
      </>
    );
  }

  if (screen === 'register') {
    return (
      <>
        <RegisterScreen
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onSuccess={(s) => handleAuthSuccess(s, 'register')}
          onGoToLogin={() => setScreen('login')}
          onBackHome={() => setScreen('landing')}
        />
        {sharedSettingsAndRobot}
      </>
    );
  }

  const navItems: Array<{
    id: AppScreen;
    label: string;
    icon: typeof ShieldCheck;
  }> = [
    { id: 'studio', label: '3-Step Studio', icon: Layers },
    { id: 'workspace', label: 'Agent Workspace', icon: ShieldCheck },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'new', label: 'New Proposal', icon: PlusCircle },
    { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
    { id: 'audit', label: 'Audit Log', icon: History },
  ];

  const activeViolation = drawerViolationId
    ? violations[drawerViolationId] ?? null
    : null;
  const activeClauseForDrawer = activeViolation
    ? doc.clauses.find((c) => c.id === activeViolation.clauseId)
    : null;

  const openCommandPalette = () => setCmdOpen(true);
  const closeToast = () => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  };

  return (
    <div className="min-h-screen pp-app-bg text-slate-900 dark:text-slate-100 flex flex-col relative">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-48 left-1/4 h-[420px] w-[620px] rounded-full bg-indigo-500/[0.06] blur-[130px]" />
        <div className="absolute top-1/3 -right-32 h-[360px] w-[360px] rounded-full bg-violet-500/[0.05] blur-[120px]" />
      </div>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Top Navigation Shell */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-white/[0.07] bg-white/80 dark:bg-[#070B14]/80 backdrop-blur-2xl">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 2xl:gap-5 min-w-0 flex-1 overflow-hidden">
            <button
              type="button"
              onClick={() => setScreen('landing')}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 rounded-xl"
              aria-label="PolicyPilot home"
            >
              <div className="relative h-9 w-9 shrink-0 flex items-center justify-center">
                <PolicyPilotLogo className="h-9 w-9 drop-shadow-[0_5px_12px_rgba(37,99,235,0.35)]" />
              </div>
              <span className="flex flex-col leading-none">
                <span className="font-extrabold text-lg tracking-tight whitespace-nowrap">
                  <span className="text-black dark:text-white">Policy</span>
                  <span className="text-blue-600 dark:text-blue-400">Pilot</span>
                </span>
                <span className="mt-1 hidden 2xl:block font-mono text-[9px] uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                  Compliance OS
                </span>
              </span>
            </button>

            <nav
              aria-label="Main navigation"
              className="hidden xl:flex items-center gap-0.5 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setScreen(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`px-2 2xl:px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label="Open command menu"
              className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900 px-2.5 2xl:px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:border-indigo-500/50 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden md:inline xl:hidden 2xl:inline">Jump to...</span>
              <kbd className="hidden 2xl:inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Open account & dev role preview settings"
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold capitalize transition cursor-pointer whitespace-nowrap ${
                currentRole === 'admin'
                  ? 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300 hover:bg-violet-500/15'
                  : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15'
              }`}
            >
              {currentRole === 'admin' ? (
                <Shield className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{currentRole}</span>
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                title={`Signed in as ${currentUser.email} — Click to sign out`}
                className="inline-flex items-center gap-1.5 px-2.5 2xl:px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-300 transition cursor-pointer whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline xl:hidden 2xl:inline">Logout</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setScreen('login')}
                aria-label="Sign in"
                className="inline-flex items-center gap-1.5 px-2.5 2xl:px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-500/20 transition cursor-pointer whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline xl:hidden 2xl:inline">Sign in</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="inline-flex items-center gap-2 px-2.5 2xl:px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-500/50 transition cursor-pointer whitespace-nowrap"
            >
              <Settings className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
              <span className="hidden 2xl:inline">Settings</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>
          </div>
        </div>

        {/* Compact Navigation for Medium & Small Screens */}
        <nav
          aria-label="Section navigation"
          className="xl:hidden flex overflow-x-auto px-4 py-2 gap-1.5 border-t border-slate-200 dark:border-slate-800 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 flex items-center gap-1.5 cursor-pointer transition ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-[60] sm:max-w-md px-4 py-3 rounded-2xl bg-slate-900 dark:bg-indigo-600 text-white text-xs sm:text-sm font-semibold shadow-2xl border border-white/10 flex items-center gap-2.5 animate-toastIn"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
          <span className="flex-1 leading-snug">{toast}</span>
          <button
            type="button"
            onClick={closeToast}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Active Screen Viewport */}
      <main
        id="main-content"
        key={screen}
        className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 animate-screen-in"
      >
        {screen === 'studio' && (
          <ComplianceStudioScreen
            onSendToWorkspace={handleSendStudioToWorkspace}
            onShowToast={showToast}
          />
        )}

        {screen === 'workspace' && (
          <LiveWorkspaceScreen
            doc={doc}
            violations={violations}
            messages={messages}
            reasoningSteps={reasoningSteps}
            complianceScore={complianceScore}
            activeClauseId={activeClauseId}
            setActiveClauseId={setActiveClauseId}
            onOpenViolation={(vId) => setDrawerViolationId(vId)}
            onAcceptFix={handleAcceptFix}
            onEditFix={handleEditFix}
            onRejectFix={handleRejectFix}
            onRevertFix={handleRevertFix}
            onAcceptAllFixes={handleAcceptAllFixes}
            activeGraphNode={activeGraphNode}
            onOpenExportModal={() =>
              setExportReportData({
                id: doc.id,
                title: doc.title,
                score: complianceScore,
                hash: '0x9f84c29a771b402d88f1e41b',
              })
            }
          />
        )}

        {screen === 'dashboard' && (
          <DashboardScreen
            liveScore={complianceScore}
            onOpenWorkspace={() => setScreen('workspace')}
            onNavigate={setScreen}
          />
        )}

        {screen === 'new' && (
          <NewProposalScreen
            regulations={regulations}
            onDraftWithAI={handleDraftWithAI}
            onAnalyzeCustomDocument={handleAnalyzeCustomDocument}
          />
        )}

        {screen === 'knowledge' && (
          <KnowledgeBaseScreen
            regulations={regulations}
            userRole={currentRole}
            onAddRegulation={handleAddRegulation}
            onToggleRegulationStatus={handleToggleRegulationStatus}
            onOpenLogin={() => setScreen('login')}
          />
        )}

        {screen === 'audit' && (
          <AuditLogScreen
            liveScore={complianceScore}
            currentProposalId={doc.id}
            currentProposalTitle={doc.title}
            onOpenReportModal={(row) => setExportReportData(row)}
          />
        )}
      </main>

      {/* Violation Detail Slide-Over Drawer */}
      <ViolationDetailDrawer
        violation={activeViolation}
        clause={activeClauseForDrawer}
        onClose={() => setDrawerViolationId(null)}
        onAcceptFix={handleAcceptFix}
        onEditFix={handleEditFix}
        onRejectFix={handleRejectFix}
        onRevertFix={handleRevertFix}
      />

      {/* Export Certificate Modal */}
      <ExportReportModal
        report={exportReportData}
        doc={doc}
        violations={violations}
        onClose={() => setExportReportData(null)}
      />

      {/* Cmd+K Command Palette */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onNavigate={setScreen}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleTheme={() => setDarkMode((d) => !d)}
        isAuthenticated={Boolean(currentUser)}
        onLogout={handleLogout}
      />

      {/* Settings Modal & Roaming Robot Companion */}
      {sharedSettingsAndRobot}
    </div>
  );
}
