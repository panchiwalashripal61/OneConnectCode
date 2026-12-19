import React, { useEffect, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { PLAN_BY_ID } from '../lib/catalog';
import { navigate, updatePageMeta } from '../lib/router';
import {
  deleteAllUserData,
  inviteWorkspaceMember,
  listWorkspaceMembers,
  removeWorkspaceMember,
  updateMemberRole,
  updateUserProfile,
} from '../lib/store';
import type { Role, WorkspaceMember } from '../lib/types';
import { useApp } from '../components/AppContext';
import { AppLink, Breadcrumbs } from '../components/Layout';
import { LiveRepoInspector } from '../components/LiveRepoInspector';

function SettingsShell({
  title,
  current,
  children,
}: {
  title: string;
  current: string;
  children: React.ReactNode;
}) {
  const { authReady, user } = useApp();
  useEffect(() => {
    if (authReady && !user) {
      navigate(`/auth?next=${encodeURIComponent(current)}`, { replace: true });
    }
  }, [authReady, user, current]);

  if (!authReady || !user) return null;

  const nav = [
    { label: 'Account', href: '/settings/account' },
    { label: 'Integrations', href: '/settings/integrations' },
    { label: 'GitHub setup', href: '/settings/github' },
    { label: 'MCP setup', href: '/settings/mcp' },
    { label: 'Members', href: '/settings/members' },
    { label: 'Billing & usage', href: '/settings/billing' },
    { label: 'Notifications', href: '/settings/notifications' },
    { label: 'Security', href: '/settings/security' },
  ];

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10">
      <Breadcrumbs items={[{ label: 'Projects', href: '/projects' }, { label: 'Settings' }, { label: title }]} />
      <h1 className="font-display text-3xl font-bold text-[#101128] dark:text-[#FAF9F5]">{title}</h1>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <nav aria-label="Settings" className="md:col-span-3 flex md:flex-col gap-1 overflow-x-auto">
          {nav.map((item) => (
            <AppLink
              key={item.href}
              href={item.href}
              className={`px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap ${
                current === item.href
                  ? 'bg-[#3545E8] text-[#FAF9F5]'
                  : 'text-[#46485E] dark:text-[#B6B9D1] hover:bg-[#F2F1EB] dark:hover:bg-[#181B36]'
              }`}
            >
              {item.label}
            </AppLink>
          ))}
        </nav>
        <div className="md:col-span-9">{children}</div>
      </div>
    </div>
  );
}

