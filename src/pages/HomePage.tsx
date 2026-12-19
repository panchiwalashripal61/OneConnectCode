import React, { useEffect } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { CONTROLS, PLANS } from '../lib/catalog';
import { updatePageMeta } from '../lib/router';
import { AppLink } from '../components/Layout';
import { WorkflowHeroDiagram } from '../components/WorkflowHeroDiagram';
import { LiveRepoInspector } from '../components/LiveRepoInspector';
import { useApp } from '../components/AppContext';

export function HomePage() {
  const { user } = useApp();

  useEffect(() => {
    updatePageMeta(
      'ShipCheck — One connection. Your development workflow.',
      'Connect your development workflow to ShipCheck and turn complex project information into evidence-backed release readiness reports.'
    );
  }, []);

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
      {/* Editorial Hero Section */}
      <section className="pt-10 pb-10 sm:pt-12 sm:pb-12">
        <div className="max-w-4xl">
          <p className="text-sm font-medium text-[#3545E8] dark:text-[#8B96FF] mb-3">
            Commit-specific release review
          </p>
          <h1
            className="font-display font-bold tracking-[-0.03em] text-[#101128] dark:text-[#FAF9F5] leading-[1.04]"
            style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.85rem)' }}
          >
            One connection.
            <br />
            Your development workflow.
          </h1>
          <p className="mt-4 font-display text-lg sm:text-xl font-medium text-[#101128] dark:text-[#FAF9F5] max-w-2xl leading-snug">
            Know what is ready, what is missing, and what needs to happen before you ship.
          </p>
          <p className="mt-3 text-sm sm:text-base text-[#46485E] dark:text-[#B6B9D1] max-w-2xl leading-relaxed">
            Connect your development workflow to ShipCheck and turn complex project information into
            clear, evidence-backed insights, actionable recommendations, and reliable launch-readiness
            reports.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
            <AppLink
              href={user ? '/projects/new' : '/auth?next=/projects/new'}
              className="h-11 px-6 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
            >
              <span>Connect your GitHub</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </AppLink>
            <AppLink
              href="/how-it-works"
              className="h-11 px-6 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] hover:border-[#101128] dark:hover:border-[#5262FF] text-[#101128] dark:text-[#FAF9F5] text-sm font-semibold inline-flex items-center justify-center whitespace-nowrap transition-colors"
            >
              Explore how it works
            </AppLink>
          </div>
        </div>

        {/* Interactive Abstract Product Flow Illustration */}
        <div className="mt-9">
          <WorkflowHeroDiagram />
        </div>
      </section>

      {/* Live Public GitHub Inspection */}
      <section className="py-12 border-t border-[#DCDAD0] dark:border-[#262947]">
        <div className="max-w-2xl mb-6">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
            Inspect a real repository right now
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#46485E] dark:text-[#B6B9D1]">
            Paste any public GitHub repository link to run a genuine read-only check against commit metadata, file structure, lockfiles, and GitHub Actions runs.
          </p>
        </div>
        <LiveRepoInspector />
      </section>

      {/* Blueprint Sample Decision Spotlight (40/40 Blocked) */}
      <section className="py-12 border-t border-[#DCDAD0] dark:border-[#262947]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 rounded-xl bg-[#3545E8] text-[#FAF9F5] p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#FAF9F5]/80">
                Sample decision · Orbit checkout · 18bc7a2
              </p>
              <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div>
                  <div className="font-display text-5xl sm:text-6xl font-bold tabular-nums leading-none">
                    40/40
                  </div>
                  <p className="mt-2 text-sm text-[#FAF9F5]/90">Checks reviewed</p>
                </div>
                <div className="sm:text-right">
                  <div className="inline-flex items-center gap-2 font-display text-3xl sm:text-4xl font-bold leading-none">
                    <X className="w-7 h-7" strokeWidth={2.75} aria-hidden="true" />
                    <span>Blocked</span>
                  </div>
                  <p className="mt-2 text-sm text-[#FAF9F5]/90">1 failed transaction check (P04)</p>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-lg bg-[#2836C9] px-4 py-3 text-sm text-[#FAF9F5]">
              <div className="font-mono text-xs text-[#FAF9F5]/85">
                P04 · Transactions · Run 42
              </div>
              <p className="mt-1 leading-snug">
                The order remained saved after payment recording failed in the simulated partial-failure checkout test.
              </p>
            </div>

            {/* 40 discrete visual tick bars representing P01–P20 and B01–B20 */}
            <div className="mt-6">
              <div
                className="grid grid-cols-[repeat(20,minmax(0,1fr))] sm:grid-cols-[repeat(40,minmax(0,1fr))] gap-1"
                aria-label="40 review checks with 39 verified and 1 failed at P04"
              >
                {CONTROLS.map((c) => {
                  const isFailed = c.id === 'P04';
                  return (
                    <span
                      key={c.id}
                      title={isFailed ? `${c.id} ${c.title}: Failed` : `${c.id} ${c.title}: Verified`}
                      className={`h-8 rounded-[2px] ${
                        isFailed
                          ? 'bg-[#101128] ring-2 ring-[#FAF9F5]'
                          : 'bg-[#FAF9F5]'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#FAF9F5]/85">
                  Isolated sample data — never touches personal projects.
                </span>
                <AppLink
                  href="/demo"
                  className="text-sm font-semibold underline underline-offset-4 hover:text-white inline-flex items-center gap-1"
                >
                  <span>Open sample review</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </AppLink>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
                Complete and still blocked
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
                A high checkbox count does not mean a release is safe. ShipCheck keeps the exact revision Blocked whenever a single required check fails or lacks verified evidence.
              </p>
              <ol className="mt-6 space-y-4">
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF] pt-1">01</span>
                  <div>
                    <div className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5]">Open the failed item</div>
                    <p className="text-xs text-[#46485E] dark:text-[#B6B9D1] mt-0.5">Inspect the exact commit, evidence run, and criterion in one view.</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF] pt-1">02</span>
                  <div>
                    <div className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5]">Fix and rerun checks</div>
                    <p className="text-xs text-[#46485E] dark:text-[#B6B9D1] mt-0.5">Resolve the transaction boundary and attach the new run to the next SHA.</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-[#3545E8] dark:text-[#8B96FF] pt-1">03</span>
                  <div>
                    <div className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5]">Export an immutable handoff</div>
                    <p className="text-xs text-[#46485E] dark:text-[#B6B9D1] mt-0.5">Download JSON or print PDF so another reviewer can decide without a meeting.</p>
                  </div>
                </li>
              </ol>
            </div>
            <div className="mt-6 pt-5 border-t border-[#DCDAD0] dark:border-[#262947]">
              <AppLink
                href="/demo"
                className="text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline inline-flex items-center gap-1"
              >
                <span>Inspect P04 in the interactive sample</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </AppLink>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Grid */}
      <section className="py-12 border-t border-[#DCDAD0] dark:border-[#262947]">
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
            Built for transparent release decisions
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#46485E] dark:text-[#B6B9D1]">
            Deterministic rules come first. AI only assists interpretation using redacted, user-consented excerpts with strict citation checks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
            <div className="font-mono text-xs text-[#3545E8] dark:text-[#8B96FF] mb-2">01. Canonical review catalog</div>
            <h3 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
              40 controls &amp; 39 launch guide prompts, mapped once
            </h3>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
              Every release candidate is evaluated across 20 Production controls (P01–P20) and 20 Backend security controls (B01–B20). Launch prompts (L01–L19) and engineering risks (R01–R20) link directly to their parent control so you record evidence once—keeping total decisions strictly at 40.
            </p>
            <AppLink href="/docs" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline">
              <span>Browse full catalog documentation</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </AppLink>
          </div>

          <div className="md:col-span-5 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
            <div className="font-mono text-xs text-[#3545E8] dark:text-[#8B96FF] mb-2">02. Exact commit binding</div>
            <h3 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
              Yesterday’s green CI never verifies today’s SHA
            </h3>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
              Workflow runs match repository, exact commit SHA, workflow name, and attempt. Superseded or unrelated runs stay separated so stale evidence never creates a false ready label.
            </p>
          </div>

          <div className="md:col-span-5 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
            <div className="font-mono text-xs text-[#3545E8] dark:text-[#8B96FF] mb-2">03. Redacted AI assistance</div>
            <h3 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
              Citations validated or rejected automatically
            </h3>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
              Preview exactly what leaves your workspace after automatic secret redaction. Every model citation is checked against authorized evidence IDs—otherwise ShipCheck displays “More evidence needed.”
            </p>
          </div>

          <div className="md:col-span-7 rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
            <div className="font-mono text-xs text-[#3545E8] dark:text-[#8B96FF] mb-2">04. Immutable reports &amp; comparisons</div>
            <h3 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">
              Coverage measured separately from readiness score
            </h3>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
              Missing evidence never silently passes. Reports display exact evidence coverage alongside weighted scores over assessed controls, with JSON download, print-friendly PDF, and revision-to-revision comparison.
            </p>
          </div>
        </div>
      </section>

      {/* Transparent Pricing Preview */}
      <section className="py-12 border-t border-[#DCDAD0] dark:border-[#262947]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5]">
              Simple, transparent allowances
            </h2>
            <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
              Start free with up to 5 analyses and 2 report downloads. Pro pricing is illustrative—checkout stays disabled until live billing is configured.
            </p>
          </div>
          <AppLink href="/pricing" className="text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF] hover:underline whitespace-nowrap">
            Compare USD &amp; INR plans →
          </AppLink>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-xl font-bold text-[#101128] dark:text-[#FAF9F5]">{plan.name}</h3>
                  {plan.isProposed && (
                    <span className="text-xs font-medium text-[#46485E] dark:text-[#B6B9D1]">Proposed pricing</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-[#46485E] dark:text-[#B6B9D1]">{plan.audience}</p>
                <div className="mt-5 font-display text-4xl font-bold tabular-nums text-[#101128] dark:text-[#FAF9F5]">
                  ${plan.priceUsdMonthly}
                  <span className="text-sm font-normal text-[#46485E] dark:text-[#B6B9D1]"> / month</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-[#46485E] dark:text-[#B6B9D1]">
                  {plan.features.slice(0, 4).map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#3545E8] dark:text-[#8B96FF] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-7">
                <AppLink
                  href={plan.id === 'free' ? '/auth?next=/welcome' : '/pricing'}
                  className={`h-11 px-5 rounded-lg text-sm font-semibold inline-flex items-center justify-center w-full sm:w-auto ${
                    plan.id === 'free'
                      ? 'bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5]'
                      : 'border border-[#DCDAD0] dark:border-[#262947] text-[#101128] dark:text-[#FAF9F5] hover:border-[#3545E8]'
                  }`}
                >
                  {plan.id === 'free' ? 'Start free review' : 'View plan details'}
                </AppLink>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
