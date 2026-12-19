import React, { useState } from 'react';
import { ArrowRight, FileCheck2, GitBranch, Layers, ShieldCheck, ClipboardList } from 'lucide-react';

const STAGES = [
  {
    id: 'repo',
    step: '01',
    title: 'Connected repository',
    summary: 'Exact commit SHA, branch metadata, file tree, lockfiles, and workflow runs pulled read-only.',
    detail: 'Only authorized metadata and selected files are inspected. ShipCheck never runs arbitrary repository code or writes back to your repo.',
    icon: GitBranch,
  },
  {
    id: 'intel',
    step: '02',
    title: 'Project intelligence',
    summary: 'Normalized stack profile, CI run binding, and 40 canonical release controls mapped once.',
    detail: 'All 39 launch and engineering guide prompts map cleanly to 23 parent controls so total release decisions stay at exactly 40.',
    icon: Layers,
  },
  {
    id: 'engine',
    step: '03',
    title: 'Analysis engine',
    summary: 'Deterministic rules run first. Missing evidence stays Pending instead of passing silently.',
    detail: 'Secret redaction strips keys, tokens, and emails before any optional AI explanation runs, with zero prompt-injection execution tools.',
    icon: ShieldCheck,
  },
  {
    id: 'findings',
    step: '04',
    title: 'Evidence-backed findings',
    summary: 'Every check separates static file detection from executed workflow results and human notes.',
    detail: 'Any required failed check keeps the outcome Blocked—even when 40/40 checks have been reviewed.',
    icon: FileCheck2,
  },
  {
    id: 'report',
    step: '05',
    title: 'Actionable report',
    summary: 'Immutable JSON export and print-ready PDF preserving scores, coverage, and limitations.',
    detail: 'Share a clear handoff with reviewers or compare two revisions to verify resolved blockers and newly detected issues.',
    icon: ClipboardList,
  },
];

export function WorkflowHeroDiagram() {
  const [activeId, setActiveId] = useState<string>('findings');
  const activeStage = STAGES.find((s) => s.id === activeId) ?? STAGES[3];

  return (
    <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-[#DCDAD0] dark:border-[#262947]">
        <span className="text-xs font-medium text-[#46485E] dark:text-[#B6B9D1]">
          Illustrative workflow diagram — not a live repository connection
        </span>
        <span className="font-mono text-xs text-[#46485E] dark:text-[#B6B9D1]">
          Catalog 1.2 · 40 controls
        </span>
      </div>

      {/* Connected SVG pipeline indicator */}
      <div className="relative mt-6">
        <svg
          className="hidden lg:block absolute top-8 left-8 right-8 w-[calc(100%-4rem)] h-4 pointer-events-none"
          viewBox="0 0 1000 16"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line
            x1="0"
            y1="8"
            x2="1000"
            y2="8"
            stroke="#DCDAD0"
            strokeWidth="1.5"
            className="dark:stroke-[#262947]"
          />
          <line
            x1="0"
            y1="8"
            x2="1000"
            y2="8"
            stroke="#3545E8"
            strokeWidth="2"
            className="flow-line-animated"
          />
        </svg>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 relative z-10">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const selected = stage.id === activeId;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveId(stage.id)}
                className={`text-left p-4 rounded-lg border transition-colors ${
                  selected
                    ? 'border-[#3545E8] bg-[#FAF9F5] dark:bg-[#181B36]'
                    : 'border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] hover:border-[#101128] dark:hover:border-[#5262FF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-md ${
                      selected
                        ? 'bg-[#3545E8] text-[#FAF9F5]'
                        : 'bg-[#F2F1EB] dark:bg-[#181B36] text-[#101128] dark:text-[#FAF9F5]'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#46485E] dark:text-[#B6B9D1]">
                    {stage.step}
                  </span>
                </div>
                <div className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] flex items-center gap-1">
                  <span>{stage.title}</span>
                  {idx < STAGES.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 lg:hidden text-[#46485E] shrink-0" aria-hidden="true" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected stage detail */}
      <div className="mt-6 pt-5 border-t border-[#DCDAD0] dark:border-[#262947] flex flex-col sm:flex-row sm:items-baseline justify-between gap-4">
        <div className="max-w-2xl">
          <div className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5]">
            {activeStage.step}. {activeStage.title}
          </div>
          <p className="mt-1 text-sm text-[#46485E] dark:text-[#B6B9D1]">{activeStage.summary}</p>
        </div>
        <p className="text-xs text-[#46485E] dark:text-[#B6B9D1] sm:max-w-xs">{activeStage.detail}</p>
      </div>
    </div>
  );
}
