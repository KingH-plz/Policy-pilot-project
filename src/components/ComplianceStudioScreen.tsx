import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  PendingAiRuleProposal,
  StudioAuditLog,
  StudioDocument,
  StudioPolicyAgent,
  StudioRule,
} from '../types/compliance';
import {
  buildPolicyAgentFromDocument,
  evaluateStudioDocument,
  STARTER_POLICY_AGENTS,
  STARTER_STUDIO_DOCUMENTS,
  STARTER_STUDIO_RULES,
  synthesizeRuleFromPrompt,
} from '../services/studioEngine';
import {
  AgentSemanticEvaluationResult,
  buildAgentFromConditionOnBackend,
  deleteCustomAgentOnBackend,
  evaluateWithAgentOnBackend,
  fetchCustomAgentsFromBackend,
} from '../services/apiClient';
import { extractTextFromUploadedFile } from '../services/documentParser';
import {
  AppliedDocumentEdit,
  exportEditedDocument,
  getExportFormatLabel,
  triggerBlobDownload,
} from '../services/documentExporter';
import { ComplianceGauge } from './MetricsPrimitives';
import { OriginalFileViewer } from './OriginalFileViewer';

interface ComplianceStudioScreenProps {
  onSendToWorkspace: (payload: {
    title: string;
    content: string;
    rules: StudioRule[];
  }) => void;
  onShowToast?: (msg: string) => void;
}

function nowTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

const INITIAL_RULES: StudioRule[] = [
  { ...STARTER_STUDIO_RULES.gdpr_breach },
  { ...STARTER_STUDIO_RULES.gdpr_transfers },
  { ...STARTER_STUDIO_RULES.ai_training },
  { ...STARTER_STUDIO_RULES.soc2_encryption },
];

