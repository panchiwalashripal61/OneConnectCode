import React, { useState } from 'react';
import { ExternalLink, Loader2, Search, AlertCircle } from 'lucide-react';
import { calculateReviewSummary, parseAndNormalizeGitHubUrl, safeExternalUrl } from '../lib/decision';
import type { GitHubInspectionResult } from '../lib/types';
import { useApp } from './AppContext';
import { createProject, createReviewSnapshot, incrementWorkspaceCounter } from '../lib/store';
import { navigate } from '../lib/router';
import { StatusLabel } from './Layout';
import { CONTROLS } from '../lib/catalog';

export function LiveRepoInspector({
  compact = false,
  onInspected,
}: {
  compact?: boolean;
  onInspected?: (res: GitHubInspectionResult) => void;
}) {
  const { user, activeWorkspace, refreshWorkspaces } = useApp();
  const [urlInput, setUrlInput] = useState('');
  const [validationError, setValidationError] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState('');
  const [result, setResult] = useState<GitHubInspectionResult | null>(null);

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError('');
    const check = parseAndNormalizeGitHubUrl(urlInput);
    if (!check.ok) {
      // Keep typed URL available for correction (Build Checklist S01)
      setValidationError(check.error);
      return;
    }
    setValidationError('');
    setLoading(true);
    try {
      const res = await fetch('/api/github/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data.error || 'Repository inspection failed.');
        setResult(null);
        return;
      }
      setResult(data as GitHubInspectionResult);
      onInspected?.(data as GitHubInspectionResult);
    } catch {
      setApiError('Unable to reach the analysis server. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAsProject = async () => {
    if (!result) return;
    if (!user || !activeWorkspace) {
      navigate(`/auth?next=${encodeURIComponent('/projects/new')}`);
      return;
    }
    setSaving(true);
    setApiError('');
    try {
      const proj = await createProject({
        workspaceId: activeWorkspace.id,
        ownerId: user.uid,
        name: result.repositoryFullName.split('/')[1] || result.repositoryFullName,
        mode: 'github',
        repositoryFullName: result.repositoryFullName,
        defaultBranch: result.defaultBranch,
      });
      const review = await createReviewSnapshot({
        ownerId: user.uid,
        project: proj,
        revision: result.commitSha,
        branch: result.defaultBranch,
        initialChecks: result.findings,
        workflowRuns: result.workflowRuns,
        scopeNotes: `Real read-only GitHub inspection for ${result.repositoryFullName} (${result.defaultBranch} / ${result.commitShortSha}).`,
        limitations: result.limitations,
      });
      await incrementWorkspaceCounter(activeWorkspace, 'analysesUsed');
      await refreshWorkspaces();
      navigate(`/reviews/${review.id}`);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Could not save review.');
    } finally {
      setSaving(false);
    }
  };

  const summary = result ? calculateReviewSummary(result.findings) : null;
  const evidenceFindings = result
    ? CONTROLS.map((c) => ({ control: c, decision: result.findings[c.id] })).filter(
        (item) => item.decision && item.decision.evidence.length > 0
      )
    : [];

  return (
    <div className={compact ? '' : 'rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8'}>
      <form onSubmit={handleInspect} noValidate>
        <label
          htmlFor="repo-url-input"
          className="block text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] mb-2"
        >
          Inspect a public GitHub repository
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="repo-url-input"
            type="text"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder="https://github.com/owner/repository or owner/repo"
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? 'repo-url-error' : 'repo-url-helper'}
            className={`flex-1 h-12 px-4 rounded-lg border bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm text-[#101128] dark:text-[#FAF9F5] placeholder:text-[#6B6D82] dark:placeholder:text-[#7D809E] ${
              validationError ? 'border-[#B91C1C] dark:border-[#F87171]' : 'border-[#DCDAD0] dark:border-[#262947]'
            }`}
          />
          <button
            type="submit"
            disabled={loading}
            className="h-12 px-6 rounded-lg bg-[#101128] dark:bg-[#3545E8] hover:bg-[#232548] dark:hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Inspecting…</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Run read-only check</span>
              </>
            )}
          </button>
        </div>

        {validationError ? (
          <p id="repo-url-error" role="alert" className="mt-2 text-sm font-medium text-[#B91C1C] dark:text-[#FCA5A5] flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </p>
        ) : (
          <p id="repo-url-helper" className="mt-2 text-xs text-[#46485E] dark:text-[#B6B9D1]">
            Public CI runs and static structure supply evidence context only. No repository code is executed.
          </p>
        )}
      </form>

      {apiError && (
        <div role="alert" className="mt-4 p-4 rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2A1215] text-sm text-[#7F1D1D] dark:text-[#FECACA]">
          {apiError}
        </div>
      )}

      {result && summary && (
        <div className="mt-6 pt-6 border-t border-[#DCDAD0] dark:border-[#262947] space-y-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
                <a
                  href={safeExternalUrl(result.htmlUrl) ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline inline-flex items-center gap-1"
                >
                  <span>{result.repositoryFullName}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs">{result.defaultBranch} / {result.commitShortSha}</span>
                {result.cached && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-xs">Cached (5m)</span>
                  </>
                )}
              </div>
              {result.description && (
                <p className="mt-1.5 text-sm text-[#46485E] dark:text-[#B6B9D1]">{result.description}</p>
              )}
              <p className="mt-2 text-xs text-[#46485E] dark:text-[#B6B9D1] font-mono">
                Latest commit: {result.commitMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveAsProject}
              disabled={saving}
              className="h-10 px-4 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {saving ? 'Saving…' : user ? 'Save to workspace' : 'Sign in to save review'}
            </button>
          </div>

          {/* Factual observed metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#DCDAD0] dark:border-[#262947]">
            <div>
              <div className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Outcome</div>
              <div className="mt-1 text-base font-bold text-[#101128] dark:text-[#FAF9F5]">{summary.outcome}</div>
            </div>
            <div>
              <div className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Evidence coverage</div>
              <div className="mt-1 text-base font-bold tabular-nums text-[#101128] dark:text-[#FAF9F5]">
                {summary.assessedWithEvidenceCount} / {summary.applicableChecks} ({summary.evidenceCoveragePct}%)
              </div>
            </div>
            <div>
              <div className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Files inspected</div>
              <div className="mt-1 text-base font-bold tabular-nums text-[#101128] dark:text-[#FAF9F5]">
                {result.fileCount}{result.truncatedTree ? '+' : ''}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Matched CI runs</div>
              <div className="mt-1 text-base font-bold tabular-nums text-[#101128] dark:text-[#FAF9F5]">
                {result.workflowRuns.length}
              </div>
            </div>
          </div>

          {result.detectedStack.length > 0 && (
            <div className="text-xs text-[#46485E] dark:text-[#B6B9D1]">
              <span className="font-semibold text-[#101128] dark:text-[#FAF9F5]">Detected stack: </span>
              {result.detectedStack.join(' · ')}
            </div>
          )}

          {/* Real findings list */}
          <div>
            <h4 className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] mb-3">
              Observed evidence ({evidenceFindings.length} of 40 controls)
            </h4>
            {evidenceFindings.length === 0 ? (
              <p className="text-sm text-[#46485E] dark:text-[#B6B9D1]">
                No static artifacts or matched CI runs were detected for this commit. All 40 controls remain Pending.
              </p>
            ) : (
              <div className="divide-y divide-[#DCDAD0] dark:divide-[#262947] border border-[#DCDAD0] dark:border-[#262947] rounded-lg">
                {evidenceFindings.map(({ control, decision }) => (
                  <div key={control.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF]">
                          {control.id}
                        </span>
                        <span className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5]">
                          {control.title}
                        </span>
                        {decision.evidence[0]?.isStaticOnly && (
                          <span className="text-xs text-[#46485E] dark:text-[#B6B9D1]">· Static only</span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-[#46485E] dark:text-[#B6B9D1]">{decision.note}</p>
                      {decision.evidence[0]?.url && safeExternalUrl(decision.evidence[0].url) && (
                        <a
                          href={safeExternalUrl(decision.evidence[0].url)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#3545E8] dark:text-[#8B96FF] hover:underline"
                        >
                          <span>View source on GitHub</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <div className="shrink-0">
                      <StatusLabel status={decision.status} stale={decision.stale} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="text-xs text-[#46485E] dark:text-[#B6B9D1] space-y-1">
            <div className="font-semibold text-[#101128] dark:text-[#FAF9F5]">Limitations</div>
            {result.limitations.map((lim, i) => (
              <p key={i}>• {lim}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
