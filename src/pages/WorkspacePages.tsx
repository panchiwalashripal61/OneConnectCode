import React, { useEffect, useState } from 'react';
import { ArrowRight, FileUp, Loader2, Plus, Search } from 'lucide-react';
import { CATALOG_VERSION, PLAN_BY_ID } from '../lib/catalog';
import {
  compareReviews,
  createEmptyChecks,
  formatUtcDate,
  getShortSha,
  validateImportJson,
  type ParsedImportRow,
} from '../lib/decision';
import { navigate, updatePageMeta } from '../lib/router';
import {
  createProject,
  createReviewSnapshot,
  createWorkspace,
  getProject,
  getReviewById,
  incrementWorkspaceCounter,
  listProjects,
  listReviewsForOwner,
  saveReviewDecision,
  setProjectArchived,
  updateReviewWorkflowRuns,
  updateUserProfile,
} from '../lib/store';
import type { CheckDecision, GitHubInspectionResult, ProjectRecord, ReviewSnapshot, WorkflowRunEvidence } from '../lib/types';
import { useApp } from '../components/AppContext';
import { AppLink, Breadcrumbs, OutcomeLabel } from '../components/Layout';
import { LiveRepoInspector } from '../components/LiveRepoInspector';
import { ReviewWorkspace } from '../components/ReviewWorkspace';

function RequireAuth({ children, nextPath }: { children: React.ReactNode; nextPath: string }) {
  const { authReady, user } = useApp();
  useEffect(() => {
    if (authReady && !user) {
      navigate(`/auth?next=${encodeURIComponent(nextPath)}`, { replace: true });
    }
  }, [authReady, user, nextPath]);

  if (!authReady) {
    return (
      <div className="max-w-[1100px] mx-auto px-4 py-20 text-center text-sm text-[#46485E] dark:text-[#B6B9D1]">
        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
        <span>Loading workspace…</span>
      </div>
    );
  }
  if (!user) return null;
  return <>{children}</>;
}