export function ComplianceStudioScreen({
  onSendToWorkspace,
  onShowToast,
}: ComplianceStudioScreenProps) {
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [agents, setAgents] = useState<StudioPolicyAgent[]>(() =>
    STARTER_POLICY_AGENTS.map((a) => ({ ...a }))
  );
  const [rules, setRules] = useState<StudioRule[]>(() =>
    INITIAL_RULES.map((r) => ({ ...r }))
  );
  const [documents, setDocuments] = useState<StudioDocument[]>(() =>
    STARTER_STUDIO_DOCUMENTS.map((d) => ({ ...d }))
  );
  const [activeDocId, setActiveDocId] = useState<string>('doc-risky-dpa');
  const [selectedAgentId, setSelectedAgentId] = useState<string>('all');
  const [logs, setLogs] = useState<StudioAuditLog[]>(() => [
    {
      time: nowTime(),
      actor: 'PolicyPilot',
      text: 'Initialized 3-Step Studio with 4 compliance rules and CloudPulse_Master_DPA_v1.txt.',
    },
  ]);
  const [draftRewrites, setDraftRewrites] = useState<Record<number, string>>({});
  const [keptOriginals, setKeptOriginals] = useState<Record<number, boolean>>({});
  const [scoreOverride, setScoreOverride] = useState<number | null>(null);
  const [bannerText, setBannerText] = useState(
    'Step 1: Add rules in plain English (with your approval) or manage your active rules.'
  );
  const [copiedFinal, setCopiedFinal] = useState(false);

  // Step 1: AI Agent Builder state (Describe Condition OR From Document)
  const [agentBuilderMode, setAgentBuilderMode] = useState<'condition' | 'document'>('condition');
  const [agentNameInput, setAgentNameInput] = useState('');
  const [agentConditionInput, setAgentConditionInput] = useState('');
  const [agentBuildError, setAgentBuildError] = useState<string | null>(null);
  const [agentPolicyDocName, setAgentPolicyDocName] = useState('Company_Policy.txt');
  const [agentPolicyText, setAgentPolicyText] = useState('');
  const [isBuildingAgent, setIsBuildingAgent] = useState(false);
  const [isParsingPolicyFile, setIsParsingPolicyFile] = useState(false);
  const [isParsingDocFile, setIsParsingDocFile] = useState(false);
  const [docViewMode, setDocViewMode] = useState<'original' | 'edit'>('original');
  const [isExportingDoc, setIsExportingDoc] = useState(false);
  const [appliedEditsByDoc, setAppliedEditsByDoc] = useState<
    Record<string, AppliedDocumentEdit[]>
  >({});
  const [initialContentByDoc, setInitialContentByDoc] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(STARTER_STUDIO_DOCUMENTS.map((d) => [d.id, d.content]))
  );

  // Step 3: Optional Live Gemini Semantic Audit state
  const [aiEvalResult, setAiEvalResult] = useState<AgentSemanticEvaluationResult | null>(null);
  const [isRunningAiEval, setIsRunningAiEval] = useState(false);
  const [aiEvalError, setAiEvalError] = useState<string | null>(null);

  useEffect(() => {
    void fetchCustomAgentsFromBackend()
      .then(({ agents: savedAgents, rules: savedRules }) => {
        if (savedAgents.length > 0) {
          setAgents((prev) => {
            const existingIds = new Set(prev.map((a) => a.id));
            const fresh = savedAgents.filter((a) => !existingIds.has(a.id));
            return [...fresh, ...prev];
          });
        }
        if (savedRules.length > 0) {
          setRules((prev) => {
            const existingIds = new Set(prev.map((r) => r.id));
            const fresh = savedRules.filter((r) => !existingIds.has(r.id));
            return [...fresh, ...prev];
          });
        }
      })
      .catch(() => {
        // Ignore offline load failures; starter agents remain available
      });
  }, []);

  // Step 1: AI Rule Synthesizer state
  const [rulePrompt, setRulePrompt] = useState(
    'Flag any vendor clause that permits sub-processor transfers outside approved regions without prior written notice or keeps personal data beyond 30 days after termination.'
  );
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [pendingAiRule, setPendingAiRule] =
    useState<PendingAiRuleProposal | null>(null);

  // Step 1: Manual Rule form state
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualEditId, setManualEditId] = useState<string | null>(null);
  const [manualTitle, setManualTitle] = useState('');
  const [manualCitation, setManualCitation] = useState('INTERNAL-POL');
  const [manualSeverity, setManualSeverity] = useState<'violation' | 'warning'>(
    'violation'
  );
  const [manualTriggers, setManualTriggers] = useState('');
  const [manualFix, setManualFix] = useState('');

  const activeDoc = useMemo(
    () => documents.find((d) => d.id === activeDocId) ?? documents[0],
    [documents, activeDocId]
  );

  const selectedAgent = useMemo(
    () => agents.find((a) => a.id === selectedAgentId) ?? null,
    [agents, selectedAgentId]
  );

  const rulesForEvaluation = useMemo(
    () =>
      selectedAgentId === 'all'
        ? rules
        : rules.filter((r) => r.agentId === selectedAgentId),
    [rules, selectedAgentId]
  );

  const { evaluations: keywordEvaluations, score: keywordScore } = useMemo(
    () => evaluateStudioDocument(activeDoc, rulesForEvaluation),
    [activeDoc, rulesForEvaluation]
  );

  const evaluations = useMemo(() => {
    if (!aiEvalResult) return keywordEvaluations;
    const byIndex = new Map(aiEvalResult.clauses.map((c) => [c.index, c]));
    return keywordEvaluations.map((ev) => {
      const ai = byIndex.get(ev.index);
      if (!ai) return ev;
      if (ai.status === 'compliant') {
        return {
          ...ev,
          status: 'compliant' as const,
          primaryRule: null,
          suggestedRewrite: ev.text,
        };
      }
      const syntheticRule: StudioRule = {
        id: `ai-live-${ev.index}`,
        title: ai.ruleTitle || selectedAgent?.name || 'AI Condition Check',
        citation: ai.citation || 'AI-CHECK',
        severity: ai.status === 'warning' ? 'warning' : 'violation',
        enabled: true,
        triggers: [],
        suggestedFix: ai.suggestedRewrite || ev.text,
        rationale: ai.rationale,
      };
      return {
        ...ev,
        status: ai.status,
        primaryRule: syntheticRule,
        matches: [syntheticRule],
        suggestedRewrite: ai.suggestedRewrite || ev.text,
      };
    });
  }, [aiEvalResult, keywordEvaluations, selectedAgent]);

  const computedScore = aiEvalResult ? aiEvalResult.score : keywordScore;
  const displayScore = scoreOverride !== null ? scoreOverride : computedScore;
  const activeRulesCount = rules.filter((r) => r.enabled).length;
  const evalActiveRulesCount = rulesForEvaluation.filter((r) => r.enabled).length;
  const flaggedEvaluations = evaluations.filter((e) => e.status !== 'compliant');
  const violationCount = evaluations.filter(
    (e) => e.status === 'violation'
  ).length;
  const warningCount = evaluations.filter((e) => e.status === 'warning').length;

  const appendLog = (actor: string, text: string) => {
    setLogs((prev) => [{ time: nowTime(), actor, text }, ...prev].slice(0, 30));
  };

  // ==================== STEP 1 HANDLERS ====================
  const handleUploadAgentPolicyFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsParsingPolicyFile(true);
    setBannerText(`Reading "${file.name}"...`);

    try {
      const parsed = await extractTextFromUploadedFile(file);
      setAgentPolicyDocName(file.name);
      setAgentPolicyText(parsed.text);
      if (!agentNameInput.trim()) {
        const cleanName = file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim();
        if (cleanName) {
          setAgentNameInput(`${cleanName} Agent`);
        }
      }
      const pageNote = parsed.pageCount ? ` (${parsed.pageCount} page${parsed.pageCount === 1 ? '' : 's'})` : '';
      setBannerText(
        `Loaded ${parsed.formatLabel} policy "${file.name}"${pageNote}. Name your agent and click "Create Policy Agent".`
      );
      onShowToast?.(`Loaded "${file.name}"`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : `Could not read "${file.name}". Try pasting the policy text directly.`;
      setBannerText(msg);
      onShowToast?.(msg);
    } finally {
      setIsParsingPolicyFile(false);
    }
  };

  const handleLoadSamplePolicyDoc = () => {
    setAgentNameInput('Vendor Security & AI Guard');
    setAgentPolicyDocName('Vendor_Security_Policy.txt');
    setAgentPolicyText(
      [
        '1. Customer data must never be used for AI model training or retained longer than 30 days after termination.',
        '2. Any confirmed Personal Data Breach must be reported within 24 hours without delay.',
        '3. Sub-processors require 30 days prior written notice before any overseas or third-country transfer.',
      ].join('\n\n')
    );
    setBannerText('Loaded sample policy document. Click "Build Policy Agent" to create the agent.');
  };

  const handleBuildAgentFromPolicy = () => {
    if (!agentNameInput.trim()) {
      setBannerText('Please give your new Policy Agent a name first.');
      return;
    }
    if (!agentPolicyText.trim()) {
      setBannerText('Please upload or paste a policy document first.');
      return;
    }
    setIsBuildingAgent(true);
    window.setTimeout(() => {
      const { agent, rules: generatedRules } = buildPolicyAgentFromDocument(
        agentNameInput,
        agentPolicyDocName,
        agentPolicyText
      );
      setAgents((prev) => [agent, ...prev]);
      setRules((prev) => [...generatedRules, ...prev]);
      setSelectedAgentId(agent.id);
      setScoreOverride(null);
      setDraftRewrites({});
      setKeptOriginals({});
      setIsBuildingAgent(false);
      setAgentNameInput('');
      setAgentPolicyText('');
      appendLog(
        'PolicyPilot AI',
        `Built Policy Agent "${agent.name}" from "${agent.sourceDocName}" with ${generatedRules.length} rule(s).`
      );
      setBannerText(
        `Agent "${agent.name}" is ready (${generatedRules.length} rules). Continue to Step 2 to check your proposal against it.`
      );
      onShowToast?.(`Created agent "${agent.name}"`);
    }, 280);
  };

  const handleBuildAgentFromCondition = async () => {
    const trimmedCondition = agentConditionInput.trim();
    if (trimmedCondition.length < 8) {
      setAgentBuildError('Please describe the condition your AI agent should check.');
      return;
    }

    setAgentBuildError(null);
    setIsBuildingAgent(true);
    try {
      const { agent, rules: generatedRules, engine } =
        await buildAgentFromConditionOnBackend({
          condition: trimmedCondition,
          agentName: agentNameInput.trim() || undefined,
        });

      setAgents((prev) => [agent, ...prev]);
      setRules((prev) => [...generatedRules, ...prev]);
      setSelectedAgentId(agent.id);
      setAiEvalResult(null);
      setAiEvalError(null);
      setScoreOverride(null);
      setDraftRewrites({});
      setKeptOriginals({});
      setAgentNameInput('');
      setAgentConditionInput('');
      appendLog(
        'PolicyPilot AI',
        `Built condition agent "${agent.name}" (${generatedRules.length} rule(s)) via ${engine ?? 'Gemini'}.`
      );
      setBannerText(
        `Agent "${agent.name}" created from your condition (${generatedRules.length} rules). Continue to Step 2 to test it on any proposal.`
      );
      onShowToast?.(`Created AI agent "${agent.name}"`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not build AI agent from that condition.';
      setAgentBuildError(msg);
      setBannerText(msg);
      onShowToast?.(msg);
    } finally {
      setIsBuildingAgent(false);
    }
  };

  const handleSetSampleCondition = (
    name: string,
    condition: string
  ) => {
    setAgentNameInput(name);
    setAgentConditionInput(condition);
    setAgentBuildError(null);
  };

  const handleRunLiveAiCheck = async () => {
    const blocks = activeDoc.content
      .split(/\n\s*\n/)
      .map((b) => b.trim())
      .filter(Boolean);
    if (blocks.length === 0) {
      setAiEvalError('Add proposal clauses in Step 2 before running a live AI check.');
      return;
    }

    setAiEvalError(null);
    setIsRunningAiEval(true);
    try {
      const result = await evaluateWithAgentOnBackend({
        docTitle: activeDoc.name,
        clauses: blocks,
        agentName: selectedAgent?.name ?? 'PolicyPilot Active Agents',
        condition: selectedAgent?.condition,
        rules: rulesForEvaluation.filter((r) => r.enabled),
      });
      setAiEvalResult(result);
      setScoreOverride(null);
      setDraftRewrites({});
      setKeptOriginals({});
      appendLog(
        selectedAgent?.name ?? 'PolicyPilot AI',
        `Live Gemini check on "${activeDoc.name}" -> Score ${result.score}/100. ${result.summary}`
      );
      setBannerText(
        `Live AI Check (${selectedAgent?.name ?? 'All Agents'}): Score ${result.score}/100 — ${result.summary}`
      );
      onShowToast?.(`Live AI check complete (Score: ${result.score}/100)`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Live AI check failed.';
      setAiEvalError(msg);
      setBannerText(msg);
      onShowToast?.(msg);
    } finally {
      setIsRunningAiEval(false);
    }
  };

  const handleDeleteAgent = (agentId: string) => {
    const target = agents.find((a) => a.id === agentId);
    setAgents((prev) => prev.filter((a) => a.id !== agentId));
    setRules((prev) => prev.filter((r) => r.agentId !== agentId));
    if (selectedAgentId === agentId) {
      setSelectedAgentId('all');
    }
    setAiEvalResult(null);
    setScoreOverride(null);
    if (target?.sourceType === 'condition') {
      void deleteCustomAgentOnBackend(agentId);
    }
    if (target) {
      appendLog('PolicyPilot', `Removed Policy Agent "${target.name}" and its rules.`);
      onShowToast?.(`Removed "${target.name}"`);
    }
  };

  const handleSetSamplePrompt = (kind: 'breach' | 'ai_training' | 'encryption') => {
    if (kind === 'breach') {
      setRulePrompt(
        'Flag any clause that delays security breach notification beyond 24 hours or 72 hours statutory reporting limits.'
      );
    } else if (kind === 'ai_training') {
      setRulePrompt(
        'Block any clause allowing customer data to be used for AI model training or retained past 30 days after contract end.'
      );
    } else {
      setRulePrompt(
        'Warn when a document mentions unencrypted or legacy http / tls 1.0 connections instead of modern encryption.'
      );
    }
  };

  const handleGenerateRuleProposal = () => {
    if (!rulePrompt.trim()) {
      setBannerText('Please describe a rule requirement first.');
      return;
    }
    setIsSynthesizing(true);
    window.setTimeout(() => {
      const proposal = synthesizeRuleFromPrompt(rulePrompt);
      setPendingAiRule(proposal);
      setIsSynthesizing(false);
      setBannerText(
        'Generated rule proposal. Review the command and click "Agree & Add Command / Rule" to activate.'
      );
    }, 260);
  };

  const handleAgreePendingRule = () => {
    if (!pendingAiRule) return;
    if (pendingAiRule.triggers.length === 0) {
      setBannerText('Please keep at least one trigger phrase before agreeing.');
      return;
    }

    const newRule: StudioRule = {
      id: `rule-ai-${Date.now()}`,
      title: pendingAiRule.title.trim() || 'Synthesized Policy Rule',
      citation: pendingAiRule.citation.trim() || 'AI-POLICY',
      severity: pendingAiRule.severity,
      enabled: true,
      triggers: pendingAiRule.triggers,
      suggestedFix: pendingAiRule.suggestedFix.trim(),
      rationale: `${pendingAiRule.rationale} Command: ${
        pendingAiRule.command.split('\n')[0]
      }`,
      ...(selectedAgent
        ? { agentId: selectedAgent.id, agentName: selectedAgent.name }
        : {}),
    };

    setRules((prev) => [newRule, ...prev]);
    setPendingAiRule(null);
    setScoreOverride(null);
    appendLog(
      'User Agreed',
      `Approved & added AI-generated rule "${newRule.title}" [${newRule.citation}].`
    );
    setBannerText(`Agreed & added rule "${newRule.title}" to Active Rules.`);
    onShowToast?.(`Added rule "${newRule.title}"`);
  };

  const handleLoadStarterPack = (pack: 'gdpr' | 'ai_data' | 'full') => {
    if (pack === 'gdpr') {
      setRules([
        { ...STARTER_STUDIO_RULES.gdpr_breach },
        { ...STARTER_STUDIO_RULES.gdpr_transfers },
      ]);
      setSelectedAgentId('agent-gdpr');
    } else if (pack === 'ai_data') {
      setRules([
        { ...STARTER_STUDIO_RULES.ai_training },
        { ...STARTER_STUDIO_RULES.soc2_encryption },
      ]);
      setSelectedAgentId('agent-security');
    } else {
      setRules(INITIAL_RULES.map((r) => ({ ...r })));
      setSelectedAgentId('all');
    }
    setScoreOverride(null);
    appendLog('PolicyPilot', `Loaded "${pack}" starter rule pack.`);
    setBannerText(`Loaded "${pack}" starter rule pack.`);
  };

  const handleToggleRule = (ruleId: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r))
    );
    setScoreOverride(null);
  };

  const handleDeleteRule = (ruleId: string) => {
    const target = rules.find((r) => r.id === ruleId);
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
    setScoreOverride(null);
    if (target) appendLog('PolicyPilot', `Removed rule "${target.title}".`);
  };

  const openManualAdd = () => {
    setManualEditId(null);
    setManualTitle('');
    setManualCitation('INTERNAL-POL');
    setManualSeverity('violation');
    setManualTriggers('');
    setManualFix('');
    setShowManualForm(true);
  };

  const openManualEdit = (rule: StudioRule) => {
    setManualEditId(rule.id);
    setManualTitle(rule.title);
    setManualCitation(rule.citation);
    setManualSeverity(rule.severity);
    setManualTriggers(rule.triggers.join(', '));
    setManualFix(rule.suggestedFix);
    setShowManualForm(true);
  };

  const handleSaveManualRule = () => {
    const triggers = manualTriggers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!manualTitle.trim() || triggers.length === 0) {
      setBannerText('Please enter a rule name and at least one trigger phrase.');
      return;
    }

    const fix =
      manualFix.trim() || 'Clause updated to satisfy compliance rule.';

    if (manualEditId) {
      setRules((prev) =>
        prev.map((r) =>
          r.id === manualEditId
            ? {
                ...r,
                title: manualTitle.trim(),
                citation: manualCitation.trim() || 'INTERNAL-POL',
                severity: manualSeverity,
                triggers,
                suggestedFix: fix,
                rationale: `Matched rule "${manualTitle.trim()}" (${
                  manualCitation.trim() || 'INTERNAL-POL'
                }).`,
              }
            : r
        )
      );
      appendLog('PolicyPilot', `Updated rule "${manualTitle.trim()}".`);
    } else {
      const created: StudioRule = {
        id: `rule-man-${Date.now()}`,
        title: manualTitle.trim(),
        citation: manualCitation.trim() || 'INTERNAL-POL',
        severity: manualSeverity,
        enabled: true,
        triggers,
        suggestedFix: fix,
        rationale: `Matched rule "${manualTitle.trim()}" (${
          manualCitation.trim() || 'INTERNAL-POL'
        }).`,
        ...(selectedAgent
          ? { agentId: selectedAgent.id, agentName: selectedAgent.name }
          : {}),
      };
      setRules((prev) => [created, ...prev]);
      appendLog(
        'PolicyPilot',
        `Added manual rule "${created.title}" [${created.citation}].`
      );
    }

    setScoreOverride(null);
    setShowManualForm(false);
  };

  // ==================== STEP 2 HANDLERS ====================
  const handleSelectDoc = (docId: string) => {
    setActiveDocId(docId);
    setAiEvalResult(null);
    setAiEvalError(null);
    setDraftRewrites({});
    setKeptOriginals({});
    setScoreOverride(null);
    const chosen = documents.find((d) => d.id === docId);
    if (chosen) {
      appendLog('Worker Agent', `Selected proposal "${chosen.name}".`);
    }
  };

  const handleUpdateDocTitle = (name: string) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === activeDoc.id
          ? { ...d, name: name || 'Untitled_Document.txt' }
          : d
      )
    );
  };

  const handleUpdateDocContent = (content: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === activeDoc.id ? { ...d, content } : d))
    );
    setAiEvalResult(null);
    setAiEvalError(null);
    setDraftRewrites({});
    setKeptOriginals({});
    setScoreOverride(null);
  };

  const handleUploadDocFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsParsingDocFile(true);
    setBannerText(`Loading "${file.name}"...`);

    try {
      const isImage =
        file.type.startsWith('image/') && !file.type.includes('svg');
      if (isImage) {
        const newDoc: StudioDocument = {
          id: `doc-up-${Date.now()}`,
          name: file.name,
          tag: 'IMAGE',
          content: '',
          originalFile: file,
          formatLabel: 'IMAGE',
        };
        setDocuments((prev) => [newDoc, ...prev]);
        setActiveDocId(newDoc.id);
        setDocViewMode('original');
        setAiEvalResult(null);
        setAiEvalError(null);
        setDraftRewrites({});
        setKeptOriginals({});
        setScoreOverride(null);
        appendLog('Worker Agent', `Uploaded image "${file.name}" for preview.`);
        setBannerText(
          `Loaded "${file.name}". Switch to "Edit Clauses" to add text for automated compliance checks.`
        );
        onShowToast?.(`Loaded "${file.name}"`);
        return;
      }

      const parsed = await extractTextFromUploadedFile(file);
      const newDoc: StudioDocument = {
        id: `doc-up-${Date.now()}`,
        name: file.name,
        tag: parsed.pageCount
          ? `${parsed.formatLabel} · ${parsed.pageCount}p`
          : parsed.formatLabel,
        content: parsed.text,
        originalFile: file,
        formatLabel: parsed.formatLabel,
        pageCount: parsed.pageCount,
      };
      setDocuments((prev) => [newDoc, ...prev]);
      setInitialContentByDoc((prev) => ({ ...prev, [newDoc.id]: parsed.text }));
      setAppliedEditsByDoc((prev) => ({ ...prev, [newDoc.id]: [] }));
      setActiveDocId(newDoc.id);
      setDocViewMode('original');
      setAiEvalResult(null);
      setAiEvalError(null);
      setDraftRewrites({});
      setKeptOriginals({});
      setScoreOverride(null);
      appendLog(
        'Worker Agent',
        `Uploaded ${parsed.formatLabel} proposal "${file.name}" (${parsed.text.length} chars).`
      );
      setBannerText(`Loaded "${file.name}" (${parsed.formatLabel}). Showing original file preview.`);
      onShowToast?.(`Loaded "${file.name}"`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : `Could not read "${file.name}". Try pasting the text directly.`;
      setBannerText(msg);
      onShowToast?.(msg);
    } finally {
      setIsParsingDocFile(false);
    }
  };

  const handleSelectAgent = (agentId: string) => {
    setSelectedAgentId(agentId);
    setAiEvalResult(null);
    setAiEvalError(null);
    setDraftRewrites({});
    setKeptOriginals({});
    setScoreOverride(null);
    const chosen = agents.find((a) => a.id === agentId);
    appendLog(
      'PolicyPilot',
      chosen
        ? `Selected agent "${chosen.name}" to check "${activeDoc.name}".`
        : `Selected All Active Agents to check "${activeDoc.name}".`
    );
  };

  // ==================== STEP 3 HANDLERS ====================
  const handleRunAuditAndOpenStep3 = () => {
    setActiveStep(3);
    const issues = evaluations.filter((e) => e.status !== 'compliant').length;
    const checkerName = selectedAgent ? selectedAgent.name : 'All Active Agents';
    appendLog(
      checkerName,
      `Verified "${activeDoc.name}" (${evaluations.length} clauses) -> Score: ${displayScore}/100 (${violationCount} violations, ${warningCount} warnings).`
    );
    setBannerText(
      `Step 3 (${checkerName}): ${issues} flagged clause(s) · Score: ${displayScore}/100. Click "Agree & Rewrite Line" to apply.`
    );
  };

  const handleAgreeRewriteLine = (clauseIndex: number) => {
    const ev = evaluations[clauseIndex];
    if (!ev || ev.status === 'compliant') return;

    const rewriteText = (
      draftRewrites[clauseIndex] ?? ev.suggestedRewrite
    ).trim();
    if (!rewriteText) return;

    const blocks = activeDoc.content
      .split(/\n\s*\n/)
      .map((b) => b.trim())
      .filter(Boolean);

    if (!blocks[clauseIndex]) return;
    const originalClauseText = blocks[clauseIndex];
    blocks[clauseIndex] = rewriteText;
    const nextContent = blocks.join('\n\n');

    setAppliedEditsByDoc((prev) => ({
      ...prev,
      [activeDoc.id]: [
        ...(prev[activeDoc.id] ?? []),
        { original: originalClauseText, updated: rewriteText },
      ],
    }));

    setDocuments((prev) =>
      prev.map((d) =>
        d.id === activeDoc.id ? { ...d, content: nextContent } : d
      )
    );

    const nextDrafts = { ...draftRewrites };
    delete nextDrafts[clauseIndex];
    setDraftRewrites(nextDrafts);

    const nextKept = { ...keptOriginals };
    delete nextKept[clauseIndex];
    setKeptOriginals(nextKept);

    if (aiEvalResult) {
      const nextClauses = aiEvalResult.clauses.map((c) =>
        c.index === clauseIndex
          ? {
              ...c,
              status: 'compliant' as const,
              rationale: 'Updated with approved AI rewrite.',
              suggestedRewrite: rewriteText,
            }
          : c
      );
      const remainingViolations = nextClauses.filter(
        (c) => c.status === 'violation'
      ).length;
      const remainingWarnings = nextClauses.filter(
        (c) => c.status === 'warning'
      ).length;
      const nextScore =
        remainingViolations === 0 && remainingWarnings === 0
          ? 97
          : Math.max(
              0,
              Math.min(100, 100 - remainingViolations * 22 - remainingWarnings * 10)
            );
      setAiEvalResult({
        ...aiEvalResult,
        score: nextScore,
        clauses: nextClauses,
      });
      setScoreOverride(null);
    } else {
      const previewEval = evaluateStudioDocument(
        { ...activeDoc, content: nextContent },
        rulesForEvaluation
      );
      const remaining = previewEval.evaluations.filter(
        (item) => item.status !== 'compliant'
      ).length;
      if (remaining === 0 && previewEval.score < 97) {
        setScoreOverride(97);
      } else {
        setScoreOverride(null);
      }
    }

    appendLog(
      'User Agreed',
      `Applied AI rewrite to ${ev.label} (${
        ev.primaryRule ? ev.primaryRule.citation : 'Policy'
      }).`
    );
    setBannerText(`Agreed & rewrote ${ev.label}.`);
    onShowToast?.(`Applied rewrite to ${ev.label}`);
  };

  const handleKeepOriginalLine = (clauseIndex: number) => {
    const ev = evaluations[clauseIndex];
    if (!ev) return;
    const nextDrafts = { ...draftRewrites };
    delete nextDrafts[clauseIndex];
    setDraftRewrites(nextDrafts);
    setKeptOriginals((prev) => ({ ...prev, [clauseIndex]: true }));
    appendLog(
      'User',
      `Kept original text for ${ev.label} without applying AI rewrite.`
    );
    setBannerText(`Kept original text on ${ev.label}.`);
  };

  const handleAgreeAllRewrites = () => {
    const flaggedIndices = flaggedEvaluations.map((e) => e.index);
    if (flaggedIndices.length === 0) {
      setBannerText('No pending violations to rewrite.');
      return;
    }

    const blocks = activeDoc.content
      .split(/\n\s*\n/)
      .map((b) => b.trim())
      .filter(Boolean);

    const newEdits: AppliedDocumentEdit[] = [];
    flaggedIndices.forEach((idx) => {
      const ev = evaluations[idx];
      if (blocks[idx] && ev) {
        const nextClause = (draftRewrites[idx] ?? ev.suggestedRewrite).trim();
        if (nextClause && nextClause !== blocks[idx]) {
          newEdits.push({ original: blocks[idx], updated: nextClause });
          blocks[idx] = nextClause;
        }
      }
    });

    if (newEdits.length > 0) {
      setAppliedEditsByDoc((prev) => ({
        ...prev,
        [activeDoc.id]: [...(prev[activeDoc.id] ?? []), ...newEdits],
      }));
    }

    const nextContent = blocks.join('\n\n');
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === activeDoc.id ? { ...d, content: nextContent } : d
      )
    );
    setDraftRewrites({});
    setKeptOriginals({});

    if (aiEvalResult) {
      const flaggedSet = new Set(flaggedIndices);
      const nextClauses = aiEvalResult.clauses.map((c) =>
        flaggedSet.has(c.index)
          ? {
              ...c,
              status: 'compliant' as const,
              rationale: 'Updated with approved AI rewrite.',
              suggestedRewrite: blocks[c.index] ?? c.suggestedRewrite,
            }
          : c
      );
      setAiEvalResult({
        ...aiEvalResult,
        score: 97,
        clauses: nextClauses,
      });
      setScoreOverride(null);
    } else {
      const previewEval = evaluateStudioDocument(
        { ...activeDoc, content: nextContent },
        rulesForEvaluation
      );
      if (
        previewEval.evaluations.filter((e) => e.status !== 'compliant').length ===
        0
      ) {
        setScoreOverride(97);
      }
    }

    appendLog(
      'User Agreed',
      `Applied AI rewrites across ${flaggedIndices.length} flagged clause(s).`
    );
    setBannerText(`Applied all AI rewrites across ${flaggedIndices.length} clause(s).`);
    onShowToast?.('Applied all AI rewrites');
  };

  const handleResetWorkspace = () => {
    setAgents(STARTER_POLICY_AGENTS.map((a) => ({ ...a })));
    setSelectedAgentId('all');
    setRules(INITIAL_RULES.map((r) => ({ ...r })));
    setDocuments(STARTER_STUDIO_DOCUMENTS.map((d) => ({ ...d })));
    setInitialContentByDoc(
      Object.fromEntries(STARTER_STUDIO_DOCUMENTS.map((d) => [d.id, d.content]))
    );
    setAppliedEditsByDoc({});
    setActiveDocId('doc-risky-dpa');
    setPendingAiRule(null);
    setAgentNameInput('');
    setAgentPolicyText('');
    setAgentConditionInput('');
    setAgentBuildError(null);
    setAiEvalResult(null);
    setAiEvalError(null);
    setDraftRewrites({});
    setKeptOriginals({});
    setScoreOverride(null);
    setActiveStep(1);
    setLogs([
      {
        time: nowTime(),
        actor: 'PolicyPilot',
        text: 'Reset studio to initial 3-step state.',
      },
    ]);
    setBannerText('Reset studio to initial agents, rules, and proposals.');
    onShowToast?.('Reset 3-Step Studio');
  };

  const handleCopyFinal = async () => {
    try {
      await navigator.clipboard.writeText(activeDoc.content);
      setCopiedFinal(true);
      setTimeout(() => setCopiedFinal(false), 2000);
    } catch {
      setCopiedFinal(false);
    }
  };

  const activeDocEdits = appliedEditsByDoc[activeDoc.id] ?? [];
  const activeDocHasChanges =
    activeDocEdits.length > 0 ||
    (initialContentByDoc[activeDoc.id] !== undefined &&
      initialContentByDoc[activeDoc.id] !== activeDoc.content);
  const activeExportFormat = getExportFormatLabel(
    activeDoc.name,
    activeDoc.formatLabel
  );

  const handleDownloadFinal = async () => {
    setIsExportingDoc(true);
    try {
      const result = await exportEditedDocument({
        fileName: activeDoc.name,
        content: activeDoc.content,
        originalFile: activeDoc.originalFile,
        formatLabel: activeDoc.formatLabel,
        edits: activeDocEdits,
        hasContentChanged: activeDocHasChanges,
      });
      triggerBlobDownload(result.blob, result.filename);
      const speedNote = `in ${result.durationMs}ms`;
      const msg = result.notice
        ? `Downloaded "${result.filename}" (${speedNote}) — ${result.notice}`
        : `Downloaded "${result.filename}" (${result.formatLabel}, ${speedNote}).`;
      appendLog('Export', msg);
      setBannerText(msg);
      onShowToast?.(`Downloaded "${result.filename}" (${speedNote})`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to export edited document.';
      setBannerText(msg);
      onShowToast?.(msg);
    } finally {
      setIsExportingDoc(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Header Bar with 3-Step Pipeline & Compliance Gauge */}
      <div className="sticky top-[108px] xl:top-16 z-20 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xl p-4 sm:p-5 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="Compliance Workflow Steps"
            className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#0B0F19] p-1"
          >
            <button
              type="button"
              onClick={() => setActiveStep(1)}
              aria-current={activeStep === 1 ? 'step' : undefined}
              className={`flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                activeStep === 1
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/5'
              }`}
            >
              <span className="font-mono font-bold">1.</span>
              <span>Add Rules</span>
              <span className="font-mono text-[11px] opacity-80 tabular-nums">
                ({activeRulesCount})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStep(2)}
              aria-current={activeStep === 2 ? 'step' : undefined}
              className={`flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                activeStep === 2
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/5'
              }`}
            >
              <span className="font-mono font-bold">2.</span>
              <span>Add Proposals</span>
              <span className="font-mono text-[11px] opacity-80 tabular-nums">
                ({documents.length})
              </span>
            </button>

            <button
              type="button"
              onClick={handleRunAuditAndOpenStep3}
              aria-current={activeStep === 3 ? 'step' : undefined}
              className={`flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                activeStep === 3
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/5'
              }`}
            >
              <span className="font-mono font-bold">3.</span>
              <span>Violations &amp; AI Rewrites</span>
              <span
                className={`font-mono text-[11px] font-bold tabular-nums ${
                  activeStep === 3
                    ? 'text-white'
                    : flaggedEvaluations.length === 0
                    ? 'text-emerald-500'
                    : 'text-rose-500'
                }`}
              >
                ({flaggedEvaluations.length})
              </span>
            </button>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0F19] px-3.5 py-1.5">
              <ComplianceGauge score={displayScore} size={46} />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Compliance Score
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      displayScore >= 90
                        ? 'text-emerald-500'
                        : displayScore >= 70
                        ? 'text-amber-500'
                        : 'text-rose-500'
                    }`}
                  >
                    {displayScore >= 90
                      ? 'COMPLIANT'
                      : displayScore >= 70
                      ? 'REVIEW'
                      : 'AT RISK'}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                  {violationCount} violation{violationCount === 1 ? '' : 's'} ·{' '}
                  {warningCount} warning{warningCount === 1 ? '' : 's'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetWorkspace}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0F19] px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Studio
            </button>
          </div>
        </div>

        <div className="border-t border-slate-200/70 dark:border-white/10 pt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <span className="text-indigo-600 dark:text-indigo-300">
            {bannerText}
          </span>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {agents.length} agent{agents.length === 1 ? '' : 's'} ·{' '}
            Checking with {selectedAgent ? selectedAgent.name : 'All Active Agents'} ({evalActiveRulesCount}) ·{' '}
            {documents.length} proposal{documents.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* ==================== STEP 1: ADD RULES ==================== */}
      {activeStep === 1 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/85 p-5">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
                Step 1 of 3 · Build Policy Agents &amp; Rules
              </span>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
                Upload Policy &amp; Create Your Agent
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Upload a policy document, give your agent a name, and let the AI build its rulebook—or add individual rules below.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveStep(2)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500 transition whitespace-nowrap"
            >
              Next: Add Proposals →
            </button>
          </div>

          {/* Policy Document Upload & AI Agent Builder */}
          <div className="rounded-3xl border border-indigo-500/30 dark:border-indigo-400/25 bg-white dark:bg-[#111827]/90 p-6 shadow-sm">
            <div className="grid gap-6 xl:grid-cols-12 items-start">
              {/* Left: Build AI Agent from Condition OR Policy Document */}
              <div className="xl:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/15 text-indigo-600 dark:text-indigo-300">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold">
                        Create an AI Checking Agent
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Just tell the AI what condition to enforce, or upload a policy document.
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#080C14] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAgentBuilderMode('condition');
                        setAgentBuildError(null);
                      }}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        agentBuilderMode === 'condition'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Describe Condition
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAgentBuilderMode('document');
                        setAgentBuildError(null);
                      }}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        agentBuilderMode === 'document'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      From Document
                    </button>
                  </div>
                </div>

                {agentBuilderMode === 'condition' ? (
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="studio-agent-name"
                        className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        Agent Name <span className="normal-case opacity-75">(optional — AI can name it)</span>
                      </label>
                      <input
                        id="studio-agent-name"
                        type="text"
                        value={agentNameInput}
                        onChange={(e) => setAgentNameInput(e.target.value)}
                        placeholder="e.g., Vendor Retention Guard"
                        className="w-full rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] px-3.5 py-2.5 text-sm font-medium focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="studio-agent-condition"
                        className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        Tell the AI What Condition to Check
                      </label>
                      <textarea
                        id="studio-agent-condition"
                        rows={4}
                        value={agentConditionInput}
                        onChange={(e) => {
                          setAgentConditionInput(e.target.value);
                          if (agentBuildError) setAgentBuildError(null);
                        }}
                        placeholder="e.g., Reject any vendor clause that keeps our data longer than 30 days after termination, shares customer emails with third parties, or takes more than 24 hours to report a breach."
                        className="w-full rounded-2xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] p-3.5 text-xs sm:text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] uppercase text-slate-400 mr-1">
                        Try:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleSetSampleCondition(
                            'Retention & AI Guard',
                            'Block any clause that lets a vendor keep customer data longer than 30 days after termination, use our data for AI model training, or transfer data overseas without prior written approval.'
                          )
                        }
                        className="cursor-pointer rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-1 text-[11px] font-medium hover:border-indigo-500/40"
                      >
                        30-Day Deletion &amp; No AI Training
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSetSampleCondition(
                            'Payment & Refund Auditor',
                            'Flag any contract that requires full payment upfront without a refund guarantee, allows unilateral price increases without 60 days notice, or locks us into auto-renewal longer than 12 months.'
                          )
                        }
                        className="cursor-pointer rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-1 text-[11px] font-medium hover:border-indigo-500/40"
                      >
                        Strict Payment &amp; Refund SLA
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSetSampleCondition(
                            'Marketing Claims Checker',
                            'Flag any marketing or product copy that guarantees 100% results, makes unverified medical or legal claims, or omits required user disclaimers.'
                          )
                        }
                        className="cursor-pointer rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-1 text-[11px] font-medium hover:border-indigo-500/40"
                      >
                        No Unverified Marketing Claims
                      </button>
                    </div>

                    {agentBuildError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{agentBuildError}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        AI converts your condition into an agent with rules, triggers, and rewrites.
                      </span>
                      <button
                        type="button"
                        disabled={isBuildingAgent}
                        onClick={handleBuildAgentFromCondition}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 transition"
                      >
                        {isBuildingAgent ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Creating Agent with AI...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4" />
                            Create AI Agent
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2 items-end">
                      <div>
                        <label
                          htmlFor="studio-agent-name-doc"
                          className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400"
                        >
                          1. Name Your Agent
                        </label>
                        <input
                          id="studio-agent-name-doc"
                          type="text"
                          value={agentNameInput}
                          onChange={(e) => setAgentNameInput(e.target.value)}
                          placeholder="e.g., Vendor Security Guard"
                          className="w-full rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] px-3.5 py-2.5 text-sm font-medium focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600/10 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 dark:text-indigo-200 ring-1 ring-indigo-500/35 hover:bg-indigo-600/20 transition">
                          <Upload className="h-3.5 w-3.5" />
                          <span>{isParsingPolicyFile ? 'Reading File...' : 'Upload Policy File'}</span>
                          <input
                            type="file"
                            disabled={isParsingPolicyFile}
                            onChange={handleUploadAgentPolicyFile}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={handleLoadSamplePolicyDoc}
                          className="cursor-pointer rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition"
                        >
                          Load Sample Policy
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label
                          htmlFor="studio-agent-policy-text"
                          className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400"
                        >
                          2. Policy Document Content (PDF, Word, Text, or Any Format)
                        </label>
                        {agentPolicyText.trim() && (
                          <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                            {agentPolicyDocName}
                          </span>
                        )}
                      </div>
                      <textarea
                        id="studio-agent-policy-text"
                        rows={5}
                        value={agentPolicyText}
                        onChange={(e) => setAgentPolicyText(e.target.value)}
                        placeholder="Upload a PDF, Word (.doc / .docx), RTF, ODT, TXT, or Markdown policy file above—or paste your policy rules here..."
                        className="w-full rounded-2xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] p-3.5 text-xs sm:text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Extracts rules from this policy so you can pick this agent in Step 2.
                      </span>
                      <button
                        type="button"
                        disabled={isBuildingAgent}
                        onClick={handleBuildAgentFromPolicy}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-60 transition"
                      >
                        <Bot className="h-4 w-4" />
                        {isBuildingAgent ? 'Building Agent...' : 'Create Policy Agent'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Saved Policy Agents */}
              <div className="xl:col-span-5 space-y-3 border-t xl:border-t-0 xl:border-l border-slate-200 dark:border-white/10 pt-5 xl:pt-0 xl:pl-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold">
                      Your Policy Agents ({agents.length})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Pick an agent now or choose one when adding your proposal in Step 2.
                    </p>
                  </div>
                </div>

                <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {agents.map((agent) => {
                    const agentRuleCount = rules.filter(
                      (r) => r.agentId === agent.id && r.enabled
                    ).length;
                    const isSelected = selectedAgentId === agent.id;
                    const isBuiltIn =
                      agent.id === 'agent-gdpr' || agent.id === 'agent-security';

                    return (
                      <div
                        key={agent.id}
                        className={`rounded-2xl border p-3.5 transition ${
                          isSelected
                            ? 'border-indigo-500/60 bg-indigo-500/10'
                            : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#080C14]/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {agent.sourceType === 'condition' ? (
                                <Sparkles className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                              ) : (
                                <Shield className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                              )}
                              <span className="truncate text-sm font-bold">
                                {agent.name}
                              </span>
                              <span className="font-mono text-[10px] text-indigo-600 dark:text-indigo-300 tabular-nums">
                                {agentRuleCount} rule{agentRuleCount === 1 ? '' : 's'}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                              {agent.description}
                            </p>
                            <div className="mt-1.5 font-mono text-[10px] text-slate-400">
                              Source: {agent.sourceDocName} · {agent.createdAt}
                            </div>
                          </div>

                          {!isBuiltIn && (
                            <button
                              type="button"
                              onClick={() => handleDeleteAgent(agent.id)}
                              className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/15 shrink-0"
                              aria-label={`Delete ${agent.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="mt-2.5 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectAgent(agent.id);
                              setActiveStep(2);
                            }}
                            className="cursor-pointer rounded-lg border border-indigo-500/35 bg-white dark:bg-[#0B0F19] px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition"
                          >
                            {isSelected ? 'Selected · Go to Step 2 →' : 'Use This Agent →'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-12 items-start">
            {/* LEFT: AI Rule Builder (Approval Required) */}
            <div className="xl:col-span-6 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/90 p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3.5">
                <div>
                  <h2 className="text-base font-extrabold">
                    Create a Rule with AI
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Builds a rule preview from your description—nothing turns on until you click Agree.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-semibold text-indigo-500 dark:text-indigo-300">
                  Your Approval Required
                </span>
              </div>

              <div>
                <label
                  htmlFor="studio-rule-prompt"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Describe Your Rule Requirement
                </label>
                <textarea
                  id="studio-rule-prompt"
                  rows={3}
                  value={rulePrompt}
                  onChange={(e) => setRulePrompt(e.target.value)}
                  placeholder="e.g., Flag any clause that allows sharing customer data without prior written notice..."
                  className="w-full rounded-2xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] p-3.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase text-slate-400 mr-1">
                  Sample Prompts:
                </span>
                <button
                  type="button"
                  onClick={() => handleSetSamplePrompt('breach')}
                  className="cursor-pointer rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-1 font-mono text-[11px] hover:border-indigo-500/40"
                >
                  72h Breach SLA
                </button>
                <button
                  type="button"
                  onClick={() => handleSetSamplePrompt('ai_training')}
                  className="cursor-pointer rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-1 font-mono text-[11px] hover:border-indigo-500/40"
                >
                  Block AI Model Training
                </button>
                <button
                  type="button"
                  onClick={() => handleSetSamplePrompt('encryption')}
                  className="cursor-pointer rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-1 font-mono text-[11px] hover:border-indigo-500/40"
                >
                  Require AES-256 / TLS 1.3
                </button>
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  disabled={isSynthesizing}
                  onClick={handleGenerateRuleProposal}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-60 transition"
                >
                  {isSynthesizing
                    ? 'Creating Rule...'
                    : 'Preview Rule'}
                </button>
              </div>

              {/* Pending Approval Card */}
              {pendingAiRule && (
                <div className="mt-4 rounded-2xl border border-indigo-500/45 bg-indigo-50/70 dark:bg-indigo-950/25 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
                      Pending Your Agreement · {pendingAiRule.engineLabel}
                    </span>
                    <span className="font-mono text-[11px] text-amber-600 dark:text-amber-300">
                      Not active until you click Agree
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                        Generated Rule Title
                      </label>
                      <input
                        type="text"
                        value={pendingAiRule.title}
                        onChange={(e) =>
                          setPendingAiRule({
                            ...pendingAiRule,
                            title: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#080C14] px-3 py-1.5 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                        Citation &amp; Severity
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={pendingAiRule.citation}
                          onChange={(e) =>
                            setPendingAiRule({
                              ...pendingAiRule,
                              citation: e.target.value,
                            })
                          }
                          className="w-1/2 rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#080C14] px-2.5 py-1.5 font-mono text-xs text-indigo-600 dark:text-indigo-300 focus:border-indigo-500 focus:outline-none"
                        />
                        <select
                          value={pendingAiRule.severity}
                          onChange={(e) =>
                            setPendingAiRule({
                              ...pendingAiRule,
                              severity:
                                e.target.value === 'warning'
                                  ? 'warning'
                                  : 'violation',
                            })
                          }
                          className="w-1/2 rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#080C14] px-2.5 py-1.5 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="violation">violation</option>
                          <option value="warning">warning</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                      Generated Rule Command / Policy Specification (Editable)
                    </label>
                    <textarea
                      rows={3}
                      value={pendingAiRule.command}
                      onChange={(e) =>
                        setPendingAiRule({
                          ...pendingAiRule,
                          command: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-indigo-500/30 bg-white dark:bg-[#060911] p-3 font-mono text-xs leading-relaxed text-indigo-700 dark:text-indigo-200 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                        Trigger Phrases (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={pendingAiRule.triggers.join(', ')}
                        onChange={(e) =>
                          setPendingAiRule({
                            ...pendingAiRule,
                            triggers: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#080C14] px-3 py-1.5 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                        Compliant Replacement Wording
                      </label>
                      <input
                        type="text"
                        value={pendingAiRule.suggestedFix}
                        onChange={(e) =>
                          setPendingAiRule({
                            ...pendingAiRule,
                            suggestedFix: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#080C14] px-3 py-1.5 text-xs text-emerald-700 dark:text-emerald-200 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-indigo-500/20 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingAiRule(null);
                        appendLog('User', 'Discarded unapproved AI rule proposal.');
                      }}
                      className="cursor-pointer rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10 transition"
                    >
                      Discard / Disagree
                    </button>
                    <button
                      type="button"
                      onClick={handleAgreePendingRule}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-500 transition"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Agree &amp; Add Command / Rule
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: Active Compliance Rules Manager */}
            <div className="xl:col-span-6 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/90 p-6 flex flex-col shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
                <div>
                  <h2 className="text-base font-extrabold">
                    Active Compliance Rules
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Toggle enforcement, edit triggers/fixes, add manually, or load starter rule bundles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openManualAdd}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-100 dark:bg-white/10 px-3.5 py-2 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-white/15 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Manual Rule
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080C14]/80 p-3">
                <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Presets:
                </span>
                <button
                  type="button"
                  onClick={() => handleLoadStarterPack('gdpr')}
                  className="cursor-pointer rounded-lg border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-200 hover:bg-indigo-500/20"
                >
                  GDPR Core (2)
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadStarterPack('ai_data')}
                  className="cursor-pointer rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-200 hover:bg-emerald-500/20"
                >
                  Zero AI Training &amp; Erasure (2)
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadStarterPack('full')}
                  className="cursor-pointer rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 px-2.5 py-1 font-mono text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  All 4 Starter Rules
                </button>
              </div>

              {showManualForm && (
                <div className="mt-4 rounded-2xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080C14] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase text-indigo-600 dark:text-indigo-300">
                      {manualEditId ? 'Edit Compliance Rule' : 'Add Manual Rule'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowManualForm(false)}
                      className="cursor-pointer text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={manualTitle}
                      onChange={(e) => setManualTitle(e.target.value)}
                      placeholder="Rule name"
                      className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                    <select
                      value={manualSeverity}
                      onChange={(e) =>
                        setManualSeverity(
                          e.target.value === 'warning' ? 'warning' : 'violation'
                        )
                      }
                      className="rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="violation">violation</option>
                      <option value="warning">warning</option>
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={manualCitation}
                      onChange={(e) => setManualCitation(e.target.value)}
                      placeholder="Citation (e.g., SOC 2 CC6.1)"
                      className="rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={manualTriggers}
                      onChange={(e) => setManualTriggers(e.target.value)}
                      placeholder="Triggers (comma-separated)"
                      className="rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={manualFix}
                    onChange={(e) => setManualFix(e.target.value)}
                    placeholder="Compliant replacement text..."
                    className="w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveManualRule}
                      className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      Save Rule
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-4 max-h-[600px] space-y-3 overflow-y-auto pr-1">
                {rules.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/15 p-6 text-center text-xs text-slate-400">
                    No rules active. Generate one on the left or load a starter preset above.
                  </div>
                ) : (
                  rules.map((rule) => (
                    <div
                      key={rule.id}
                      className={`rounded-2xl border p-4 transition ${
                        rule.enabled
                          ? 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0B0F19]/85'
                          : 'border-slate-200/50 dark:border-white/5 bg-slate-100/50 dark:bg-black/30 opacity-55'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={() => handleToggleRule(rule.id)}
                            className="mt-1 h-4 w-4 cursor-pointer rounded accent-indigo-500"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold">
                                {rule.title}
                              </span>
                              <span
                                className={`font-mono text-[10px] font-bold uppercase ${
                                  rule.severity === 'violation'
                                    ? 'text-rose-500'
                                    : 'text-amber-500'
                                }`}
                              >
                                {rule.severity}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                              <span>{rule.citation}</span>
                              {rule.agentName && (
                                <span className="text-slate-500 dark:text-slate-400">
                                  · {rule.agentName}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openManualEdit(rule)}
                            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white"
                            aria-label={`Edit ${rule.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRule(rule.id)}
                            className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/15"
                            aria-label={`Delete ${rule.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-x-2 gap-y-1 pl-7 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {rule.triggers.map((t) => `"${t}"`).join(' · ')}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==================== STEP 2: ADD DOCUMENTS ==================== */}
      {activeStep === 2 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/85 p-5">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-500">
                Step 2 of 3 · Add Your Proposal
              </span>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
                Add or Edit Proposal to Check
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Pick a proposal, upload a PDF, Word (.doc/.docx), RTF, ODT, TXT, or any document file, or paste your text directly.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRunAuditAndOpenStep3}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 transition whitespace-nowrap"
            >
              Check with {selectedAgent ? selectedAgent.name : 'All Agents'} →
            </button>
          </div>

          {/* Agent Selector Card */}
          <div className="rounded-3xl border border-indigo-500/30 dark:border-indigo-400/25 bg-white dark:bg-[#111827]/90 p-5 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-indigo-500" />
                <h2 className="text-sm font-extrabold">
                  Choose Which Policy Agent Will Check Your Proposal
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Active check: {evalActiveRulesCount} rule{evalActiveRulesCount === 1 ? '' : 's'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectAgent('all')}
                className={`cursor-pointer rounded-xl border px-4 py-2.5 text-left transition ${
                  selectedAgentId === 'all'
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] text-slate-700 dark:text-slate-200 hover:border-indigo-500/40'
                }`}
              >
                <div className="text-xs font-bold">All Active Agents</div>
                <div
                  className={`font-mono text-[10px] tabular-nums ${
                    selectedAgentId === 'all'
                      ? 'text-indigo-100'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {activeRulesCount} total rules
                </div>
              </button>

              {agents.map((agent) => {
                const count = rules.filter(
                  (r) => r.agentId === agent.id && r.enabled
                ).length;
                const isSelected = selectedAgentId === agent.id;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => handleSelectAgent(agent.id)}
                    className={`cursor-pointer rounded-xl border px-4 py-2.5 text-left transition ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] text-slate-700 dark:text-slate-200 hover:border-indigo-500/40'
                    }`}
                  >
                    <div className="text-xs font-bold">{agent.name}</div>
                    <div
                      className={`font-mono text-[10px] tabular-nums ${
                        isSelected
                          ? 'text-indigo-100'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {count} rule{count === 1 ? '' : 's'} · {agent.sourceDocName}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/90 p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                <h2 className="text-base font-extrabold">Proposal Library</h2>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600/15 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-200 ring-1 ring-emerald-500/40 hover:bg-emerald-600/25">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isParsingDocFile ? 'Reading...' : 'Upload File'}</span>
                  <input
                    type="file"
                    disabled={isParsingDocFile}
                    onChange={handleUploadDocFile}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="space-y-2.5">
                {documents.map((d) => {
                  const selected = d.id === activeDoc.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleSelectDoc(d.id)}
                      className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-indigo-500/60 bg-indigo-500/10'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080C14]/70 hover:border-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-xs font-bold">
                          {d.name}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-indigo-600 dark:text-indigo-300">
                          {d.tag}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                        {d.content}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080C14]/80 p-3.5 text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  Formatting Tip
                </div>
                <p>
                  Separate clauses with a blank line so PolicyPilot can inspect and rewrite individual clauses cleanly.
                </p>
              </div>
            </div>

            <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/90 p-6 flex flex-col shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-3.5">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <FileText className="h-4 w-4 text-indigo-500 shrink-0" />
                  <span className="font-mono text-xs text-slate-400">Title:</span>
                  <input
                    type="text"
                    value={activeDoc.name}
                    onChange={(e) => handleUpdateDocTitle(e.target.value)}
                    className="flex-1 max-w-sm rounded-lg border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] px-3 py-1.5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-300 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <div
                    role="tablist"
                    aria-label="Document view mode"
                    className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#080C14] p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={docViewMode === 'original'}
                      onClick={() => setDocViewMode('original')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        docViewMode === 'original'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Original File
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={docViewMode === 'edit'}
                      onClick={() => setDocViewMode('edit')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        docViewMode === 'edit'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      <Pencil className="h-3 w-3" />
                      Edit Clauses
                    </button>
                  </div>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {evaluations.length} clause{evaluations.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              {docViewMode === 'original' ? (
                <OriginalFileViewer
                  file={activeDoc.originalFile}
                  fileName={activeDoc.name}
                  formatLabel={activeDoc.formatLabel}
                  content={activeDoc.content}
                  hasEdits={activeDocHasChanges}
                  isExporting={isExportingDoc}
                  onDownloadEdited={() => void handleDownloadFinal()}
                />
              ) : (
                <textarea
                  rows={16}
                  value={activeDoc.content}
                  onChange={(e) => handleUpdateDocContent(e.target.value)}
                  className="mt-4 w-full rounded-2xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] p-4 font-mono text-xs sm:text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
                />
              )}
            </div>
          </div>
        </section>
      )}

      {/* ==================== STEP 3: VIOLATIONS & AI REWRITES ==================== */}
      {activeStep === 3 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/85 p-5">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-rose-500">
                Step 3 of 3 · Review Issues &amp; Suggested Fixes
              </span>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
                Issues Found — Review &amp; Approve Changes
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                See why each flagged line breaks a rule and edit the suggested fix. Nothing changes unless you click{' '}
                <strong className="text-emerald-600 dark:text-emerald-300">
                  Agree &amp; Rewrite Line
                </strong>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Select checking agent"
                value={selectedAgentId}
                onChange={(e) => handleSelectAgent(e.target.value)}
                className="cursor-pointer rounded-xl border border-indigo-500/35 bg-white dark:bg-[#0B0F19] px-3 py-2.5 text-xs font-semibold text-indigo-700 dark:text-indigo-200 focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Active Agents ({activeRulesCount} rules)</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({rules.filter((r) => r.agentId === a.id && r.enabled).length} rules)
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={isRunningAiEval}
                onClick={handleRunLiveAiCheck}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 transition"
              >
                {isRunningAiEval ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Checking with AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Run Live AI Check
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveStep(1)}
                className="cursor-pointer rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 px-4 py-2.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10 transition"
              >
                ← Step 1: Rules
              </button>
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className="cursor-pointer rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 px-4 py-2.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10 transition"
              >
                ← Step 2: Proposals
              </button>
              <button
                type="button"
                onClick={() =>
                  onSendToWorkspace({
                    title: activeDoc.name,
                    content: activeDoc.content,
                    rules: rulesForEvaluation,
                  })
                }
                className="cursor-pointer rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 transition"
              >
                Open in Agent Workspace →
              </button>
              {flaggedEvaluations.length > 0 && (
                <button
                  type="button"
                  onClick={handleAgreeAllRewrites}
                  className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500 transition"
                >
                  ✓ Agree &amp; Fix All
                </button>
              )}
            </div>
          </div>

          {aiEvalError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{aiEvalError}</span>
            </div>
          )}

          {aiEvalResult && (
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] px-4 py-3 text-xs text-indigo-900 dark:text-indigo-200 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-500 shrink-0" />
                <span>
                  <strong>Live AI Check ({aiEvalResult.engine ?? 'Gemini'}):</strong>{' '}
                  {aiEvalResult.summary}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setAiEvalResult(null)}
                className="font-semibold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
              >
                Reset to rule scan
              </button>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12 items-start">
            {/* Marked Clauses & AI Rewrite Cards */}
            <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/90 p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3.5">
                <div>
                  <h2 className="text-base font-extrabold">
                    Clause Audit — {activeDoc.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Checked by <strong className="text-indigo-600 dark:text-indigo-300">{selectedAgent ? selectedAgent.name : 'All Active Agents'}</strong> ({evalActiveRulesCount} rule{evalActiveRulesCount === 1 ? '' : 's'}) · Edit any proposed rewrite before clicking “Agree &amp; Rewrite Line”
                  </p>
                </div>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    flaggedEvaluations.length === 0
                      ? 'text-emerald-500'
                      : 'text-rose-500'
                  }`}
                >
                  {flaggedEvaluations.length === 0
                    ? '0 violations · compliant'
                    : `${flaggedEvaluations.length} flagged clause${
                        flaggedEvaluations.length === 1 ? '' : 's'
                      }`}
                </span>
              </div>

              {evaluations.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-white/10 p-5 text-xs text-slate-400">
                  No clauses in proposal. Add text in Step 2.
                </div>
              ) : (
                <div className="space-y-4">
                  {evaluations.map((ev) => {
                    const isViol = ev.status === 'violation';
                    const isWarn = ev.status === 'warning';
                    const currentDraft =
                      draftRewrites[ev.index] ?? ev.suggestedRewrite;
                    const keptOriginal = Boolean(keptOriginals[ev.index]);

                    return (
                      <div
                        key={ev.index}
                        className={`rounded-2xl border p-4 ${
                          isViol
                            ? 'border-rose-500/45 bg-rose-500/[0.05]'
                            : isWarn
                            ? 'border-amber-500/45 bg-amber-500/[0.05]'
                            : 'border-emerald-500/25 bg-emerald-500/[0.03]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
                            {ev.label}
                          </span>
                          <span
                            className={`font-mono text-[11px] font-bold uppercase ${
                              isViol
                                ? 'text-rose-500'
                                : isWarn
                                ? 'text-amber-500'
                                : 'text-emerald-500'
                            }`}
                          >
                            {isViol
                              ? 'Violation Marked'
                              : isWarn
                              ? 'Warning Marked'
                              : 'Compliant'}
                          </span>
                        </div>

                        <p
                          className={`mt-2 text-xs sm:text-sm leading-relaxed ${
                            isViol
                              ? 'underline decoration-rose-500 decoration-wavy decoration-2 underline-offset-4'
                              : ''
                          }`}
                        >
                          {ev.text}
                        </p>

                        {ev.status !== 'compliant' && ev.primaryRule && (
                          <div className="mt-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080C14]/95 p-3.5 space-y-2.5">
                            <div className="text-xs text-slate-700 dark:text-slate-300">
                              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-300">
                                [{ev.primaryRule.citation}]{' '}
                              </span>
                              {ev.primaryRule.rationale}
                            </div>

                            <div>
                              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                                Suggested Rewrite (You Can Edit This)
                              </label>
                              <textarea
                                rows={2}
                                value={currentDraft}
                                onChange={(e) =>
                                  setDraftRewrites((prev) => ({
                                    ...prev,
                                    [ev.index]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-lg border border-emerald-500/30 bg-white dark:bg-[#0D1322] p-2.5 text-xs text-slate-900 dark:text-emerald-100 focus:border-emerald-400 focus:outline-none"
                              />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[11px] text-slate-400">
                                {keptOriginal
                                  ? 'Original kept by reviewer'
                                  : 'Awaiting your decision'}
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleKeepOriginalLine(ev.index)}
                                  className="cursor-pointer rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
                                >
                                  Keep Original
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAgreeRewriteLine(ev.index)}
                                  className="cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-500"
                                >
                                  ✓ Agree &amp; Rewrite Line
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live Updated Document Preview + Audit Trail */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/90 p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold">
                      Updated Proposal Preview
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Only includes changes you approved
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyFinal}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 dark:border-white/15 px-2.5 py-1 text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedFinal ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      disabled={isExportingDoc}
                      onClick={() => void handleDownloadFinal()}
                      title={`Download ${activeDocHasChanges ? 'edited' : 'original'} document in ${activeExportFormat} format`}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-60 ${
                        activeDocHasChanges
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-sm'
                          : 'border border-slate-300 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10'
                      }`}
                    >
                      {isExportingDoc ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Download className="h-3 w-3" />
                      )}
                      {isExportingDoc
                        ? 'Exporting...'
                        : activeDocHasChanges
                        ? `Download .${activeExportFormat === 'DOC' ? 'DOCX' : activeExportFormat}`
                        : `Export .${activeExportFormat === 'DOC' ? 'DOCX' : activeExportFormat}`}
                    </button>
                  </div>
                </div>
                <pre className="mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080C14] p-4 font-mono text-xs leading-relaxed">
                  {activeDoc.content}
                </pre>
              </div>

              <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]/90 p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                  <h3 className="text-sm font-extrabold">
                    PolicyPilot Audit Trail
                  </h3>
                  <span className="font-mono text-[11px] text-indigo-500 dark:text-indigo-300">
                    Live Events
                  </span>
                </div>
                <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {logs.map((l, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-200/70 dark:border-white/5 bg-slate-50 dark:bg-white/[0.02] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-300">
                          {l.actor}:
                        </span>{' '}
                        <span className="text-slate-700 dark:text-slate-200">
                          {l.text}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                        {l.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
