import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Loader2, Search } from 'lucide-react';
import { CONTROLS, GUIDE_PROMPTS } from '../lib/catalog';
import { updatePageMeta } from '../lib/router';
import { AppLink, Breadcrumbs } from '../components/Layout';
import { LiveRepoInspector } from '../components/LiveRepoInspector';
import { WorkflowHeroDiagram } from '../components/WorkflowHeroDiagram';

export function ProductPage() {
  useEffect(() => {
    updatePageMeta('Product Overview — ShipCheck', 'Turn repository metadata, workflow runs, and human verification into commit-specific release decisions.');
  }, []);

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Product' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5] max-w-3xl">
        The release decision, backed by real evidence.
      </h1>
      <p className="mt-4 text-base sm:text-lg text-[#46485E] dark:text-[#B6B9D1] max-w-2xl leading-relaxed">
        Teams shipping fast across multiple tools often know that CI is green—without knowing whether duplicate payments were tested, which secrets were checked, or what changed since the last revision. ShipCheck puts those answers beside the exact commit.
      </p>

      <div className="mt-10">
        <WorkflowHeroDiagram />
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            title: 'Single source of truth',
            body: 'One review per project, commit revision, and catalog version with exactly 40 unique required controls.',
          },
          {
            title: 'No silent passes',
            body: 'Missing, pending, or stale evidence keeps the review Incomplete. Any failed required control keeps it Blocked.',
          },
          {
            title: 'Human accountability',
            body: 'AI summarizes only redacted, cited excerpts. Humans approve exclusions, accept evidence, and decide whether to ship.',
          },
        ].map((item) => (
          <div key={item.title} className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
            <h2 className="font-display text-lg font-bold text-[#101128] dark:text-[#FAF9F5]">{item.title}</h2>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <AppLink href="/demo" className="h-11 px-5 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold inline-flex items-center gap-2">
          <span>Inspect sample report</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </AppLink>
        <AppLink href="/features" className="h-11 px-5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-[#101128] dark:text-[#FAF9F5] text-sm font-semibold inline-flex items-center">
          Explore features
        </AppLink>
      </div>
    </div>
  );
}

