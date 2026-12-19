import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  Download,
  ExternalLink,
  History,
  Loader2,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { CONTROL_BY_ID, CONTROL_CATEGORIES, CONTROLS, GUIDE_PROMPTS } from '../lib/catalog';
import {
  buildReportExportPayload,
  calculateReviewSummary,
  formatUtcDate,
  getShortSha,
  redactSecrets,
  safeExternalUrl,
  validateDecisionUpdate,
} from '../lib/decision';
import type {
  AiExplanationResult,
  CheckDecision,
  CheckStatus,
  ReviewSnapshot,
  WorkflowRunEvidence,
} from '../lib/types';
import { AppLink, Breadcrumbs, OutcomeLabel, StatusLabel } from './Layout';
import { useApp } from './AppContext';

type WorkspaceTab = 'overview' | 'checks' | 'guide' | 'runs' | 'ai' | 'history' | 'report';

export function ReviewWorkspace({
  review,
  initialTab = 'overview',
  initialCheckKey,
  onSaveDecision,
  onRefreshRuns,
  onResetSample,
  onExportDownloaded,
  breadcrumbs,
  otherReviews = [],
}: {
  review: ReviewSnapshot;
  initialTab?: WorkspaceTab;
  initialCheckKey?: string;
  onSaveDecision: (controlId: string, updated: CheckDecision, summary: string) => Promise<void> | void;
  onRefreshRuns?: (runs: WorkflowRunEvidence[]) => Promise<void> | void;
  onResetSample?: () => void;
  onExportDownloaded?: () => void;
  breadcrumbs: Array<{ label: string; href?: string }>;
  otherReviews?: ReviewSnapshot[];
}) {
  const { user, capabilities, theme } = useApp();
  const [tab, setTab] = useState<WorkspaceTab>(initialTab);
  const [selectedControlId, setSelectedControlId] = useState<string>(
    initialCheckKey && CONTROL_BY_ID[initialCheckKey]
      ? initialCheckKey
      : review.checks.P04?.status === 'failed'
        ? 'P04'
        : 'P01'
  );

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CheckStatus | 'stale'>('all');
  const [domainFilter, setDomainFilter] = useState<'all' | 'production' | 'backend'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [guideSearch, setGuideSearch] = useState('');

  // Evidence editor state
  const currentDecision = review.checks[selectedControlId];
  const [draftStatus, setDraftStatus] = useState<CheckStatus>(currentDecision?.status ?? 'pending');
  const [draftNote, setDraftNote] = useState<string>(currentDecision?.note ?? '');
  const [draftNaReason, setDraftNaReason] = useState<string>(currentDecision?.naReason ?? '');
  const [draftNaApproved, setDraftNaApproved] = useState<boolean>(Boolean(currentDecision?.naApprovedByOwner));
  const [draftEvTitle, setDraftEvTitle] = useState('');
  const [draftEvUrl, setDraftEvUrl] = useState('');
  const [editorError, setEditorError] = useState('');
  const [editorSavedMsg, setEditorSavedMsg] = useState('');
  const [savingDecision, setSavingDecision] = useState(false);

  // Runs refresh
  const [refreshingRuns, setRefreshingRuns] = useState(false);
  const [runsError, setRunsError] = useState('');

  // AI Explanation state
  const [aiConsent, setAiConsent] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState<AiExplanationResult | null>(review.lastAiExplanation ?? null);

  // AI Consistency check state
  const [ruleInput, setRuleInput] = useState('All database writes affecting orders and payments must execute inside one atomic transaction.');
  const [snippetInput, setSnippetInput] = useState('await db.orders.insert(order);\nawait db.payments.insert(payment);');
  const [consistencyConsent, setConsistencyConsent] = useState(false);
  const [consistencyLoading, setConsistencyLoading] = useState(false);
  const [consistencyError, setConsistencyError] = useState('');
  const [consistencyResult, setConsistencyResult] = useState<{
    observation: string;
    suggestedChange: string;
    conflictWarning: string;
    redactionCount: number;
    model: string;
  } | null>(null);

  const summary = useMemo(() => calculateReviewSummary(review.checks), [review.checks]);

  const selectControl = (id: string) => {
    const d = review.checks[id];
    setSelectedControlId(id);
    setDraftStatus(d?.status ?? 'pending');
    setDraftNote(d?.note ?? '');
    setDraftNaReason(d?.naReason ?? '');
    setDraftNaApproved(Boolean(d?.naApprovedByOwner));
    setDraftEvTitle('');
    setDraftEvUrl('');
    setEditorError('');
    setEditorSavedMsg('');
  };

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialCheckKey && CONTROL_BY_ID[initialCheckKey]) {
      setSelectedControlId(initialCheckKey);
    }
  }, [initialCheckKey]);

  useEffect(() => {
    const d = review.checks[selectedControlId];
    setDraftStatus(d?.status ?? 'pending');
    setDraftNote(d?.note ?? '');
    setDraftNaReason(d?.naReason ?? '');
    setDraftNaApproved(Boolean(d?.naApprovedByOwner));
  }, [selectedControlId, review.id, currentDecision?.version, currentDecision?.updatedAt]);

  const filteredControls = useMemo(() => {
    return CONTROLS.filter((c) => {
      const d = review.checks[c.id];
      const status = d?.status ?? 'pending';
      if (domainFilter !== 'all' && c.domain !== domainFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (statusFilter === 'stale' && !d?.stale) return false;
      if (statusFilter !== 'all' && statusFilter !== 'stale' && status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${c.id} ${c.title} ${c.criterion} ${c.category} ${d?.note ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [review.checks, domainFilter, categoryFilter, statusFilter, search]);

  const launchPrompts = useMemo(
    () =>
      GUIDE_PROMPTS.filter((p) => p.group === 'launch').filter((p) =>
        !guideSearch.trim()
          ? true
          : `${p.id} ${p.title} ${p.parentControlId} ${p.criterion}`.toLowerCase().includes(guideSearch.toLowerCase())
      ),
    [guideSearch]
  );

  const engPrompts = useMemo(
    () =>
      GUIDE_PROMPTS.filter((p) => p.group === 'engineering').filter((p) =>
        !guideSearch.trim()
          ? true
          : `${p.id} ${p.title} ${p.parentControlId} ${p.criterion}`.toLowerCase().includes(guideSearch.toLowerCase())
      ),
    [guideSearch]
  );

  const selectedControl = CONTROL_BY_ID[selectedControlId];
  const activeEvidence = currentDecision?.evidence ?? [];

  const handleSaveDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditorError('');
    setEditorSavedMsg('');

    const hasNewEv = draftEvTitle.trim().length >= 3;
    const valid = validateDecisionUpdate({
      status: draftStatus,
      note: draftNote,
      evidenceCount: activeEvidence.length + (hasNewEv ? 1 : 0),
      naReason: draftNaReason,
      naApprovedByOwner: draftNaApproved,
    });
    if (!valid.valid) {
      setEditorError(valid.error || 'Please provide required evidence before saving.');
      return;
    }

    const nextEvidence = [...activeEvidence];
    if (hasNewEv) {
      const safeUrl = draftEvUrl.trim() ? safeExternalUrl(draftEvUrl.trim()) : null;
      if (draftEvUrl.trim() && !safeUrl) {
        setEditorError('Evidence URL must start with https:// or http://.');
        return;
      }
      nextEvidence.push({
        id: `ev-manual-${selectedControlId.toLowerCase()}-${Date.now()}`,
        source: review.isSample ? 'sample' : 'manual',
        title: draftEvTitle.trim().slice(0, 120),
        detail: draftNote.trim().slice(0, 400) || 'Manual evidence attached.',
        ...(safeUrl ? { url: safeUrl } : {}),
        retrievedAt: new Date().toISOString(),
      });
    }

    const updated: CheckDecision = {
      controlId: selectedControlId,
      status: draftStatus,
      stale: false,
      note: draftNote.trim(),
      naReason: draftStatus === 'not_applicable' ? draftNaReason.trim() : undefined,
      naApprovedByOwner: draftStatus === 'not_applicable' ? draftNaApproved : undefined,
      reviewerName: review.isSample ? 'Sample Reviewer (local)' : user?.displayName || user?.email || 'Reviewer',
      reviewerId: review.isSample ? 'sample-local' : user?.uid || 'local',
      updatedAt: new Date().toISOString(),
      version: (currentDecision?.version ?? 0) + 1,
      evidence: nextEvidence,
      assessment:
        draftStatus === 'verified'
          ? 'Verified'
          : draftStatus === 'failed'
            ? 'Critical issue'
            : 'Not assessed',
    };

    setSavingDecision(true);
    try {
      await onSaveDecision(
        selectedControlId,
        updated,
        `Updated ${selectedControlId} to ${draftStatus}${hasNewEv ? ' with new evidence' : ''}.`
      );
      setDraftEvTitle('');
      setDraftEvUrl('');
      setEditorSavedMsg(`Saved ${selectedControlId} as ${draftStatus}.`);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Failed to save decision. Your draft is preserved.');
    } finally {
      setSavingDecision(false);
    }
  };

  const handleDownloadJson = () => {
    const payload = buildReportExportPayload(review);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const prefix = review.isSample ? 'sample-shipcheck' : 'shipcheck-report';
    a.download = `${prefix}-${getShortSha(review.revision)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onExportDownloaded?.();
  };

  const handlePrint = () => {
    onExportDownloaded?.();
    window.print();
  };

  const handleRefreshGitHubRuns = async () => {
    if (!review.repositoryFullName || review.isSample || !onRefreshRuns) return;
    setRefreshingRuns(true);
    setRunsError('');
    try {
      const res = await fetch('/api/github/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: review.repositoryFullName, sha: review.revision }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRunsError(data.error || 'Could not refresh workflow runs.');
        return;
      }
      await onRefreshRuns(data.runs as WorkflowRunEvidence[]);
    } catch {
      setRunsError('Network error refreshing workflow runs.');
    } finally {
      setRefreshingRuns(false);
    }
  };

  // Prepare redacted preview for selected control AI explanation
  const rawExcerpts = useMemo(() => {
    const list: Array<{ id: string; label: string; text: string }> = [];
    if (currentDecision?.evidence) {
      for (const ev of currentDecision.evidence.slice(0, 6)) {
        list.push({
          id: ev.id,
          label: ev.title,
          text: `${ev.detail}${ev.filePath ? ` (${ev.filePath})` : ''}`,
        });
      }
    }
    if (currentDecision?.note && list.length < 8) {
      list.push({
        id: `note-${selectedControlId}`,
        label: `${selectedControlId} Reviewer note`,
        text: currentDecision.note,
      });
    }
    return list;
  }, [currentDecision, selectedControlId]);

  const redactedPreview = useMemo(() => {
    let totalRedactions = 0;
    const items = rawExcerpts.map((e) => {
      const r = redactSecrets(e.text);
      totalRedactions += r.redactionCount;
      return { ...e, redactedText: r.redacted };
    });
    return { items, totalRedactions };
  }, [rawExcerpts]);

  const handleRunAiExplain = async () => {
    setAiError('');
    if (!aiConsent) {
      setAiError('Confirm consent to send redacted excerpts before running AI explanation.');
      return;
    }
    if (rawExcerpts.length === 0) {
      setAiError('Add a note or evidence record to this control before requesting an explanation.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          controlId: selectedControlId,
          controlTitle: selectedControl.title,
          criterion: selectedControl.criterion,
          revision: review.revision,
          excerpts: rawExcerpts,
          consentConfirmed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'AI explanation failed.');
        return;
      }
      setAiResult(data as AiExplanationResult);
    } catch {
      setAiError('Network error calling AI explanation endpoint.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleRunConsistency = async () => {
    setConsistencyError('');
    if (!consistencyConsent) {
      setConsistencyError('Confirm consent before submitting redacted snippet.');
      return;
    }
    setConsistencyLoading(true);
    try {
      const res = await fetch('/api/ai/consistency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ruleSummary: ruleInput,
          snippetLabel: 'Opted-in snippet',
          snippetText: snippetInput,
          consentConfirmed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setConsistencyError(data.error || 'Consistency review failed.');
        return;
      }
      setConsistencyResult(data);
    } catch {
      setConsistencyError('Network error running consistency check.');
    } finally {
      setConsistencyLoading(false);
    }
  };

  // Real chart data derived strictly from review summary
  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#262947' : '#E0DFD8';
  const axisFill = isDark ? '#B6B9D1' : '#46485E';
  const tooltipStyle = {
    backgroundColor: isDark ? '#12142B' : '#FFFFFF',
    borderColor: isDark ? '#262947' : '#DCDAD0',
    color: isDark ? '#FAF9F5' : '#101128',
    borderRadius: '8px',
    fontSize: '12px',
  };
  const statusChartData = [
    { name: 'Verified', count: summary.verifiedCount, fill: isDark ? '#FAF9F5' : '#101128' },
    { name: 'Failed', count: summary.failedCount, fill: '#3545E8' },
    { name: 'Pending', count: summary.pendingCount, fill: isDark ? '#64688A' : '#9C9EAE' },
    { name: 'N/A', count: summary.naCount, fill: isDark ? '#323659' : '#D1D0C8' },
  ];

  const categoryChartData = summary.categoryScores.map((c) => ({
    name: c.category,
    verified: c.verified,
    failed: c.failed,
    pending: c.pending,
    score: c.score ?? 0,
  }));

  const blockers = CONTROLS.filter((c) => review.checks[c.id]?.status === 'failed');
  const pendingItems = CONTROLS.filter((c) => {
    const d = review.checks[c.id];
    return !d || d.status === 'pending' || d.stale;
  });

  const tabs: Array<{ id: WorkspaceTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'checks', label: `Checks (${summary.totalChecks})` },
    { id: 'guide', label: 'Launch guide (39)' },
    { id: 'runs', label: `Workflow runs (${review.workflowRuns.length})` },
    { id: 'ai', label: 'AI assistant' },
    { id: 'history', label: `History (${review.history.length})` },
    { id: 'report', label: 'Report & export' },
  ];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <Breadcrumbs items={breadcrumbs} />

      {/* Sample Banner */}
      {review.isSample && (
        <div className="mb-6 p-4 rounded-lg border border-[#3545E8]/40 bg-[#F2F1EB] dark:bg-[#181B36] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#101128] dark:text-[#FAF9F5]">
            <strong>Sample review:</strong> Isolated fixture data for <strong>Orbit checkout</strong>. Edits and resets here affect only this local sample and never touch real projects.
          </p>
          {onResetSample && (
            <button
              type="button"
              onClick={() => {
                onResetSample();
                setEditorSavedMsg('Sample reset to default 39 verified / 1 failed state.');
              }}
              className="h-9 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-[#3545E8]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset sample</span>
            </button>
          )}
        </div>
      )}

      {/* Top Review Header */}
      <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8 print-break-avoid">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#46485E] dark:text-[#B6B9D1]">
              <span className="font-mono font-medium">
                {review.branch ? `${review.branch} / ` : ''}
                {getShortSha(review.revision)}
              </span>
              {review.repositoryFullName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{review.repositoryFullName}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Catalog {review.catalogVersion}</span>
              {review.isSample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#3545E8] dark:text-[#8B96FF]">Sample</span>
                </>
              )}
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
              {review.projectName}
            </h1>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1] max-w-2xl">
              {review.scopeNotes}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print shrink-0">
            {otherReviews.length > 0 && (
              <AppLink
                href={`/reviews/${review.id}/compare`}
                className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold inline-flex items-center hover:border-[#3545E8]"
              >
                Compare revisions
              </AppLink>
            )}
            <button
              type="button"
              onClick={handleDownloadJson}
              className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold inline-flex items-center gap-1.5 hover:border-[#3545E8]"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="h-10 px-4 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        {/* Core Outcome Strip — Mobile puts Outcome first (S02 / S14) */}
        <div className="mt-8 pt-6 border-t border-[#DCDAD0] dark:border-[#262947] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="order-1 sm:order-2 lg:order-2">
            <div className="text-xs font-medium text-[#46485E] dark:text-[#B6B9D1] mb-1">Outcome</div>
            <OutcomeLabel outcome={summary.outcome} large />
            {blockers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  selectControl(blockers[0].id);
                  setTab('checks');
                }}
                className="mt-1.5 text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline no-print"
              >
                Inspect failed {blockers[0].id} ({blockers[0].title}) →
              </button>
            )}
          </div>

          <div className="order-2 sm:order-1 lg:order-1">
            <div className="text-xs font-medium text-[#46485E] dark:text-[#B6B9D1] mb-1">Checks reviewed</div>
            <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-[#3545E8] dark:text-[#8B96FF]">
              {summary.reviewedChecks}/{summary.totalChecks}
            </div>
            <p className="mt-1 text-xs tabular-nums text-[#46485E] dark:text-[#B6B9D1]">
              {summary.verifiedCount} verified · {summary.failedCount} failed · {summary.pendingCount} pending
              {summary.naCount > 0 ? ` · ${summary.naCount} N/A` : ''}
            </p>
          </div>

          <div className="order-3">
            <div className="text-xs font-medium text-[#46485E] dark:text-[#B6B9D1] mb-1">Evidence coverage</div>
            <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-[#101128] dark:text-[#FAF9F5]">
              {summary.evidenceCoveragePct}%
            </div>
            <p className="mt-1 text-xs tabular-nums text-[#46485E] dark:text-[#B6B9D1]">
              {summary.assessedWithEvidenceCount} of {summary.applicableChecks} applicable controls
            </p>
          </div>

          <div className="order-4">
            <div className="text-xs font-medium text-[#46485E] dark:text-[#B6B9D1] mb-1">
              Assessed score (weighted)
            </div>
            <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-[#101128] dark:text-[#FAF9F5]">
              {summary.readinessScore !== null ? `${summary.readinessScore}/100` : 'Incomplete'}
            </div>
            <p className="mt-1 text-xs text-[#46485E] dark:text-[#B6B9D1]">
              Calculated over assessed checks only
            </p>
          </div>
        </div>
      </div>

      {/* Sticky Section Tabs */}
      <div
        role="tablist"
        aria-label="Review workspace sections"
        className="mt-6 flex items-center gap-1 overflow-x-auto border-b border-[#DCDAD0] dark:border-[#262947] no-print"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`px-4 h-12 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                active
                  ? 'border-[#3545E8] text-[#3545E8] dark:text-[#8B96FF]'
                  : 'border-transparent text-[#46485E] dark:text-[#B6B9D1] hover:text-[#101128] dark:hover:text-[#FAF9F5]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW & CHARTS */}
      {tab === 'overview' && (
        <div className="mt-8 space-y-8">
          {/* Actionable Blockers First */}
          {blockers.length > 0 && (
            <section className="rounded-xl border border-[#3545E8] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
              <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
                Critical launch blockers ({blockers.length})
              </h2>
              <div className="mt-4 divide-y divide-[#DCDAD0] dark:divide-[#262947]">
                {blockers.map((c) => {
                  const d = review.checks[c.id];
                  return (
                    <div key={c.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF]">{c.id}</span>
                          <span className="font-semibold text-[#101128] dark:text-[#FAF9F5]">{c.title}</span>
                          <StatusLabel status="failed" />
                        </div>
                        <p className="mt-1.5 text-sm text-[#46485E] dark:text-[#B6B9D1]">{d?.note || c.criterion}</p>
                        {d?.evidence[0] && (
                          <p className="mt-1 font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
                            Evidence: {d.evidence[0].title}{d.evidence[0].filePath ? ` · ${d.evidence[0].filePath}` : ''}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          selectControl(c.id);
                          setTab('checks');
                        }}
                        className="h-9 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        Review evidence
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Genuine Recharts Visualizations */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
              <h2 className="font-display text-lg font-bold text-[#101128] dark:text-[#FAF9F5] mb-4">
                Decision distribution
              </h2>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: axisFill }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: axisFill }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {statusChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
              <h2 className="font-display text-lg font-bold text-[#101128] dark:text-[#FAF9F5] mb-4">
                Category breakdown
              </h2>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: axisFill }} />
                    <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: axisFill }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="verified" stackId="a" fill={isDark ? '#FAF9F5' : '#101128'} name="Verified" />
                    <Bar dataKey="failed" stackId="a" fill="#3545E8" name="Failed" />
                    <Bar dataKey="pending" stackId="a" fill={isDark ? '#64688A' : '#C9C8C0'} name="Pending" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Pending & Limitations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
              <h2 className="font-display text-lg font-bold text-[#101128] dark:text-[#FAF9F5]">
                Unassessed / pending controls ({pendingItems.length})
              </h2>
              {pendingItems.length === 0 ? (
                <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
                  All applicable controls have a recorded decision.
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
                  {pendingItems.slice(0, 6).map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2">
                      <span>
                        <strong className="font-mono text-xs text-[#3545E8] dark:text-[#8B96FF] mr-2">{c.id}</strong>
                        {c.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          selectControl(c.id);
                          setTab('checks');
                        }}
                        className="text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline"
                      >
                        Assess
                      </button>
                    </li>
                  ))}
                  {pendingItems.length > 6 && (
                    <li className="text-xs">+ {pendingItems.length - 6} more in Checks tab</li>
                  )}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
              <h2 className="font-display text-lg font-bold text-[#101128] dark:text-[#FAF9F5]">
                Methodology &amp; limitations
              </h2>
              <p className="mt-2 text-xs font-mono text-[#46485E] dark:text-[#B6B9D1]">
                Methodology v{review.methodologyVersion} · Report {review.id}
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
                {review.limitations.map((lim, i) => (
                  <li key={i}>• {lim}</li>
                ))}
                <li>• Readiness score does not represent a statistical probability of commercial success.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB: CHECKS (8/4 Split Workspace per Blueprint p.10) */}
      {tab === 'checks' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 cols: Filters + 40 Controls List */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="relative sm:col-span-2 xl:col-span-1">
                <Search className="w-4 h-4 text-[#46485E] absolute left-3 top-3" aria-hidden="true" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID or text…"
                  aria-label="Search controls"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm"
                />
              </div>
              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value as typeof domainFilter)}
                aria-label="Filter by domain"
                className="h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm"
              >
                <option value="all">All domains (40)</option>
                <option value="production">Production (20)</option>
                <option value="backend">Backend (20)</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                aria-label="Filter by status"
                className="h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm"
              >
                <option value="all">All statuses</option>
                <option value="failed">Failed</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="not_applicable">N/A</option>
                <option value="stale">Stale</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm"
              >
                <option value="all">All categories</option>
                {CONTROL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] divide-y divide-[#DCDAD0] dark:divide-[#262947]">
              {filteredControls.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#46485E] dark:text-[#B6B9D1]">
                  No controls match the active filters.{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setStatusFilter('all');
                      setDomainFilter('all');
                      setCategoryFilter('all');
                    }}
                    className="text-[#3545E8] dark:text-[#8B96FF] font-semibold hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                filteredControls.map((c) => {
                  const d = review.checks[c.id];
                  const selected = c.id === selectedControlId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectControl(c.id)}
                      className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-4 transition-colors ${
                        selected
                          ? 'bg-[#F2F1EB] dark:bg-[#181B36] ring-1 ring-inset ring-[#3545E8]'
                          : 'hover:bg-[#FAF9F5] dark:hover:bg-[#181B36]/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF] w-8 shrink-0">
                            {c.id}
                          </span>
                          <span className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] truncate">
                            {c.title}
                          </span>
                        </div>
                        <p className="mt-0.5 ml-11 text-xs text-[#46485E] dark:text-[#B6B9D1] truncate">
                          {d?.note || c.criterion}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <StatusLabel status={d?.status ?? 'pending'} stale={d?.stale} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right 4 cols: Evidence Editor */}
          <aside className="lg:col-span-5 xl:col-span-4 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DCDAD0] dark:border-[#262947]">
              <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF]">
                {selectedControl.id} · {selectedControl.category}
              </span>
              <span className="font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
                v{currentDecision?.version ?? 1}
              </span>
            </div>

            <h2 className="mt-3 font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
              {selectedControl.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#46485E] dark:text-[#B6B9D1]">{selectedControl.criterion}</p>

            {/* Supporting evidence list */}
            <div className="mt-5">
              <h3 className="text-xs font-semibold text-[#101128] dark:text-[#FAF9F5] mb-2">
                Supporting evidence ({activeEvidence.length})
              </h3>
              {activeEvidence.length === 0 ? (
                <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">No evidence attached yet.</p>
              ) : (
                <ul className="space-y-2">
                  {activeEvidence.map((ev) => (
                    <li
                      key={ev.id}
                      className="p-3 rounded-lg bg-[#FAF9F5] dark:bg-[#0B0C1C] border border-[#DCDAD0] dark:border-[#262947] text-xs"
                    >
                      <div className="font-semibold text-[#101128] dark:text-[#FAF9F5]">{ev.title}</div>
                      <p className="mt-1 text-[#46485E] dark:text-[#B6B9D1]">{ev.detail}</p>
                      {ev.filePath && <p className="mt-1 font-mono text-[#46485E] dark:text-[#B6B9D1]">{ev.filePath}</p>}
                      {ev.url && safeExternalUrl(ev.url) && (
                        <a
                          href={safeExternalUrl(ev.url)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-[#3545E8] dark:text-[#8B96FF] hover:underline"
                        >
                          <span>Open source</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form onSubmit={handleSaveDecision} className="mt-5 pt-5 border-t border-[#DCDAD0] dark:border-[#262947] space-y-4">
              <div>
                <label htmlFor="decision-status" className="block text-xs font-semibold mb-1.5">Decision status</label>
                <select
                  id="decision-status"
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as CheckStatus)}
                  className="w-full h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm"
                >
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="failed">Failed</option>
                  <option value="not_applicable">N/A (exclude with approval)</option>
                </select>
              </div>

              <div>
                <label htmlFor="decision-note" className="block text-xs font-semibold mb-1.5">Reviewer note</label>
                <textarea
                  id="decision-note"
                  rows={3}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Describe what was checked and observed…"
                  className="w-full p-2.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm"
                />
              </div>

              {draftStatus === 'not_applicable' && (
                <div className="space-y-3 p-3 rounded-lg bg-[#FAF9F5] dark:bg-[#0B0C1C] border border-[#DCDAD0] dark:border-[#262947]">
                  <div>
                    <label htmlFor="na-reason" className="block text-xs font-semibold mb-1">Exclusion reason</label>
                    <input
                      id="na-reason"
                      value={draftNaReason}
                      onChange={(e) => setDraftNaReason(e.target.value)}
                      placeholder="Why this control does not apply…"
                      className="w-full h-9 px-2.5 rounded border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-xs"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={draftNaApproved}
                      onChange={(e) => setDraftNaApproved(e.target.checked)}
                    />
                    <span>Owner approved exclusion</span>
                  </label>
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="ev-title" className="block text-xs font-semibold">Attach evidence (optional)</label>
                <input
                  id="ev-title"
                  value={draftEvTitle}
                  onChange={(e) => setDraftEvTitle(e.target.value)}
                  placeholder="e.g. CI Run 45 or staging check"
                  className="w-full h-9 px-2.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-xs"
                />
                <input
                  aria-label="Evidence URL"
                  value={draftEvUrl}
                  onChange={(e) => setDraftEvUrl(e.target.value)}
                  placeholder="https://… (optional link)"
                  className="w-full h-9 px-2.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-xs"
                />
              </div>

              {editorError && (
                <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5] flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{editorError}</span>
                </p>
              )}
              {editorSavedMsg && (
                <p role="status" className="text-xs font-medium text-[#3545E8] dark:text-[#8B96FF]">
                  {editorSavedMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={savingDecision}
                className="w-full h-11 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold disabled:opacity-60"
              >
                {savingDecision ? 'Saving…' : 'Save decision'}
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB: LAUNCH GUIDE (39 prompts mapped to 23 parent controls) */}
      {tab === 'guide' && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#46485E] dark:text-[#B6B9D1] max-w-2xl">
              39 launch and engineering prompts mapped to 23 parent controls. Selecting a prompt opens the shared evidence editor while keeping total decisions strictly at 40 (e.g., L11, R01, and R07 all resolve to P08).
            </p>
            <input
              type="text"
              value={guideSearch}
              onChange={(e) => setGuideSearch(e.target.value)}
              placeholder="Search prompts (e.g. L11, P08)…"
              aria-label="Search guide prompts"
              className="w-full sm:w-64 h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm"
            />
          </div>

          {[
            { title: `Launch prompts (${launchPrompts.length})`, items: launchPrompts },
            { title: `Engineering prompts (${engPrompts.length})`, items: engPrompts },
          ].map((group) => (
            <div key={group.title} className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B]">
              <h2 className="px-5 py-3.5 font-display text-lg font-bold border-b border-[#DCDAD0] dark:border-[#262947]">
                {group.title}
              </h2>
              <div className="divide-y divide-[#DCDAD0] dark:divide-[#262947]">
                {group.items.map((p) => {
                  const parentDecision = review.checks[p.parentControlId];
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        selectControl(p.parentControlId);
                        setTab('checks');
                      }}
                      className="w-full text-left px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9F5] dark:hover:bg-[#181B36]/60"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF]">{p.id}</span>
                          <span className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5]">{p.title}</span>
                          <span className="font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">→ {p.parentControlId}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#46485E] dark:text-[#B6B9D1]">{p.criterion}</p>
                      </div>
                      <StatusLabel status={parentDecision?.status ?? 'pending'} stale={parentDecision?.stale} />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: WORKFLOW RUNS */}
      {tab === 'runs' && (
        <div className="mt-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
                Workflow evidence for {getShortSha(review.revision)}
              </h2>
              <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">
                Bound strictly to repository, exact commit SHA, workflow name, and attempt number.
              </p>
            </div>
            {review.repositoryFullName && !review.isSample && onRefreshRuns && (
              <button
                type="button"
                onClick={handleRefreshGitHubRuns}
                disabled={refreshingRuns}
                className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold inline-flex items-center gap-2 hover:border-[#3545E8] disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${refreshingRuns ? 'animate-spin' : ''}`} />
                <span>Refresh from GitHub</span>
              </button>
            )}
          </div>
          {runsError && <p role="alert" className="text-sm text-[#B91C1C] dark:text-[#FCA5A5]">{runsError}</p>}

          {review.workflowRuns.length === 0 ? (
            <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-8 text-center text-sm text-[#46485E] dark:text-[#B6B9D1]">
              No matched GitHub Actions workflow runs recorded for revision <span className="font-mono">{getShortSha(review.revision)}</span>.
            </div>
          ) : (
            <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] divide-y divide-[#DCDAD0] dark:divide-[#262947]">
              {review.workflowRuns.map((run) => (
                <div key={`${run.id}-${run.runAttempt}`} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#101128] dark:text-[#FAF9F5]">{run.name}</span>
                      <span className="font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
                        Run #{run.id} · attempt {run.runAttempt}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
                      SHA {getShortSha(run.headSha)} · {formatUtcDate(run.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] capitalize">
                      {run.conclusion || run.status}
                    </span>
                    {safeExternalUrl(run.htmlUrl) && (
                      <a
                        href={safeExternalUrl(run.htmlUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: AI EXPLANATION & CONSISTENCY REVIEW */}
      {tab === 'ai' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Explain Control */}
          <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#3545E8] dark:text-[#8B96FF]" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
                Explain {selectedControlId} ({selectedControl.title})
              </h2>
            </div>
            <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">
              {capabilities.aiConfigured
                ? 'Server-side Gemini explanation enabled. Secrets are redacted before leaving your workspace.'
                : 'Gemini AI requires GEMINI_API_KEY configured on the server. Manual review remains fully available.'}
            </p>

            <div>
              <div className="text-xs font-semibold mb-1.5">
                Redacted excerpt preview ({redactedPreview.items.length} item{redactedPreview.items.length === 1 ? '' : 's'}, {redactedPreview.totalRedactions} redaction{redactedPreview.totalRedactions === 1 ? '' : 's'})
              </div>
              <div className="p-3 rounded-lg bg-[#FAF9F5] dark:bg-[#0B0C1C] border border-[#DCDAD0] dark:border-[#262947] space-y-2 max-h-48 overflow-y-auto text-xs font-mono">
                {redactedPreview.items.length === 0 ? (
                  <p className="text-[#46485E] dark:text-[#B6B9D1]">No evidence attached to {selectedControlId}.</p>
                ) : (
                  redactedPreview.items.map((item) => (
                    <div key={item.id}>
                      <div className="font-semibold text-[#3545E8] dark:text-[#8B96FF]">[{item.id}] {item.label}</div>
                      <div className="text-[#46485E] dark:text-[#B6B9D1]">{item.redactedText}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-[#46485E] dark:text-[#B6B9D1]">
              <input type="checkbox" checked={aiConsent} onChange={(e) => setAiConsent(e.target.checked)} className="mt-0.5" />
              <span>I consent to sending the redacted excerpts above to the server AI analyst.</span>
            </label>

            {aiError && <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">{aiError}</p>}

            <button
              type="button"
              onClick={handleRunAiExplain}
              disabled={aiLoading}
              className="h-10 px-4 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60"
            >
              {aiLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Generate explanation</span>
            </button>

            {aiResult && (
              <div className="pt-4 border-t border-[#DCDAD0] dark:border-[#262947] space-y-2 text-sm">
                <div className="font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
                  Status: {aiResult.status === 'supported' ? 'Supported by citations' : 'More evidence needed'} · {aiResult.model}
                </div>
                <p><strong>Observation:</strong> {aiResult.observation}</p>
                <p><strong>Impact:</strong> {aiResult.impact}</p>
                <p><strong>Next step:</strong> {aiResult.nextStep}</p>
                {aiResult.citations.length > 0 && (
                  <p className="text-xs font-mono text-[#3545E8] dark:text-[#8B96FF]">
                    Verified citations: {aiResult.citations.map((c) => c.evidenceId).join(', ')}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Read-only Consistency Review */}
          <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
              Consistency review (read-only)
            </h2>
            <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">
              Compares explicit team rules against an opted-in, redacted code excerpt. Never writes to any repository.
            </p>
            <div>
              <label htmlFor="rule-input" className="block text-xs font-semibold mb-1">Explicit team rule</label>
              <textarea id="rule-input" rows={2} value={ruleInput} onChange={(e) => setRuleInput(e.target.value)} className="w-full p-2.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-xs" />
            </div>
            <div>
              <label htmlFor="snippet-input" className="block text-xs font-semibold mb-1">Opted-in snippet</label>
              <textarea id="snippet-input" rows={4} value={snippetInput} onChange={(e) => setSnippetInput(e.target.value)} className="w-full p-2.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-xs font-mono" />
            </div>
            <label className="flex items-start gap-2 text-xs text-[#46485E] dark:text-[#B6B9D1]">
              <input type="checkbox" checked={consistencyConsent} onChange={(e) => setConsistencyConsent(e.target.checked)} className="mt-0.5" />
              <span>I consent to checking this redacted snippet (read-only).</span>
            </label>
            {consistencyError && <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">{consistencyError}</p>}
            <button
              type="button"
              onClick={handleRunConsistency}
              disabled={consistencyLoading}
              className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] hover:border-[#3545E8] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60"
            >
              {consistencyLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Check consistency</span>
            </button>
            {consistencyResult && (
              <div className="pt-4 border-t border-[#DCDAD0] dark:border-[#262947] space-y-2 text-sm">
                <p><strong>Observation:</strong> {consistencyResult.observation}</p>
                <p><strong>Suggested change:</strong> {consistencyResult.suggestedChange}</p>
                {consistencyResult.conflictWarning && (
                  <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">
                    <strong>Human review note:</strong> {consistencyResult.conflictWarning}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: ACTIVITY HISTORY */}
      {tab === 'history' && (
        <div className="mt-8 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] divide-y divide-[#DCDAD0] dark:divide-[#262947]">
          {review.history.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#46485E] dark:text-[#B6B9D1]">No activity events recorded yet.</div>
          ) : (
            review.history.map((evt) => (
              <div key={evt.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <History className="w-3.5 h-3.5 text-[#3545E8] dark:text-[#8B96FF]" aria-hidden="true" />
                    <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF]">{evt.controlId}</span>
                    <span className="font-semibold text-[#101128] dark:text-[#FAF9F5]">
                      {evt.previousStatus ?? 'new'} → {evt.newStatus}
                    </span>
                    <span className="text-xs text-[#46485E] dark:text-[#B6B9D1]">· {evt.actorName}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#46485E] dark:text-[#B6B9D1]">{evt.summary}</p>
                </div>
                <span className="font-mono text-xs text-[#46485E] dark:text-[#B6B9D1] shrink-0">
                  {formatUtcDate(evt.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: REPORT & EXPORT */}
      {tab === 'report' && (
        <div className="mt-8 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCDAD0] dark:border-[#262947]">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#101128] dark:text-[#FAF9F5]">
                {review.isSample ? 'SAMPLE — ' : ''}Release review report
              </h2>
              <p className="mt-1 font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
                {review.projectName} · {review.revision} · Catalog {review.catalogVersion} · {formatUtcDate(review.updatedAt)}
              </p>
            </div>
            <div className="flex gap-2 no-print">
              <button type="button" onClick={handleDownloadJson} className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold inline-flex items-center gap-1.5">
                <Download className="w-4 h-4" />
                <span>JSON</span>
              </button>
              <button type="button" onClick={handlePrint} className="h-10 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold inline-flex items-center gap-1.5">
                <Printer className="w-4 h-4" />
                <span>Print PDF</span>
              </button>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DCDAD0] dark:border-[#262947] text-[#46485E] dark:text-[#B6B9D1]">
                  <th className="py-2 pr-3 font-semibold">ID</th>
                  <th className="py-2 pr-3 font-semibold">Control</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 pr-3 font-semibold">Note / Evidence</th>
                  <th className="py-2 font-semibold">Prompts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCDAD0] dark:divide-[#262947]">
                {CONTROLS.map((c) => {
                  const d = review.checks[c.id];
                  return (
                    <tr key={c.id} className="print-break-avoid">
                      <td className="py-2.5 pr-3 font-mono font-semibold text-[#3545E8] dark:text-[#8B96FF]">{c.id}</td>
                      <td className="py-2.5 pr-3 font-medium text-[#101128] dark:text-[#FAF9F5] whitespace-nowrap">{c.title}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <StatusLabel status={d?.status ?? 'pending'} stale={d?.stale} />
                      </td>
                      <td className="py-2.5 pr-3 text-[#46485E] dark:text-[#B6B9D1] max-w-md">{d?.note || '—'}</td>
                      <td className="py-2.5 font-mono text-[#46485E] dark:text-[#B6B9D1]">{c.promptIds.join(', ') || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