export function AccountSettingsPage() {
  const { user, profile, refreshProfile, signOut, theme, toggleTheme } = useApp();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [saved, setSaved] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    updatePageMeta('Account Settings — ShipCheck', 'Manage your profile, theme, active session, and account deletion.');
    if (profile?.displayName) setDisplayName(profile.displayName);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !displayName.trim()) return;
    await updateUserProfile(user.uid, { displayName: displayName.trim().slice(0, 80) });
    await refreshProfile();
    setSaved('Profile saved.');
  };

  const handleDeleteAccountData = async () => {
    if (!user) return;
    setDeleting(true);
    try {
      await deleteAllUserData(user.uid);
      await signOut();
      navigate('/');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SettingsShell title="Account settings" current="/settings/account">
      <div className="space-y-6">
        <form onSubmit={handleSave} className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">Profile</h2>
          <div>
            <label htmlFor="acc-email" className="block text-xs font-semibold mb-1">Email</label>
            <input id="acc-email" disabled value={user?.email ?? ''} className="w-full h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#F2F1EB] dark:bg-[#181B36] text-sm" />
          </div>
          <div>
            <label htmlFor="acc-name" className="block text-xs font-semibold mb-1">Display name</label>
            <input id="acc-name" required maxLength={80} value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm" />
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" className="h-10 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold">
              Save profile
            </button>
            <button type="button" onClick={toggleTheme} className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold">
              Switch to {theme === 'light' ? 'dark' : 'light'} theme
            </button>
          </div>
          {saved && <p role="status" className="text-xs font-medium text-[#3545E8] dark:text-[#8B96FF]">{saved}</p>}
        </form>

        <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">Session</h2>
            <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Signed in with Google Auth. Signing out clears private views.</p>
          </div>
          <button type="button" onClick={async () => { await signOut(); navigate('/'); }} className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold">
            Sign out
          </button>
        </div>

        <div className="rounded-xl border border-[#B91C1C]/40 bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#B91C1C] dark:text-[#FCA5A5]">Delete workspace data</h2>
          <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">
            Permanently deletes your profile, workspaces, projects, and saved release reviews from Firestore and signs you out.
          </p>
          {!confirmDelete ? (
            <button type="button" onClick={() => setConfirmDelete(true)} className="h-10 px-4 rounded-lg border border-[#B91C1C]/50 text-[#B91C1C] dark:text-[#FCA5A5] text-sm font-semibold inline-flex items-center gap-1.5">
              <Trash2 className="w-4 h-4" />
              <span>Delete account data</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setConfirmDelete(false)} className="h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold">
                Cancel
              </button>
              <button type="button" disabled={deleting} onClick={handleDeleteAccountData} className="h-10 px-4 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold inline-flex items-center gap-1.5">
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Confirm permanent deletion</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </SettingsShell>
  );
}

export function BillingSettingsPage() {
  const { activeWorkspace } = useApp();
  const plan = activeWorkspace ? PLAN_BY_ID[activeWorkspace.planId] : PLAN_BY_ID.free;

  useEffect(() => {
    updatePageMeta('Billing & Usage — ShipCheck', 'Track your active project, analysis, download, and AI explanation allowances.');
  }, []);

  const meters = [
    { label: 'Analyses used', used: activeWorkspace?.analysesUsed ?? 0, limit: plan.analysesLimit },
    { label: 'Report downloads used', used: activeWorkspace?.reportDownloadsUsed ?? 0, limit: plan.reportDownloadsLimit },
    { label: 'AI explanations used', used: activeWorkspace?.aiExplanationsUsed ?? 0, limit: plan.aiExplanationsMonthly },
  ];

  return (
    <SettingsShell title="Billing and usage" current="/settings/billing">
      <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#DCDAD0] dark:border-[#262947]">
          <div>
            <h2 className="font-display text-xl font-bold">{plan.name} plan</h2>
            <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">
              Reading and exporting existing reviews always remain available even at a limit.
            </p>
          </div>
          <AppLink href="/pricing" className="text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline">
            View plans →
          </AppLink>
        </div>

        <div className="space-y-5">
          {meters.map((m) => {
            const pct = Math.min(100, Math.round((m.used / Math.max(m.limit, 1)) * 100));
            return (
              <div key={m.label}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium">{m.label}</span>
                  <span className="font-mono tabular-nums text-xs text-[#46485E] dark:text-[#B6B9D1]">
                    {m.used} / {m.limit}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F2F1EB] dark:bg-[#181B36] overflow-hidden">
                  <div className="h-full bg-[#3545E8]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-[#46485E] dark:text-[#B6B9D1] pt-2">
          Live checkout is disabled while Pro pricing remains illustrative. No payment method is stored.
        </p>
      </div>
    </SettingsShell>
  );
}

export function MembersSettingsPage() {
  const { activeWorkspace, user } = useApp();
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('viewer');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    updatePageMeta('Workspace Members — ShipCheck', 'Manage owner, maintainer, and viewer roles.');
    if (activeWorkspace) {
      listWorkspaceMembers(activeWorkspace.id).then(setMembers).catch(() => {});
    }
  }, [activeWorkspace]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !email.trim()) return;
    const m = await inviteWorkspaceMember(activeWorkspace.id, email, role);
    setMembers((prev) => [...prev, m]);
    setEmail('');
    setMsg(`Added invitation record for ${m.email} (${m.role}).`);
  };

  return (
    <SettingsShell title="Workspace members" current="/settings/members">
      <div className="space-y-6">
        {!activeWorkspace ? (
          <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 text-sm text-[#46485E] dark:text-[#B6B9D1]">
            Create a workspace in <AppLink href="/welcome" className="text-[#3545E8] hover:underline">Onboarding</AppLink> to manage members.
          </div>
        ) : (
          <>
            <form onSubmit={handleInvite} className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 flex flex-col sm:flex-row gap-3">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@company.com" aria-label="Member email" className="flex-1 h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm" />
              <select value={role} onChange={(e) => setRole(e.target.value as Role)} aria-label="Role" className="h-10 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm">
                <option value="viewer">Viewer (read &amp; export)</option>
                <option value="maintainer">Maintainer (edit reviews)</option>
                <option value="owner">Owner (full access)</option>
              </select>
              <button type="submit" className="h-10 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold">Invite</button>
            </form>
            {msg && <p className="text-xs text-[#3545E8] dark:text-[#8B96FF]">{msg}</p>}

            <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] divide-y divide-[#DCDAD0] dark:divide-[#262947]">
              {members.map((m) => (
                <div key={m.userId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="font-semibold">{m.displayName}</div>
                    <div className="text-xs text-[#46485E] dark:text-[#B6B9D1] font-mono">{m.email} · {m.status}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={m.role}
                      disabled={m.userId === user?.uid}
                      onChange={async (e) => {
                        const next = e.target.value as Role;
                        await updateMemberRole(activeWorkspace.id, m.userId, next);
                        setMembers((prev) => prev.map((x) => (x.userId === m.userId ? { ...x, role: next } : x)));
                      }}
                      className="h-9 px-2.5 rounded border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-xs"
                    >
                      <option value="owner">Owner</option>
                      <option value="maintainer">Maintainer</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    {m.userId !== user?.uid && (
                      <button
                        type="button"
                        onClick={async () => {
                          await removeWorkspaceMember(activeWorkspace.id, m.userId);
                          setMembers((prev) => prev.filter((x) => x.userId !== m.userId));
                        }}
                        className="h-9 px-3 rounded border border-[#DCDAD0] dark:border-[#262947] text-xs"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </SettingsShell>
  );
}

export function IntegrationsSettingsPage() {
  const { capabilities } = useApp();
  useEffect(() => {
    updatePageMeta('Integration Hub — ShipCheck', 'Manage GitHub, MCP, and Chrome extension connections.');
  }, []);

  return (
    <SettingsShell title="Integration hub" current="/settings/integrations">
      <div className="space-y-4">
        <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">GitHub</h2>
            <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">
              {capabilities.githubTokenConfigured
                ? 'Server token configured for private repos and higher API limits.'
                : 'Live public repository read-only inspection active. Optional server GITHUB_TOKEN increases rate limits.'}
            </p>
          </div>
          <AppLink href="/settings/github" className="h-9 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-xs font-semibold inline-flex items-center">
            Configure
          </AppLink>
        </div>

        <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">MCP companion</h2>
            <p className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Local read-only catalog access specification.</p>
          </div>
          <AppLink href="/settings/mcp" className="h-9 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-xs font-semibold inline-flex items-center">
            View setup
          </AppLink>
        </div>
      </div>
    </SettingsShell>
  );
}

export function GitHubSettingsPage() {
  useEffect(() => {
    updatePageMeta('GitHub Setup — ShipCheck', 'Inspect and connect a GitHub repository.');
  }, []);

  return (
    <SettingsShell title="GitHub setup" current="/settings/github">
      <div className="space-y-4">
        <p className="text-sm text-[#46485E] dark:text-[#B6B9D1]">
          Inspect any public repository below and save it directly into your workspace. Private repository access requires setting <code className="font-mono text-xs">GITHUB_TOKEN</code> in server environment settings.
        </p>
        <LiveRepoInspector />
      </div>
    </SettingsShell>
  );
}

export function McpSettingsPage() {
  useEffect(() => {
    updatePageMeta('MCP Setup — ShipCheck', 'Configure local read-only MCP catalog access.');
  }, []);

  return (
    <SettingsShell title="MCP setup" current="/settings/mcp">
      <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-4 text-sm text-[#46485E] dark:text-[#B6B9D1]">
        <p>Use a local path placeholder when configuring a read-only MCP companion client. Never embed credentials inside instructions.</p>
        <pre className="p-4 rounded-lg bg-[#F2F1EB] dark:bg-[#181B36] font-mono text-xs overflow-x-auto text-[#101128] dark:text-[#FAF9F5]">
{`npx shipcheck-mcp --catalog <PATH_TO_CATALOG_JSON> --mode read-only`}
        </pre>
      </div>
    </SettingsShell>
  );
}

export function NotificationsSettingsPage() {
  const { user, profile, refreshProfile } = useApp();
  const [blocked, setBlocked] = useState(Boolean(profile?.notifyOnBlocked ?? true));
  const [invite, setInvite] = useState(Boolean(profile?.notifyOnInvite ?? true));
  const [saved, setSaved] = useState('');

  useEffect(() => {
    updatePageMeta('Notifications — ShipCheck', 'Configure notification preferences.');
  }, []);

  const save = async () => {
    if (!user) return;
    await updateUserProfile(user.uid, { notifyOnBlocked: blocked, notifyOnInvite: invite });
    await refreshProfile();
    setSaved('Preferences saved.');
  };

  return (
    <SettingsShell title="Notification preferences" current="/settings/notifications">
      <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-4">
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={blocked} onChange={(e) => setBlocked(e.target.checked)} />
          <span>Flag blocked release decisions inside workspace overview</span>
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={invite} onChange={(e) => setInvite(e.target.checked)} />
          <span>Show member invitation confirmations</span>
        </label>
        <button type="button" onClick={save} className="h-10 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold">
          Save preferences
        </button>
        {saved && <p role="status" className="text-xs text-[#3545E8] dark:text-[#8B96FF]">{saved}</p>}
      </div>
    </SettingsShell>
  );
}

export function SecuritySettingsPage() {
  const { user, capabilities } = useApp();
  useEffect(() => {
    updatePageMeta('Security Settings — ShipCheck', 'Inspect session details and server capability status.');
  }, []);

  return (
    <SettingsShell title="Security settings" current="/settings/security">
      <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 space-y-4 text-sm">
        <div>
          <div className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Authenticated User ID</div>
          <div className="font-mono text-xs mt-1">{user?.uid}</div>
        </div>
        <div>
          <div className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Server AI Integration</div>
          <div className="mt-1 font-medium">{capabilities.aiConfigured ? 'Configured (server-side only)' : 'Not configured'}</div>
        </div>
        <div>
          <div className="text-xs text-[#46485E] dark:text-[#B6B9D1]">Server GitHub Token</div>
          <div className="mt-1 font-medium">{capabilities.githubTokenConfigured ? 'Configured (server-side only)' : 'Public read-only API mode'}</div>
        </div>
      </div>
    </SettingsShell>
  );
}