export function FeaturesPage() {
  useEffect(() => {
    updatePageMeta('Features — ShipCheck', 'Explore the 40-control catalog, GitHub Actions binding, secret-redacted AI explanations, and immutable exports.');
  }, []);

  const features = [
    { num: '01', title: '40 production & backend controls', desc: 'Covers authentication, authorization, transactions, rate limits, secrets, migrations, monitoring, accessibility, rollback, and audit events.' },
    { num: '02', title: '39 launch & engineering guide prompts', desc: 'Searchable L01–L19 and R01–R20 prompts mapped cleanly to 23 parent controls—for instance L11, R01, and R07 all feed P08 once.' },
    { num: '03', title: 'Read-only GitHub repository inspection', desc: 'Inspects metadata, commit SHA, recursive file tree, lockfiles, and exact-SHA GitHub Actions runs without running untrusted code.' },
    { num: '04', title: 'Transparent, explainable scoring', desc: 'Calculates evidence coverage separately from weighted readiness score over assessed checks. Never treats unverified items as passing.' },
    { num: '05', title: 'Redacted AI explanations', desc: 'Consent-gated Gemini analysis on redacted excerpts only. Every returned citation is validated against authorized evidence IDs.' },
    { num: '06', title: 'JSON import & immutable exports', desc: 'Preview UTF-8 JSON imports up to 1 MB with full 40-row validation before committing. Export versioned JSON and print-ready PDF snapshots.' },
    { num: '07', title: 'Revision comparison & audit trail', desc: 'Compare two snapshots side by side to see resolved blockers, new failures, and coverage deltas alongside an append-only history log.' },
    { num: '08', title: 'Role-based workspace access', desc: 'Enforces owner, maintainer, and viewer responsibilities with isolated workspaces and last-owner protection.' },
  ];

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Features' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        Every capability grounded in real evidence
      </h1>
      <p className="mt-4 text-base text-[#46485E] dark:text-[#B6B9D1] max-w-2xl">
        No decorative scores, no fake telemetry, and no silent assumptions. Each feature helps a team document why a revision is ready or blocked.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        {features.map((f) => (
          <div key={f.num} className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
            <div className="font-mono text-xs text-[#3545E8] dark:text-[#8B96FF] mb-2">{f.num}</div>
            <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">{f.title}</h2>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  useEffect(() => {
    updatePageMeta('How It Works — ShipCheck', 'See how one connection moves a commit through evidence collection, deterministic checks, and immutable reporting.');
  }, []);

  const steps = [
    { step: '01', title: 'Connect or select a revision', desc: 'Paste a public GitHub repository link, connect your workspace, or start a manual revision review using a release tag.' },
    { step: '02', title: 'Collect read-only evidence', desc: 'ShipCheck gathers commit metadata, tree structure, lockfile presence, and exact-SHA GitHub Actions runs—labeling static discovery clearly.' },
    { step: '03', title: 'Evaluate 40 controls deterministically', desc: 'Verified and Failed decisions require traceable notes or evidence references. N/A requires a reason and owner approval.' },
    { step: '04', title: 'Review gaps with optional AI context', desc: 'Preview redacted excerpts before requesting an AI explanation. Unknown citations are rejected automatically.' },
    { step: '05', title: 'Calculate outcome & export snapshot', desc: 'Download versioned JSON or print a clean PDF report showing the final outcome, evidence coverage, limitations, and audit trail.' },
  ];

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'How it works' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        From commit to defensible decision
      </h1>
      <p className="mt-4 text-base text-[#46485E] dark:text-[#B6B9D1] max-w-2xl">
        One connection. Five transparent steps. Every score explains exactly what was measured, what passed, what failed, and what was not assessed.
      </p>

      <div className="mt-10 divide-y divide-[#DCDAD0] dark:divide-[#262947] border-y border-[#DCDAD0] dark:border-[#262947]">
        {steps.map((s) => (
          <div key={s.step} className="py-7 flex flex-col sm:flex-row gap-4 sm:gap-10">
            <div className="font-mono text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF] shrink-0 w-16">
              Step {s.step}
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">{s.title}</h2>
              <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed max-w-2xl">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">Scoring &amp; outcome rules</h2>
        <ul className="mt-4 space-y-2.5 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          <li className="flex items-start gap-2"><Check className="w-4 h-4 text-[#3545E8] shrink-0 mt-0.5" /><span><strong>Blocked:</strong> Any required control is currently marked Failed—even if 40/40 controls are reviewed.</span></li>
          <li className="flex items-start gap-2"><Check className="w-4 h-4 text-[#3545E8] shrink-0 mt-0.5" /><span><strong>Incomplete:</strong> Zero failures, but at least one control is Pending, Stale, or zero controls apply.</span></li>
          <li className="flex items-start gap-2"><Check className="w-4 h-4 text-[#3545E8] shrink-0 mt-0.5" /><span><strong>Ready for human sign-off:</strong> Every applicable control is Verified with evidence. Never auto-deploys.</span></li>
        </ul>
      </div>
    </div>
  );
}

export function IntegrationsPage() {
  useEffect(() => {
    updatePageMeta('Integrations — ShipCheck', 'GitHub live read-only inspection, local MCP companion setup, and Chrome extension scope.');
  }, []);

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Integrations' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        Integrations with honest scope
      </h1>
      <p className="mt-4 text-base text-[#46485E] dark:text-[#B6B9D1] max-w-2xl">
        We clearly label what is live today versus optional companion specifications that require local or OAuth configuration.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-[#3545E8] dark:border-[#5262FF] bg-[#FFFFFF] dark:bg-[#12142B] p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF]">Live · Read-only</div>
            <h2 className="mt-2 font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">GitHub</h2>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
              Inspect public repository metadata, commit SHAs, file trees, lockfiles, and exact-commit Actions runs directly from ShipCheck.
            </p>
          </div>
          <AppLink href="/integrations/github" className="mt-6 text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline inline-flex items-center gap-1">
            <span>Open GitHub guide</span>
            <ArrowRight className="w-4 h-4" />
          </AppLink>
        </div>

        <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-[#46485E] dark:text-[#B6B9D1]">Configuration required</div>
            <h2 className="mt-2 font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">MCP companion</h2>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
              Planned local Model Context Protocol interface exposing ShipCheck criteria and review proposals without granting write access.
            </p>
          </div>
          <AppLink href="/help#mcp" className="mt-6 text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline inline-flex items-center gap-1">
            <span>View setup guide</span>
            <ArrowRight className="w-4 h-4" />
          </AppLink>
        </div>

        <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-[#46485E] dark:text-[#B6B9D1]">Configuration required</div>
            <h2 className="mt-2 font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">Chrome extension</h2>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
              On-click prefill of the active GitHub repository tab (query and fragment stripped). No background browsing permissions requested.
            </p>
          </div>
          <AppLink href="/help#chrome" className="mt-6 text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline inline-flex items-center gap-1">
            <span>View setup guide</span>
            <ArrowRight className="w-4 h-4" />
          </AppLink>
        </div>
      </div>
    </div>
  );
}

export function GitHubIntegrationPage() {
  useEffect(() => {
    updatePageMeta('GitHub Integration — ShipCheck', 'Test live read-only GitHub repository inspection and review server token configuration requirements.');
  }, []);

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Integrations', href: '/integrations' },
          { label: 'GitHub' },
        ]}
      />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        GitHub integration
      </h1>
      <p className="mt-4 text-base text-[#46485E] dark:text-[#B6B9D1] max-w-2xl">
        Public repositories can be inspected immediately via GitHub’s REST API. For higher rate limits or authorized private repositories, configure a read-only server environment variable <code className="font-mono text-xs bg-[#F2F1EB] dark:bg-[#181B36] px-1.5 py-0.5 rounded">GITHUB_TOKEN</code>—never paste tokens into the browser.
      </p>

      <div className="mt-8">
        <LiveRepoInspector />
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
          <h2 className="font-display text-lg font-bold text-[#101128] dark:text-[#FAF9F5]">What is inspected</h2>
          <ul className="mt-3 space-y-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
            <li>• Repository metadata &amp; default branch head commit SHA</li>
            <li>• Recursive file tree (read-only, capped at 3,000 blobs)</li>
            <li>• package.json dependencies, scripts &amp; lockfile presence</li>
            <li>• .gitignore env exclusions &amp; committed secret filenames</li>
            <li>• Exact-SHA GitHub Actions workflow run conclusions</li>
          </ul>
        </div>
        <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
          <h2 className="font-display text-lg font-bold text-[#101128] dark:text-[#FAF9F5]">What is never done</h2>
          <ul className="mt-3 space-y-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
            <li>• Never executes cloned or uploaded repository code</li>
            <li>• Never writes commits, branches, or PR comments</li>
            <li>• Never requests user tokens inside frontend forms</li>
            <li>• Never marks missing evidence as passing</li>
            <li>• Never substitutes synthetic runs when rate-limited</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export function HelpPage() {
  useEffect(() => {
    updatePageMeta('Help & Setup — ShipCheck', 'Manual review walkthrough and setup guides for GitHub, MCP companion, and Chrome extension.');
  }, []);

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Help & setup' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        Help and setup
      </h1>

      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { label: 'Manual walkthrough', href: '#manual' },
          { label: 'GitHub', href: '#github' },
          { label: 'MCP', href: '#mcp' },
          { label: 'Chrome extension', href: '#chrome' },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="h-9 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm font-medium text-[#101128] dark:text-[#FAF9F5] inline-flex items-center hover:border-[#3545E8]"
          >
            {item.label}
          </a>
        ))}
      </div>

      <section id="manual" className="mt-10 pt-8 border-t border-[#DCDAD0] dark:border-[#262947]">
        <h2 className="font-display text-2xl font-bold text-[#101128] dark:text-[#FAF9F5]">
          Three-step manual walkthrough
        </h2>
        <ol className="mt-4 space-y-3 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
          <li><strong>1. Create a workspace and project:</strong> Choose Manual mode if you prefer not to connect GitHub right away.</li>
          <li><strong>2. Record evidence per control:</strong> Every Verified or Failed decision requires a note or traceable reference; N/A requires a reason and owner approval.</li>
          <li><strong>3. Export the immutable snapshot:</strong> Generate JSON or print PDF once your review captures the exact revision state.</li>
        </ol>
      </section>

      <section id="github" className="mt-10 pt-8 border-t border-[#DCDAD0] dark:border-[#262947]">
        <h2 className="font-display text-2xl font-bold text-[#101128] dark:text-[#FAF9F5]">GitHub setup</h2>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          <strong>Prerequisites:</strong> Public repository URL (<code className="font-mono text-xs">owner/repo</code>) or server-side <code className="font-mono text-xs">GITHUB_TOKEN</code> for higher limits and private repos.
        </p>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          <strong>Fallback:</strong> If GitHub rate-limits or revokes access, historical snapshots remain readable and manual review continues without interruption.
        </p>
      </section>

      <section id="mcp" className="mt-10 pt-8 border-t border-[#DCDAD0] dark:border-[#262947]">
        <h2 className="font-display text-2xl font-bold text-[#101128] dark:text-[#FAF9F5]">MCP companion setup</h2>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          When running a local MCP client against the ShipCheck criteria catalog, point your client configuration to your local ShipCheck catalog path placeholder without embedding secrets:
        </p>
        <pre className="mt-4 p-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#F2F1EB] dark:bg-[#12142B] font-mono text-xs overflow-x-auto text-[#101128] dark:text-[#FAF9F5]">
{`npx shipcheck-mcp --catalog <PATH_TO_CATALOG_JSON> --mode read-only`}
        </pre>
        <p className="mt-2 text-xs text-[#46485E] dark:text-[#B6B9D1]">
          Disconnect anytime by removing the MCP entry from your client config. No private workspace data is readable without an explicitly authorized scope.
        </p>
      </section>

      <section id="chrome" className="mt-10 pt-8 border-t border-[#DCDAD0] dark:border-[#262947]">
        <h2 className="font-display text-2xl font-bold text-[#101128] dark:text-[#FAF9F5]">Chrome extension setup</h2>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          The planned companion popup only reads the active GitHub tab when explicitly clicked, strips query strings and fragments, and opens ShipCheck’s inspection form. It requests zero background browsing permissions.
        </p>
      </section>
    </div>
  );
}

export function DocsPage() {
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<'all' | 'production' | 'backend'>('all');

  useEffect(() => {
    updatePageMeta('Documentation — ShipCheck', 'Complete reference for the 40 ShipCheck controls, 39 guide prompts, and environment variables.');
  }, []);

  const filteredControls = CONTROLS.filter((c) => {
    if (domainFilter !== 'all' && c.domain !== domainFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.id.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.criterion.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Documentation' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        ShipCheck documentation
      </h1>
      <p className="mt-3 text-base text-[#46485E] dark:text-[#B6B9D1] max-w-2xl">
        Canonical catalog version 1.2: 20 Production controls (P01–P20), 20 Backend security controls (B01–B20), and 39 mapped guide prompts ({GUIDE_PROMPTS.length} total).
      </p>

      <div className="mt-8 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#46485E] absolute left-3.5 top-3.5" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter controls by ID, title, or criterion…"
            aria-label="Filter controls"
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm text-[#101128] dark:text-[#FAF9F5]"
          />
        </div>
        <div className="inline-flex p-1 rounded-lg bg-[#F2F1EB] dark:bg-[#181B36] border border-[#DCDAD0] dark:border-[#262947] self-start">
          {(['all', 'production', 'backend'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDomainFilter(d)}
              className={`h-9 px-3 rounded-md text-xs font-semibold capitalize ${
                domainFilter === d
                  ? 'bg-[#FFFFFF] dark:bg-[#12142B] text-[#101128] dark:text-[#FAF9F5]'
                  : 'text-[#46485E] dark:text-[#B6B9D1]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] divide-y divide-[#DCDAD0] dark:divide-[#262947]">
        {filteredControls.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#46485E] dark:text-[#B6B9D1]">
            No controls match “{search}”.{' '}
            <button type="button" onClick={() => { setSearch(''); setDomainFilter('all'); }} className="text-[#3545E8] dark:text-[#8B96FF] font-semibold hover:underline">
              Clear filters
            </button>
          </div>
        ) : (
          filteredControls.map((c) => (
            <div key={c.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF]">{c.id}</span>
                  <span className="font-semibold text-sm text-[#101128] dark:text-[#FAF9F5]">{c.title}</span>
                  <span className="text-xs text-[#46485E] dark:text-[#B6B9D1]">· {c.category}</span>
                </div>
                <p className="mt-1 text-sm text-[#46485E] dark:text-[#B6B9D1]">{c.criterion}</p>
                {c.promptIds.length > 0 && (
                  <p className="mt-1.5 font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
                    Mapped prompts: {c.promptIds.join(', ')}
                  </p>
                )}
              </div>
              <span className="font-mono text-xs text-[#46485E] dark:text-[#B6B9D1] shrink-0">
                Weight {c.weight.toFixed(1)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AboutPage() {
  useEffect(() => {
    updatePageMeta('About — ShipCheck', 'Why ShipCheck exists: helping independent developers and small teams make honest, evidence-backed release decisions.');
  }, []);

  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'About' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        Built for teams who want evidence before shipping
      </h1>
      <div className="mt-6 space-y-5 text-base text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
        <p>
          ShipCheck exists because modern AI-assisted development accelerates code output faster than teams can verify release safety. Green CI alone rarely answers whether transactions roll back cleanly, whether permissions isolate tenants, or whether secrets stay strictly server-side.
        </p>
        <p>
          Our product principles are simple: real connections, deterministic rules before AI interpretation, zero fabricated scores, and immutable reports that preserve both verified evidence and unresolved limitations.
        </p>
        <p>
          The 40-control catalog pairs 20 production readiness checks with 20 backend security controls, giving indie founders and small teams a repeatable structure for every release candidate.
        </p>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [query, setQuery] = useState('');
  const faqs = [
    { q: 'Does ShipCheck execute code from my repository?', a: 'No. All GitHub inspections are strictly read-only against metadata, file trees, lockfiles, and workflow runs. Arbitrary repository code is never executed.' },
    { q: 'Does a 40/40 completed review mean it is safe to deploy?', a: 'Not automatically. If even one required control is marked Failed, the outcome stays Blocked. Only when every applicable control is Verified does it read "Ready for human sign-off," and ShipCheck never auto-deploys.' },
    { q: 'How are readiness scores and evidence coverage calculated?', a: 'Readiness score is weighted strictly across assessed (Verified or Failed) controls—missing evidence never silently passes. Evidence coverage is reported separately as a percentage of applicable controls with traceable evidence.' },
    { q: 'Are my API keys or secrets sent to AI models?', a: 'No. Before any optional Gemini explanation runs, ShipCheck redacts keys, tokens, JWTs, database URLs, and email addresses, displays a consent preview of the exact redacted excerpts, and validates every returned citation.' },
    { q: 'What happens to my data if I reach the Free limit?', a: 'Reading and exporting your existing reviews always remains available. Only creating new analyses beyond the allowance is gated.' },
    { q: 'Is Pro billing live right now?', a: 'No. Pro pricing ($12/mo or ₹999/mo illustrative) is currently proposed pilot pricing. Checkout remains disabled until live payment verification is configured.' },
  ];

  useEffect(() => {
    updatePageMeta('FAQ — ShipCheck', 'Answers to common questions about security, scoring, GitHub permissions, AI redaction, and limits.');
  }, []);

  const filtered = faqs.filter((f) => {
    if (!query.trim()) return true;
    const t = query.toLowerCase();
    return f.q.toLowerCase().includes(t) || f.a.toLowerCase().includes(t);
  });

  return (
    <div className="max-w-[840px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'FAQ' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        Frequently asked questions
      </h1>
      <div className="mt-6 relative">
        <Search className="w-4 h-4 text-[#46485E] absolute left-3.5 top-3.5" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions…"
          aria-label="Search FAQ"
          className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-sm"
        />
      </div>

      <div className="mt-8 divide-y divide-[#DCDAD0] dark:divide-[#262947] border-y border-[#DCDAD0] dark:border-[#262947]">
        {filtered.map((item) => (
          <details key={item.q} className="py-5 group">
            <summary className="cursor-pointer font-display text-lg font-semibold text-[#101128] dark:text-[#FAF9F5] list-none flex items-center justify-between gap-4">
              <span>{item.q}</span>
              <span className="text-[#3545E8] dark:text-[#8B96FF] text-xl leading-none group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="mt-3 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<'general' | 'github' | 'pricing' | 'security' | 'pilot'>('general');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ referenceId: string; deliveredViaEmail: boolean; message?: string } | null>(null);

  useEffect(() => {
    updatePageMeta('Contact — ShipCheck', 'Reach the ShipCheck team about pilot access, security questions, or GitHub integrations.');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit message.');
        return;
      }
      setResult(data);
    } catch {
      setError('Network error while submitting form.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[700px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        Contact ShipCheck
      </h1>
      <p className="mt-3 text-base text-[#46485E] dark:text-[#B6B9D1]">
        Questions about pilot access, security architecture, or GitHub setup? Send a note below.
      </p>

      {result ? (
        <div className="mt-8 rounded-xl border border-[#3545E8] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
            {result.deliveredViaEmail ? 'Message delivered' : 'Submission validated'}
          </h2>
          <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
            Reference ID: <span className="font-mono font-semibold text-[#101128] dark:text-[#FAF9F5]">{result.referenceId}</span>
          </p>
          {result.message && <p className="mt-3 text-sm text-[#46485E] dark:text-[#B6B9D1]">{result.message}</p>}
          <button
            type="button"
            onClick={() => { setResult(null); setMessage(''); }}
            className="mt-6 h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-5 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
          <div>
            <label htmlFor="contact-name" className="block text-sm font-semibold mb-1.5">Name</label>
            <input id="contact-name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-11 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm" />
          </div>
          <div>
            <label htmlFor="contact-email" className="block text-sm font-semibold mb-1.5">Email</label>
            <input id="contact-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-11 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm" />
          </div>
          <div>
            <label htmlFor="contact-topic" className="block text-sm font-semibold mb-1.5">Topic</label>
            <select id="contact-topic" value={topic} onChange={(e) => setTopic(e.target.value as typeof topic)} className="w-full h-11 px-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm">
              <option value="general">General inquiry</option>
              <option value="pilot">Pilot access</option>
              <option value="github">GitHub integration</option>
              <option value="pricing">Pricing &amp; plans</option>
              <option value="security">Security report</option>
            </select>
          </div>
          <div>
            <label htmlFor="contact-msg" className="block text-sm font-semibold mb-1.5">Message</label>
            <textarea id="contact-msg" required minLength={10} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full p-3.5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] text-sm" />
          </div>
          {error && <p role="alert" className="text-sm text-[#B91C1C] dark:text-[#FCA5A5]">{error}</p>}
          <button type="submit" disabled={submitting} className="h-11 px-6 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60">
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Submit inquiry</span>
          </button>
        </form>
      )}
    </div>
  );
}

export function SecurityPage() {
  useEffect(() => {
    updatePageMeta('Security — ShipCheck', 'Read-only analysis boundary, owner-isolated Firestore rules, secret redaction, and prompt-injection safeguards.');
  }, []);

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Security' }]} />
      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
        Security architecture
      </h1>
      <div className="mt-8 space-y-6 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
        <section className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">Read-only repository boundary</h2>
          <p className="mt-2">ShipCheck fetches only authorized metadata, file trees, selected config files, and exact-SHA workflow runs from GitHub’s official API. Untrusted repository code is never executed on ShipCheck servers.</p>
        </section>
        <section className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">Secret redaction &amp; AI isolation</h2>
          <p className="mt-2">Server-side redaction masks Google/API keys, GitHub tokens, JWTs, database URIs, and emails before constructing any AI prompt. Repository content is enclosed as inert untrusted data with zero execution tools, and every returned citation is validated against authorized evidence IDs.</p>
        </section>
        <section className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">Workspace isolation</h2>
          <p className="mt-2">Firestore security rules enforce strict owner-level isolation across profiles, workspaces, projects, and release reviews. Users cannot read or mutate another account’s private records or self-upgrade billing plan entitlements.</p>
        </section>
        <section className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6">
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">Server-side API credentials</h2>
          <p className="mt-2">All AI API keys, optional GitHub tokens, and email provider credentials reside strictly in server environment variables and are never shipped to browser bundles or exported reports.</p>
        </section>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  useEffect(() => {
    updatePageMeta('Privacy Notice — ShipCheck', 'Dated privacy notice covering data collection, processors, retention, AI sharing, and account deletion.');
  }, []);

  return (
    <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Privacy notice' }]} />
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#101128] dark:text-[#FAF9F5]">Privacy notice</h1>
      <p className="mt-2 text-xs font-mono text-[#46485E] dark:text-[#B6B9D1]">Effective date: December 19, 2026</p>

      <div className="mt-6 flex flex-wrap gap-3 text-xs text-[#3545E8] dark:text-[#8B96FF]">
        <a href="#collection" className="hover:underline">Collection</a>
        <a href="#processors" className="hover:underline">Processors</a>
        <a href="#ai" className="hover:underline">AI sharing</a>
        <a href="#retention" className="hover:underline">Retention &amp; deletion</a>
      </div>

      <div className="mt-8 space-y-8 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
        <section id="collection">
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">1. Data we collect</h2>
          <p className="mt-2">When you sign in, ShipCheck stores your authentication email, display name, workspace configuration, project metadata, and release review decisions/evidence notes inside Firestore. Isolated sample reviews stay strictly in browser memory.</p>
        </section>
        <section id="processors">
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">2. Sub-processors</h2>
          <p className="mt-2">Authentication and storage use Google Firebase. Optional repository lookups contact GitHub’s REST API. Optional AI explanations invoke the Gemini API server-side with stateless storage (<code className="font-mono text-xs">store: false</code>).</p>
        </section>
        <section id="ai">
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">3. AI data sharing</h2>
          <p className="mt-2">AI explanations run only when you explicitly consent to send redacted excerpts for a specific control. ShipCheck previews what leaves your workspace and never sends full repositories automatically.</p>
        </section>
        <section id="retention">
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">4. Retention and account deletion</h2>
          <p className="mt-2">Accepted review evidence persists while your workspace is active. You can permanently remove your profile, workspaces, projects, and reviews from <AppLink href="/settings/account" className="text-[#3545E8] dark:text-[#8B96FF] hover:underline">Account settings</AppLink>.</p>
        </section>
      </div>
    </div>
  );
}

export function TermsPage() {
  useEffect(() => {
    updatePageMeta('Terms of Service — ShipCheck', 'Service scope, usage limits, illustrative billing terms, and disclaimer.');
  }, []);

  return (
    <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-12">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Terms of service' }]} />
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#101128] dark:text-[#FAF9F5]">Terms of service</h1>
      <p className="mt-2 text-xs font-mono text-[#46485E] dark:text-[#B6B9D1]">Effective date: December 19, 2026</p>

      <div className="mt-8 space-y-6 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
        <section>
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">1. Scope of service</h2>
          <p className="mt-2">ShipCheck provides structured release review checklists, read-only GitHub evidence retrieval, and exportable reports. It does not guarantee application security, production reliability, regulatory compliance, or commercial success.</p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">2. Usage limits &amp; billing</h2>
          <p className="mt-2">Free accounts include 1 active project, up to 5 analyses, and up to 2 report downloads. Proposed Pro pricing ($12/mo or ₹999/mo illustrative) is disabled for checkout until live billing is launched. No user is charged automatically.</p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">3. Acceptable use</h2>
          <p className="mt-2">Inspect only repositories you own or are authorized to evaluate. Do not attempt to bypass rate limits, scrape private accounts, or inject malicious payloads into imported JSON files.</p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">4. Contact</h2>
          <p className="mt-2">Questions about these terms can be submitted via the <AppLink href="/contact" className="text-[#3545E8] dark:text-[#8B96FF] hover:underline">Contact page</AppLink>.</p>
        </section>
      </div>
    </div>
  );
}

export function NotFoundPage({ path }: { path: string }) {
  useEffect(() => {
    updatePageMeta('Page not found — ShipCheck', 'The requested page does not exist.');
  }, []);

  return (
    <div className="max-w-[600px] mx-auto px-4 sm:px-6 py-24 text-center">
      <p className="font-mono text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF]">404</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#101128] dark:text-[#FAF9F5]">
        Page not found
      </h1>
      <p className="mt-3 text-sm text-[#46485E] dark:text-[#B6B9D1]">
        We couldn’t find <code className="font-mono text-xs">{path}</code>. No private project details are exposed on unknown routes.
      </p>
      <div className="mt-8 flex items-center justify-center gap-3">
        <AppLink href="/" className="h-11 px-5 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold inline-flex items-center">
          Return home
        </AppLink>
        <AppLink href="/demo" className="h-11 px-5 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold inline-flex items-center">
          Open sample report
        </AppLink>
      </div>
    </div>
  );
}