export function WelcomePage() {
  const { user, activeWorkspace, refreshWorkspaces } = useApp();
  const [step, setStep] = useState(1);
  const [wsName, setWsName] = useState('Personal Workspace');
  const [projectName, setProjectName] = useState('');
  const [revision, setRevision] = useState('v1.0.0-rc1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    updatePageMeta('Onboarding — ShipCheck', 'Set up your first ShipCheck workspace and release review.');
  }, []);

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!projectName.trim()) {
      setError('Enter a project name (1–80 characters).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      let ws = activeWorkspace;
      if (!ws) {
        ws = await createWorkspace(
          user.uid,
          wsName.trim() || 'Personal Workspace',
          user.email || 'user@example.com',
          user.displayName || 'Owner'
        );
        await updateUserProfile(user.uid, { activeWorkspaceId: ws.id });
        await refreshWorkspaces();
      }
      const proj = await createProject({
        workspaceId: ws.id,
        ownerId: user.uid,
        name: projectName.trim(),
        mode: 'manual',
      });
      const rev = await createReviewSnapshot({
        ownerId: user.uid,
        project: proj,
        revision: revision.trim() || 'initial',
        scopeNotes: 'Initial manual release review created during onboarding.',
      });
      await incrementWorkspaceCounter(ws, 'analysesUsed');
      await refreshWorkspaces();
      navigate(`/reviews/${rev.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete setup.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <RequireAuth nextPath="/welcome">
      <div className="max-w-[560px] mx-auto px-4 py-14">
        <p className="font-mono text-xs text-[#3545E8] dark:text-[#8B96FF]">Step {step} of 2</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#101128] dark:text-[#FAF9F5]">
          Set up your first review
        </h1>

        <form onSubmit={handleFinish} className="mt-8 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8 space-y-5">
          {step === 1 ? (
            <>
              <div>
                <label htmlFor="ws-name" className="block text-sm font-semibold mb-1.5">Workspace name</label>
                <input id="ws-name" required maxLength={80} value={wsName} onChange={(e) => setWsName(e.target.value)} className="w-full h-11 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm" />
              </div>
              <button type="button" onClick={() => setStep(2)} className="h-11 px-5 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold inline-flex items-center gap-2">
                <span>Continue to project</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="proj-name" className="block text-sm font-semibold mb-1.5">Project name</label>
                <input id="proj-name" required maxLength={80} placeholder="e.g. Checkout Web App" value={projectName} onChange={(e) => setProjectName(e.target.value)} className="w-full h-11 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm" />
              </div>
              <div>
                <label htmlFor="proj-rev" className="block text-sm font-semibold mb-1.5">Revision or tag</label>
                <input id="proj-rev" maxLength={64} value={revision} onChange={(e) => setRevision(e.target.value)} className="w-full h-11 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm font-mono" />
              </div>
              {error && <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">{error}</p>}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button type="button" onClick={() => setStep(1)} className="h-11 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold">
                  Back
                </button>
                <button type="submit" disabled={loading} className="h-11 px-5 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60">
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Create review (40 checks)</span>
                </button>
              </div>
            </>
          )}
        </form>
        <p className="mt-4 text-xs text-[#46485E] dark:text-[#B6B9D1]">
          Prefer starting with a GitHub link? <AppLink href="/projects/new" className="text-[#3545E8] dark:text-[#8B96FF] hover:underline">Skip to GitHub intake</AppLink>.
        </p>
      </div>
    </RequireAuth>
  );
}

export function ProjectsPage() {
  const { user, activeWorkspace, workspaces, setActiveWorkspaceId } = useApp();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    updatePageMeta('Projects — ShipCheck', 'Manage active and archived release review projects.');
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    listProjects(user.uid)
      .then((rows) => setProjects(rows))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, [user]);

  const plan = activeWorkspace ? PLAN_BY_ID[activeWorkspace.planId] : PLAN_BY_ID.free;
  const scoped = projects
    .filter((p) => (!activeWorkspace || p.workspaceId === activeWorkspace.id))
    .filter((p) => p.archived === showArchived)
    .filter((p) =>
      !search.trim()
        ? true
        : `${p.name} ${p.repositoryFullName ?? ''} ${p.latestRevision ?? ''}`.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <RequireAuth nextPath="/projects">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#101128] dark:text-[#FAF9F5]">
              Projects
            </h1>
            {activeWorkspace && (
              <p className="mt-1 text-sm text-[#46485E] dark:text-[#B6B9D1] tabular-nums">
                {activeWorkspace.name} · {plan.name} plan · {activeWorkspace.analysesUsed}/{plan.analysesLimit} analyses used
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {workspaces.length > 1 && (
              <select
                aria-label="Switch workspace"
                value={activeWorkspace?.id ?? ''}
                onChange={(e) => setActiveWorkspaceId(e.target.value)}
                className="h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm"
              >
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            )}
            <AppLink href="/settings/billing" className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold inline-flex items-center">
              Usage
            </AppLink>
            <AppLink href="/projects/new" className="h-10 px-4 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>New project</span>
            </AppLink>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#46485E] absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects or repositories…"
              aria-label="Search projects"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm"
            />
          </div>
          <div className="inline-flex p-1 rounded-lg bg-[#F2F1EB] dark:bg-[#181B36] border border-[#DCDAD0] dark:border-[#262947] self-start">
            <button type="button" onClick={() => setShowArchived(false)} className={`h-8 px-3 rounded text-xs font-semibold ${!showArchived ? 'bg-[#FFFFFF] dark:bg-[#12142B] text-[#101128] dark:text-[#FAF9F5]' : 'text-[#46485E] dark:text-[#B6B9D1]'}`}>
              Active
            </button>
            <button type="button" onClick={() => setShowArchived(true)} className={`h-8 px-3 rounded text-xs font-semibold ${showArchived ? 'bg-[#FFFFFF] dark:bg-[#12142B] text-[#101128] dark:text-[#FAF9F5]' : 'text-[#46485E] dark:text-[#B6B9D1]'}`}>
              Archived
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B]">
          {loading ? (
            <div className="p-10 text-center text-sm text-[#46485E] dark:text-[#B6B9D1]">Loading projects…</div>
          ) : scoped.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-[#46485E] dark:text-[#B6B9D1]">
                {search.trim()
                  ? `No projects match “${search}”.`
                  : showArchived
                    ? 'No archived projects.'
                    : 'No projects in this workspace yet.'}
              </p>
              <div className="mt-4 flex justify-center gap-3">
                {search.trim() ? (
                  <button type="button" onClick={() => setSearch('')} className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold">
                    Clear filters
                  </button>
                ) : (
                  <AppLink href="/projects/new" className="h-10 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold inline-flex items-center">
                    Create project
                  </AppLink>
                )}
                <AppLink href="/demo" className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold inline-flex items-center">
                  View sample review
                </AppLink>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#DCDAD0] dark:divide-[#262947]">
              {scoped.map((p) => (
                <AppLink
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="block p-5 hover:bg-[#FAF9F5] dark:hover:bg-[#181B36]/60 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-display text-lg font-bold text-[#101128] dark:text-[#FAF9F5]">{p.name}</div>
                      <p className="mt-0.5 text-xs text-[#46485E] dark:text-[#B6B9D1] font-mono">
                        {p.repositoryFullName ?? 'Manual project'}
                        {p.latestRevision ? ` · ${getShortSha(p.latestRevision)}` : ''}
                        {` · ${p.reviewCount} review${p.reviewCount === 1 ? '' : 's'}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      {p.latestOutcome ? (
                        <OutcomeLabel outcome={p.latestOutcome} />
                      ) : (
                        <span className="text-xs text-[#46485E] dark:text-[#B6B9D1]">No reviews yet</span>
                      )}
                      <span className="text-xs text-[#46485E] dark:text-[#B6B9D1] hidden md:inline font-mono">
                        {p.lastReviewAt ? formatUtcDate(p.lastReviewAt) : ''}
                      </span>
                    </div>
                  </div>
                </AppLink>
              ))}
            </div>
          )}
        </div>
      </div>
    </RequireAuth>
  );
}

export function NewProjectPage() {
  const { user, activeWorkspace, refreshWorkspaces } = useApp();
  const [mode, setMode] = useState<'github' | 'manual'>('github');
  const [name, setName] = useState('');
  const [revision, setRevision] = useState('v1.0.0');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    updatePageMeta('New Project — ShipCheck', 'Create a manual or GitHub-connected project for release review.');
  }, []);

  const ensureWorkspace = async () => {
    if (activeWorkspace) return activeWorkspace;
    if (!user) throw new Error('Sign in required.');
    const ws = await createWorkspace(
      user.uid,
      'Personal Workspace',
      user.email || 'user@example.com',
      user.displayName || 'Owner'
    );
    await updateUserProfile(user.uid, { activeWorkspaceId: ws.id });
    await refreshWorkspaces();
    return ws;
  };

  const handleManualCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanName = name.trim();
    if (cleanName.length < 1 || cleanName.length > 80) {
      setError('Project name must be between 1 and 80 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const ws = await ensureWorkspace();
      const proj = await createProject({
        workspaceId: ws.id,
        ownerId: user.uid,
        name: cleanName,
        mode: 'manual',
      });
      const rev = await createReviewSnapshot({
        ownerId: user.uid,
        project: proj,
        revision: revision.trim() || 'initial',
      });
      await incrementWorkspaceCounter(ws, 'analysesUsed');
      await refreshWorkspaces();
      navigate(`/reviews/${rev.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project.');
    } finally {
      setLoading(false);
    }
  };

  const handleInspected = async (res: GitHubInspectionResult) => {
    if (!name.trim()) setName(res.repositoryFullName.split('/')[1] || res.repositoryFullName);
  };

  return (
    <RequireAuth nextPath="/projects/new">
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-10">
        <Breadcrumbs items={[{ label: 'Projects', href: '/projects' }, { label: 'New project' }]} />
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#101128] dark:text-[#FAF9F5]">
          Create a new project
        </h1>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          Choose GitHub read-only inspection or a manual project revision. Switching modes keeps your project name.
        </p>

        <div className="mt-6 inline-flex p-1 rounded-lg bg-[#F2F1EB] dark:bg-[#181B36] border border-[#DCDAD0] dark:border-[#262947]">
          <button type="button" onClick={() => setMode('github')} className={`h-9 px-4 rounded-md text-sm font-semibold ${mode === 'github' ? 'bg-[#FFFFFF] dark:bg-[#12142B] text-[#101128] dark:text-[#FAF9F5]' : 'text-[#46485E] dark:text-[#B6B9D1]'}`}>
            GitHub repository
          </button>
          <button type="button" onClick={() => setMode('manual')} className={`h-9 px-4 rounded-md text-sm font-semibold ${mode === 'manual' ? 'bg-[#FFFFFF] dark:bg-[#12142B] text-[#101128] dark:text-[#FAF9F5]' : 'text-[#46485E] dark:text-[#B6B9D1]'}`}>
            Manual project
          </button>
        </div>

        <div className="mt-6">
          {mode === 'github' ? (
            <LiveRepoInspector onInspected={handleInspected} />
          ) : (
            <form onSubmit={handleManualCreate} className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8 space-y-5">
              <div>
                <label htmlFor="manual-name" className="block text-sm font-semibold mb-1.5">Project name (1–80 chars)</label>
                <input id="manual-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Payments API" className="w-full h-11 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm" />
              </div>
              <div>
                <label htmlFor="manual-rev" className="block text-sm font-semibold mb-1.5">Revision or release label</label>
                <input id="manual-rev" maxLength={64} value={revision} onChange={(e) => setRevision(e.target.value)} className="w-full h-11 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm font-mono" />
              </div>
              {error && <p role="alert" className="text-sm text-[#B91C1C] dark:text-[#FCA5A5]">{error}</p>}
              <button type="submit" disabled={loading} className="h-11 px-6 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Create project &amp; start review</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </RequireAuth>
  );
}

export function ProjectDetailPage({ projectId }: { projectId: string }) {
  const { user } = useApp();
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [reviews, setReviews] = useState<ReviewSnapshot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([getProject(projectId), listReviewsForOwner(user.uid, projectId)])
      .then(([p, revs]) => {
        setProject(p);
        setReviews(revs);
        if (p) updatePageMeta(`${p.name} — ShipCheck`, `Release review history for ${p.name}.`);
      })
      .finally(() => setLoading(false));
  }, [user, projectId]);

  const toggleArchive = async () => {
    if (!project) return;
    await setProjectArchived(project.id, !project.archived);
    setProject({ ...project, archived: !project.archived });
  };

  return (
    <RequireAuth nextPath={`/projects/${projectId}`}>
      <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-10">
        <Breadcrumbs items={[{ label: 'Projects', href: '/projects' }, { label: project?.name || 'Project' }]} />
        {loading ? (
          <div className="py-12 text-center text-sm text-[#46485E] dark:text-[#B6B9D1]">Loading project…</div>
        ) : !project ? (
          <div className="p-8 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-center">
            <h1 className="font-display text-2xl font-bold">Project not found</h1>
            <AppLink href="/projects" className="mt-4 inline-flex h-10 px-4 items-center rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold">
              Back to projects
            </AppLink>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#101128] dark:text-[#FAF9F5]">
                  {project.name}
                </h1>
                <p className="mt-1 font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
                  {project.repositoryFullName ?? 'Manual project'} · {project.archived ? 'Archived' : 'Active'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <AppLink href={`/projects/${project.id}/import`} className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold inline-flex items-center gap-1.5">
                  <FileUp className="w-4 h-4" />
                  <span>Import JSON</span>
                </AppLink>
                <button type="button" onClick={toggleArchive} className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold">
                  {project.archived ? 'Restore' : 'Archive'}
                </button>
                {!project.archived && (
                  <AppLink href={`/projects/${project.id}/reviews/new`} className="h-10 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold inline-flex items-center">
                    New review
                  </AppLink>
                )}
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B]">
              <h2 className="px-5 py-4 font-display text-lg font-bold border-b border-[#DCDAD0] dark:border-[#262947]">
                Review history ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#46485E] dark:text-[#B6B9D1]">
                  No reviews yet for this project.
                </div>
              ) : (
                <div className="divide-y divide-[#DCDAD0] dark:divide-[#262947]">
                  {reviews.map((rev) => (
                    <AppLink key={rev.id} href={`/reviews/${rev.id}`} className="block px-5 py-4 hover:bg-[#FAF9F5] dark:hover:bg-[#181B36]/60">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF]">
                            {getShortSha(rev.revision)}
                          </span>
                          <span className="ml-3 text-xs text-[#46485E] dark:text-[#B6B9D1]">
                            Catalog {rev.catalogVersion} · v{rev.version}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
                          {formatUtcDate(rev.updatedAt)}
                        </span>
                      </div>
                    </AppLink>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </RequireAuth>
  );
}

export function NewReviewPage({ projectId }: { projectId: string }) {
  const { user, activeWorkspace, refreshWorkspaces } = useApp();
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [revision, setRevision] = useState('');
  const [scopeNotes, setScopeNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    getProject(projectId).then(setProject);
  }, [user, projectId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !project) return;
    if (!revision.trim()) {
      setError('Enter a commit SHA or release tag.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const rev = await createReviewSnapshot({
        ownerId: user.uid,
        project,
        revision: revision.trim(),
        scopeNotes: scopeNotes.trim() || undefined,
      });
      if (activeWorkspace) {
        await incrementWorkspaceCounter(activeWorkspace, 'analysesUsed');
        await refreshWorkspaces();
      }
      navigate(`/reviews/${rev.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create review.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <RequireAuth nextPath={`/projects/${projectId}/reviews/new`}>
      <div className="max-w-[560px] mx-auto px-4 py-10">
        <Breadcrumbs items={[{ label: 'Projects', href: '/projects' }, { label: project?.name || 'Project', href: `/projects/${projectId}` }, { label: 'New review' }]} />
        <h1 className="font-display text-3xl font-bold text-[#101128] dark:text-[#FAF9F5]">Start new review</h1>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          Creates 40 unique Pending items under catalog version {CATALOG_VERSION}. Earlier reviews remain unchanged.
        </p>

        <form onSubmit={handleCreate} className="mt-6 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-4">
          <div>
            <label htmlFor="rev-input" className="block text-sm font-semibold mb-1.5">Commit SHA or revision label</label>
            <input id="rev-input" required maxLength={64} value={revision} onChange={(e) => setRevision(e.target.value)} placeholder="e.g. a1b2c3d or v2.4.0" className="w-full h-11 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="scope-input" className="block text-sm font-semibold mb-1.5">Scope notes (optional)</label>
            <textarea id="scope-input" rows={3} value={scopeNotes} onChange={(e) => setScopeNotes(e.target.value)} placeholder="What changed in this release candidate?" className="w-full p-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm" />
          </div>
          {error && <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">{error}</p>}
          <button type="submit" disabled={loading} className="h-11 px-5 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold disabled:opacity-60">
            {loading ? 'Creating…' : 'Create 40-check review'}
          </button>
        </form>
      </div>
    </RequireAuth>
  );
}

export function ImportReviewPage({ projectId }: { projectId: string }) {
  const { user } = useApp();
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [rawText, setRawText] = useState('');
  const [revision, setRevision] = useState('imported-review');
  const [previewRows, setPreviewRows] = useState<ParsedImportRow[] | null>(null);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!user) return;
    getProject(projectId).then(setProject);
  }, [user, projectId]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPreviewRows(null);
    const text = await file.text();
    setRawText(text);
    const res = validateImportJson(text);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.revision) setRevision(res.revision);
    setPreviewRows(res.rows);
  };

  const handleCommit = async () => {
    if (!user || !project || !previewRows) return;
    setImporting(true);
    setError('');
    try {
      const checks = createEmptyChecks();
      for (const row of previewRows) {
        checks[row.controlId] = {
          ...checks[row.controlId],
          status: 'pending',
          note: row.note ? `[Imported unverified context] ${row.note}` : '',
          assessment: 'Not assessed',
          evidence: row.note
            ? [{ id: `ev-imp-${row.controlId}`, source: 'imported_legacy', title: 'Imported note (unverified)', detail: row.note, retrievedAt: new Date().toISOString() }]
            : [],
        };
      }
      const rev = await createReviewSnapshot({
        ownerId: user.uid,
        project,
        revision,
        initialChecks: checks,
        scopeNotes: 'Imported legacy UTF-8 JSON export. All notes start as unverified context pending reconfirmation.',
      });
      navigate(`/reviews/${rev.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <RequireAuth nextPath={`/projects/${projectId}/import`}>
      <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-10">
        <Breadcrumbs items={[{ label: 'Projects', href: '/projects' }, { label: project?.name || 'Project', href: `/projects/${projectId}` }, { label: 'Import JSON' }]} />
        <h1 className="font-display text-3xl font-bold text-[#101128] dark:text-[#FAF9F5]">Import review JSON</h1>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          Accepts UTF-8 JSON up to 1 MB containing all 40 unique controls. Imported notes are retained as <strong>unverified context</strong> until attached to a commit and reconfirmed.
        </p>

        <div className="mt-6 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-4">
          <input type="file" accept=".json,application/json" onChange={handleFile} aria-label="Select JSON export file" className="block w-full text-sm" />
          {error && <p role="alert" className="text-sm text-[#B91C1C] dark:text-[#FCA5A5]">{error}</p>}
          {rawText && !previewRows && !error && (
            <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Checking file…</p>
          )}
          {previewRows && (
            <>
              <div className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5]">
                Preview: {previewRows.length}/40 controls matched (will import as unverified pending items)
              </div>
              <div className="max-h-64 overflow-y-auto border border-[#DCDAD0] dark:border-[#262947] rounded-lg divide-y divide-[#DCDAD0] dark:divide-[#262947] text-xs">
                {previewRows.map((row) => (
                  <div key={row.controlId} className="px-3 py-2 flex items-center justify-between gap-3">
                    <span><strong className="font-mono text-[#3545E8] mr-2">{row.controlId}</strong>{row.title}</span>
                    <span className="text-[#46485E] dark:text-[#B6B9D1]">Imported: {row.importedStatus} → Pending (unverified)</span>
                  </div>
                ))}
              </div>
              <button type="button" onClick={handleCommit} disabled={importing} className="h-10 px-5 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold disabled:opacity-60">
                {importing ? 'Importing…' : 'Commit 40-row import'}
              </button>
            </>
          )}
        </div>
      </div>
    </RequireAuth>
  );
}

export function ReviewPage({
  reviewId,
  initialTab = 'overview',
  initialCheckKey,
}: {
  reviewId: string;
  initialTab?: 'overview' | 'checks' | 'guide' | 'runs' | 'ai' | 'history' | 'report';
  initialCheckKey?: string;
}) {
  const { user, activeWorkspace, refreshWorkspaces } = useApp();
  const [review, setReview] = useState<ReviewSnapshot | null>(null);
  const [siblings, setSiblings] = useState<ReviewSnapshot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    getReviewById(reviewId)
      .then(async (rev) => {
        setReview(rev);
        if (rev) {
          updatePageMeta(`${rev.projectName} (${getShortSha(rev.revision)}) — ShipCheck`, 'Commit-specific release review workspace.');
          const all = await listReviewsForOwner(user.uid, rev.projectId);
          setSiblings(all.filter((r) => r.id !== rev.id));
        }
      })
      .finally(() => setLoading(false));
  }, [user, reviewId]);

  const handleSaveDecision = async (controlId: string, updated: CheckDecision, summary: string) => {
    if (!review || !user) return;
    const saved = await saveReviewDecision({
      review,
      controlId,
      updatedDecision: updated,
      eventSummary: summary,
      actorName: user.displayName || user.email || 'Owner',
      actorId: user.uid,
    });
    setReview(saved);
  };

  const handleRefreshRuns = async (runs: WorkflowRunEvidence[]) => {
    if (!review) return;
    const saved = await updateReviewWorkflowRuns(review, runs);
    setReview(saved);
  };

  const handleExport = async () => {
    if (!activeWorkspace) return;
    try {
      await incrementWorkspaceCounter(activeWorkspace, 'reportDownloadsUsed');
      await refreshWorkspaces();
    } catch {
      // ignore non-blocking counter update errors
    }
  };

  return (
    <RequireAuth nextPath={`/reviews/${reviewId}`}>
      {loading ? (
        <div className="py-20 text-center text-sm text-[#46485E] dark:text-[#B6B9D1]">Loading release review…</div>
      ) : !review ? (
        <div className="max-w-md mx-auto my-20 p-8 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-center">
          <h1 className="font-display text-2xl font-bold">Review not found</h1>
          <AppLink href="/projects" className="mt-4 inline-flex h-10 px-4 items-center rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold">
            Back to projects
          </AppLink>
        </div>
      ) : (
        <ReviewWorkspace
          review={review}
          initialTab={initialTab}
          initialCheckKey={initialCheckKey}
          onSaveDecision={handleSaveDecision}
          onRefreshRuns={handleRefreshRuns}
          onExportDownloaded={handleExport}
          otherReviews={siblings}
          breadcrumbs={[
            { label: 'Projects', href: '/projects' },
            { label: review.projectName, href: `/projects/${review.projectId}` },
            { label: getShortSha(review.revision) },
          ]}
        />
      )}
    </RequireAuth>
  );
}

export function CompareReviewsPage({ reviewId }: { reviewId: string }) {
  const { user } = useApp();
  const [current, setCurrent] = useState<ReviewSnapshot | null>(null);
  const [siblings, setSiblings] = useState<ReviewSnapshot[]>([]);
  const [earlierId, setEarlierId] = useState('');

  useEffect(() => {
    if (!user) return;
    getReviewById(reviewId).then(async (rev) => {
      setCurrent(rev);
      if (rev) {
        const all = await listReviewsForOwner(user.uid, rev.projectId);
        const others = all.filter((r) => r.id !== rev.id);
        setSiblings(others);
        if (others.length > 0) setEarlierId(others[0].id);
      }
    });
  }, [user, reviewId]);

  const earlier = siblings.find((s) => s.id === earlierId);
  const diff = current && earlier ? compareReviews(earlier, current) : null;

  return (
    <RequireAuth nextPath={`/reviews/${reviewId}/compare`}>
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10">
        <Breadcrumbs items={[{ label: 'Projects', href: '/projects' }, { label: current?.projectName || 'Review', href: `/reviews/${reviewId}` }, { label: 'Compare revisions' }]} />
        <h1 className="font-display text-3xl font-bold text-[#101128] dark:text-[#FAF9F5]">Compare revisions</h1>
        {!diff ? (
          <div className="mt-6 p-8 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm text-[#46485E] dark:text-[#B6B9D1]">
            At least two reviews for the same project are required to compare historical metrics.
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <select aria-label="Select earlier review" value={earlierId} onChange={(e) => setEarlierId(e.target.value)} className="h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm font-mono">
              {siblings.map((s) => (
                <option key={s.id} value={s.id}>{getShortSha(s.revision)} ({formatUtcDate(s.updatedAt)})</option>
              ))}
            </select>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Resolved blockers', val: diff.resolved.length },
                { label: 'Newly failed', val: diff.newlyFailed.length },
                { label: 'Remaining blockers', val: diff.remainingBlockers.length },
                { label: 'Coverage delta', val: `${diff.coverageDelta >= 0 ? '+' : ''}${diff.coverageDelta}%` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-5">
                  <div className="text-xs text-[#46485E] dark:text-[#B6B9D1]">{stat.label}</div>
                  <div className="mt-1 font-display text-2xl font-bold tabular-nums">{stat.val}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </RequireAuth>
  );
}
