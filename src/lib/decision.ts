import { CATALOG_VERSION, CONTROL_BY_ID, CONTROLS, GUIDE_PROMPTS, METHODOLOGY_VERSION } from './catalog';
import type {
  ActivityEvent,
  AiCitation,
  AiExplanationResult,
  CategoryScore,
  CheckDecision,
  CheckStatus,
  ReviewDiffResult,
  ReviewOutcome,
  ReviewSnapshot,
  ReviewSummary,
} from './types';

export const MAX_IMPORT_BYTES = 1024 * 1024; // 1 MB UTF-8

/**
 * Deterministic ShipCheck outcome engine (F07):
 * - All 40 controls start required.
 * - Approved N/A excludes that check.
 * - Any current required Failed check yields "Blocked" (even at 40/40 reviewed).
 * - Otherwise any Pending, Stale, or 0 applicable checks yields "Incomplete".
 * - Only all applicable checks Verified yields "Ready for human sign-off".
 *
 * Readiness score is strictly computed over assessed (verified + failed) applicable checks.
 * Missing/pending evidence NEVER silently counts as passing.
 */
export function calculateReviewSummary(checks: Record<string, CheckDecision>): ReviewSummary {
  let verifiedCount = 0;
  let failedCount = 0;
  let pendingCount = 0;
  let staleCount = 0;
  let naCount = 0;
  let assessedWithEvidenceCount = 0;
  let weightedPassed = 0;
  let weightedAssessed = 0;

  const categoryBuckets = new Map<
    string,
    { total: number; verified: number; failed: number; pending: number; na: number; weightedPassed: number; weightedAssessed: number }
  >();

  for (const control of CONTROLS) {
    const decision = checks[control.id];
    const status: CheckStatus = decision?.status ?? 'pending';
    const stale = Boolean(decision?.stale);
    const hasEvidence = Boolean(decision && (decision.evidence.length > 0 || decision.note.trim().length > 0));
    const approvedNa = status === 'not_applicable' && Boolean(decision?.naApprovedByOwner);

    if (!categoryBuckets.has(control.category)) {
      categoryBuckets.set(control.category, {
        total: 0,
        verified: 0,
        failed: 0,
        pending: 0,
        na: 0,
        weightedPassed: 0,
        weightedAssessed: 0,
      });
    }
    const bucket = categoryBuckets.get(control.category)!;
    bucket.total += 1;

    if (hasEvidence && !approvedNa) {
      assessedWithEvidenceCount += 1;
    }

    if (approvedNa) {
      naCount += 1;
      bucket.na += 1;
      continue;
    }

    if (stale) {
      staleCount += 1;
    }

    if (status === 'verified' && !stale) {
      verifiedCount += 1;
      bucket.verified += 1;
      weightedPassed += control.weight;
      weightedAssessed += control.weight;
      bucket.weightedPassed += control.weight;
      bucket.weightedAssessed += control.weight;
    } else if (status === 'failed') {
      failedCount += 1;
      bucket.failed += 1;
      weightedAssessed += control.weight;
      bucket.weightedAssessed += control.weight;
    } else {
      pendingCount += 1;
      bucket.pending += 1;
    }
  }

  const totalChecks = CONTROLS.length;
  const applicableChecks = totalChecks - naCount;
  const reviewedChecks = totalChecks - Object.values(checks).filter((c) => {
    const status = c?.status ?? 'pending';
    if (status === 'pending') return true;
    if (status === 'not_applicable' && !c.naApprovedByOwner) return true;
    return false;
  }).length;

  let outcome: ReviewOutcome;
  if (failedCount > 0) {
    outcome = 'Blocked';
  } else if (applicableChecks === 0 || pendingCount > 0 || staleCount > 0) {
    outcome = 'Incomplete';
  } else {
    outcome = 'Ready for human sign-off';
  }

  const evidenceCoveragePct =
    applicableChecks > 0
      ? Math.round((Math.min(assessedWithEvidenceCount, applicableChecks) / applicableChecks) * 100)
      : 0;

  const readinessScore =
    weightedAssessed > 0
      ? Math.round((weightedPassed / weightedAssessed) * 100)
      : null;

  const categoryScores: CategoryScore[] = Array.from(categoryBuckets.entries()).map(
    ([category, b]) => ({
      category,
      total: b.total,
      verified: b.verified,
      failed: b.failed,
      pending: b.pending,
      na: b.na,
      assessed: b.verified + b.failed,
      score: b.weightedAssessed > 0 ? Math.round((b.weightedPassed / b.weightedAssessed) * 100) : null,
    })
  );

  return {
    totalChecks,
    applicableChecks,
    reviewedChecks: Math.min(reviewedChecks, totalChecks),
    verifiedCount,
    failedCount,
    pendingCount,
    staleCount,
    naCount,
    outcome,
    assessedWithEvidenceCount: Math.min(assessedWithEvidenceCount, applicableChecks),
    evidenceCoveragePct,
    readinessScore,
    categoryScores,
  };
}

/**
 * Validates a human decision update per F06.
 */
export function validateDecisionUpdate(input: {
  status: CheckStatus;
  note: string;
  evidenceCount: number;
  naReason?: string;
  naApprovedByOwner?: boolean;
}): { valid: boolean; error?: string } {
  const trimmedNote = input.note.trim();
  if (input.status === 'verified' || input.status === 'failed') {
    if (trimmedNote.length < 3 && input.evidenceCount === 0) {
      return {
        valid: false,
        error: 'Verified and Failed decisions require a short note or at least one traceable evidence reference.',
      };
    }
  }
  if (input.status === 'not_applicable') {
    if (!input.naReason || input.naReason.trim().length < 8) {
      return {
        valid: false,
        error: 'Excluding a control as N/A requires a written reason (at least 8 characters).',
      };
    }
    if (!input.naApprovedByOwner) {
      return {
        valid: false,
        error: 'An owner must approve excluding a required control as N/A.',
      };
    }
  }
  return { valid: true };
}

/**
 * Strict GitHub repository parser & SSRF guard (F11).
 * Accepts:
 *   - "owner/repo"
 *   - "https://github.com/owner/repo"
 *   - "https://github.com/owner/repo/tree/main"
 * Strips queries, fragments, and trailing .git.
 * Rejects any non-github.com host, invalid characters, or embedded credentials.
 */
export function parseAndNormalizeGitHubUrl(raw: string):
  | { ok: true; owner: string; repo: string; fullName: string; canonicalUrl: string }
  | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a GitHub repository URL or owner/repo.' };
  }
  if (trimmed.length > 260) {
    return { ok: false, error: 'Repository URL is too long.' };
  }

  // Shorthand owner/repo
  const shorthandMatch = trimmed.match(/^([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38}))\/([a-zA-Z0-9._-]{1,100})$/);
  if (shorthandMatch) {
    const owner = shorthandMatch[1];
    const repo = shorthandMatch[2].replace(/\.git$/i, '');
    if (!repo || repo === '.' || repo === '..') {
      return { ok: false, error: 'Invalid repository name.' };
    }
    return {
      ok: true,
      owner,
      repo,
      fullName: `${owner}/${repo}`,
      canonicalUrl: `https://github.com/${owner}/${repo}`,
    };
  }

  let parsed: URL;
  try {
    const withScheme = /^github\.com\//i.test(trimmed) ? `https://${trimmed}` : trimmed;
    parsed = new URL(withScheme);
  } catch {
    return {
      ok: false,
      error: 'Enter a valid github.com/owner/repo link or owner/repo shorthand.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only https://github.com repository links are supported.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Do not include credentials or tokens in the repository URL.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') {
    return {
      ok: false,
      error: `Only github.com repositories are supported. "${host}" was rejected.`,
    };
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length < 2) {
    return {
      ok: false,
      error: 'Link must include both owner and repository name (github.com/owner/repo).',
    };
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(owner)) {
    return { ok: false, error: 'Invalid GitHub owner or organization name.' };
  }
  if (!/^[a-zA-Z0-9._-]{1,100}$/.test(repo) || repo === '.' || repo === '..') {
    return { ok: false, error: 'Invalid GitHub repository name.' };
  }

  return {
    ok: true,
    owner,
    repo,
    fullName: `${owner}/${repo}`,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}

/**
 * Redacts common secret formats, tokens, keys, emails, and private credentials
 * before data leaves a workspace for AI analysis or exported reports.
 */
export function redactSecrets(input: string): { redacted: string; redactionCount: number } {
  let count = 0;
  let out = input;

  const patterns: Array<{ regex: RegExp; replacement: string }> = [
    { regex: /AIza[0-9A-Za-z_-]{25,}/g, replacement: '[REDACTED_GOOGLE_KEY]' },
    { regex: /sk-[0-9A-Za-z_-]{16,}/g, replacement: '[REDACTED_API_KEY]' },
    { regex: /gh[pousr]_[0-9A-Za-z]{20,}/g, replacement: '[REDACTED_GITHUB_TOKEN]' },
    { regex: /github_pat_[0-9A-Za-z_]{20,}/g, replacement: '[REDACTED_GITHUB_PAT]' },
    { regex: /AKIA[0-9A-Z]{16}/g, replacement: '[REDACTED_AWS_KEY]' },
    { regex: /eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/g, replacement: '[REDACTED_JWT]' },
    { regex: /(Bearer\s+)[A-Za-z0-9._~+/=-]{16,}/gi, replacement: '$1[REDACTED_TOKEN]' },
    { regex: /(postgres(?:ql)?|mysql|mongodb(?:\+srv)?):\/\/[^\s"'<>]+/gi, replacement: '[REDACTED_DB_URL]' },
    { regex: /([A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PRIVATE_KEY|API_KEY)[A-Z0-9_]*\s*[:=]\s*)["']?[^"'\s\n]+["']?/gi, replacement: '$1[REDACTED]' },
    { regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, replacement: '[REDACTED_EMAIL]' },
  ];

  for (const { regex, replacement } of patterns) {
    out = out.replace(regex, (...args) => {
      count += 1;
      if (replacement.includes('$1') && typeof args[1] === 'string') {
        return replacement.replace('$1', args[1]);
      }
      return replacement;
    });
  }

  return { redacted: out, redactionCount: count };
}

/**
 * Validates AI citations strictly against the authorized evidence IDs (F14).
 * Invented/unknown citations are dropped. If zero valid citations remain,
 * status becomes "more_evidence_needed".
 */
export function validateAiCitations(
  raw: {
    observation: string;
    impact: string;
    nextStep: string;
    citationIds: string[];
  },
  allowedEvidence: Array<{ id: string; label: string }>,
  model: string,
  redactedExcerptCount: number
): AiExplanationResult {
  const allowedMap = new Map(allowedEvidence.map((e) => [e.id, e.label]));
  const validCitations: AiCitation[] = [];
  const rejectedCitationIds: string[] = [];
  const seen = new Set<string>();

  for (const id of raw.citationIds) {
    const cleanId = id.trim();
    if (!cleanId || seen.has(cleanId)) continue;
    seen.add(cleanId);
    if (allowedMap.has(cleanId)) {
      validCitations.push({ evidenceId: cleanId, label: allowedMap.get(cleanId)! });
    } else {
      rejectedCitationIds.push(cleanId);
    }
  }

  if (validCitations.length === 0) {
    return {
      status: 'more_evidence_needed',
      observation: 'More evidence needed.',
      impact: 'No authorized evidence citations could be verified for this explanation.',
      nextStep: 'Attach verifiable workflow run results, test logs, or file references to this check, then retry.',
      citations: [],
      rejectedCitationIds,
      model,
      generatedAt: new Date().toISOString(),
      redactedExcerptCount,
    };
  }

  return {
    status: 'supported',
    observation: raw.observation.trim(),
    impact: raw.impact.trim(),
    nextStep: raw.nextStep.trim(),
    citations: validCitations,
    rejectedCitationIds,
    model,
    generatedAt: new Date().toISOString(),
    redactedExcerptCount,
  };
}

export interface ParsedImportRow {
  controlId: string;
  domain: 'production' | 'backend';
  title: string;
  importedStatus: CheckStatus;
  note: string;
}

/**
 * Validates imported legacy/exported UTF-8 JSON up to 1 MB (F05).
 * Matches exact 40 catalog IDs, rejects duplicates or missing items without partial writes.
 */
export function validateImportJson(rawText: string):
  | { ok: true; projectName?: string; revision?: string; rows: ParsedImportRow[] }
  | { ok: false; error: string } {
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength === 0) {
    return { ok: false, error: 'Selected file is empty.' };
  }
  if (byteLength > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'File exceeds the 1 MB UTF-8 JSON limit.' };
  }

  let data: unknown;
  try {
    data = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File is not valid UTF-8 JSON.' };
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'JSON root must be an object containing a "checks" map or array.' };
  }

  const obj = data as Record<string, unknown>;
  const rawChecks = obj.checks;
  const entries: Array<{ controlId: string; status: unknown; note: unknown }> = [];

  if (Array.isArray(rawChecks)) {
    for (const item of rawChecks) {
      if (!item || typeof item !== 'object') {
        return { ok: false, error: 'Each check entry must be an object.' };
      }
      const r = item as Record<string, unknown>;
      const id = String(r.controlId ?? r.id ?? '').trim();
      entries.push({ controlId: id, status: r.status, note: r.note });
    }
  } else if (rawChecks && typeof rawChecks === 'object') {
    for (const [key, val] of Object.entries(rawChecks as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') {
        return { ok: false, error: `Check entry "${key}" must be an object.` };
      }
      const r = val as Record<string, unknown>;
      entries.push({ controlId: key.trim(), status: r.status, note: r.note });
    }
  } else {
    return { ok: false, error: 'Missing "checks" object or array in JSON.' };
  }

  const seen = new Set<string>();
  const duplicates: string[] = [];
  const unknown: string[] = [];
  const validRows: ParsedImportRow[] = [];

  const allowedStatuses = new Set<CheckStatus>(['pending', 'verified', 'failed', 'not_applicable']);

  for (const entry of entries) {
    if (!CONTROL_BY_ID[entry.controlId]) {
      unknown.push(entry.controlId || '(empty)');
      continue;
    }
    if (seen.has(entry.controlId)) {
      duplicates.push(entry.controlId);
      continue;
    }
    seen.add(entry.controlId);

    const statusStr = String(entry.status ?? 'pending').toLowerCase() as CheckStatus;
    const importedStatus: CheckStatus = allowedStatuses.has(statusStr) ? statusStr : 'pending';
    const control = CONTROL_BY_ID[entry.controlId];
    validRows.push({
      controlId: control.id,
      domain: control.domain,
      title: control.title,
      importedStatus,
      note: typeof entry.note === 'string' ? entry.note.slice(0, 2000) : '',
    });
  }

  if (duplicates.length > 0) {
    return { ok: false, error: `Duplicate control IDs found: ${duplicates.join(', ')}. No data was imported.` };
  }
  if (unknown.length > 0) {
    return { ok: false, error: `Unknown control IDs found: ${unknown.slice(0, 6).join(', ')}. No data was imported.` };
  }
  const missing = CONTROLS.filter((c) => !seen.has(c.id)).map((c) => c.id);
  if (missing.length > 0) {
    return { ok: false, error: `Missing ${missing.length} required controls (e.g. ${missing.slice(0, 5).join(', ')}). All 40 controls are required.` };
  }

  return {
    ok: true,
    projectName: typeof obj.projectName === 'string' ? obj.projectName.trim().slice(0, 80) : undefined,
    revision: typeof obj.revision === 'string' ? obj.revision.trim().slice(0, 64) : undefined,
    rows: validRows,
  };
}

/**
 * Compares two review snapshots using consistent catalog rules.
 */
export function compareReviews(earlier: ReviewSnapshot, current: ReviewSnapshot): ReviewDiffResult {
  const resolved: string[] = [];
  const newlyFailed: string[] = [];
  const newlyVerified: string[] = [];
  const remainingBlockers: string[] = [];
  const newlyPendingOrStale: string[] = [];
  let unchangedCount = 0;

  for (const c of CONTROLS) {
    const prev = earlier.checks[c.id];
    const curr = current.checks[c.id];
    const pStatus = prev?.status ?? 'pending';
    const cStatus = curr?.status ?? 'pending';
    const pStale = Boolean(prev?.stale);
    const cStale = Boolean(curr?.stale);

    if (pStatus === cStatus && pStale === cStale) {
      unchangedCount += 1;
      if (cStatus === 'failed') {
        remainingBlockers.push(c.id);
      }
      continue;
    }

    if (pStatus === 'failed' && cStatus === 'verified' && !cStale) {
      resolved.push(c.id);
    } else if (cStatus === 'failed' && pStatus !== 'failed') {
      newlyFailed.push(c.id);
    } else if (cStatus === 'verified' && !cStale && pStatus !== 'verified') {
      newlyVerified.push(c.id);
    } else if (cStatus === 'pending' || cStale) {
      newlyPendingOrStale.push(c.id);
    }
  }

  const prevSummary = calculateReviewSummary(earlier.checks);
  const currSummary = calculateReviewSummary(current.checks);

  return {
    earlierId: earlier.id,
    currentId: current.id,
    earlierRevision: earlier.revision,
    currentRevision: current.revision,
    resolved,
    newlyFailed,
    newlyVerified,
    remainingBlockers,
    newlyPendingOrStale,
    unchangedCount,
    coverageDelta: currSummary.evidenceCoveragePct - prevSummary.evidenceCoveragePct,
  };
}

/**
 * Safe URL guard for rendering external links (prevents javascript:/data: XSS).
 */
export function safeExternalUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Builds a blank 40-check pending review for a new project revision.
 */
export function createEmptyChecks(timestamp = new Date().toISOString()): Record<string, CheckDecision> {
  const checks: Record<string, CheckDecision> = {};
  for (const control of CONTROLS) {
    checks[control.id] = {
      controlId: control.id,
      status: 'pending',
      stale: false,
      note: '',
      updatedAt: timestamp,
      version: 1,
      evidence: [],
      assessment: 'Not assessed',
    };
  }
  return checks;
}

/**
 * Canonical isolated sample review fixture from Shipcheck Blueprint page 11 & Checklist S02.
 * Orbit checkout · main / 18bc7a2 · Sample — 40/40 reviewed, 39 verified, 1 failed (P04 Transactions).
 */
export function buildSampleReview(): ReviewSnapshot {
  const now = '2026-12-18T14:22:00.000Z';
  const checks: Record<string, CheckDecision> = {};

  for (const control of CONTROLS) {
    const isP04 = control.id === 'P04';
    checks[control.id] = {
      controlId: control.id,
      status: isP04 ? 'failed' : 'verified',
      stale: false,
      note: isP04
        ? 'The order remained saved after payment recording failed in the simulated partial-failure checkout test.'
        : `Verified in Orbit checkout sample fixture for revision 18bc7a2 (${control.title.toLowerCase()} check passed manual review).`,
      reviewerName: 'Sample Reviewer',
      reviewerId: 'sample-reviewer',
      updatedAt: now,
      version: isP04 ? 2 : 1,
      assessment: isP04 ? 'Critical issue' : 'Verified',
      evidence: [
        isP04
          ? {
              id: 'ev-sample-p04-run42',
              source: 'sample',
              title: 'Run 42 · Partial failure checkout test',
              detail:
                'Order record ORD-4091 persisted in orders table after payment_intents insert threw a simulated constraint error. Transaction rollback did not cover both writes.',
              filePath: 'src/checkout/createOrder.ts:74',
              retrievedAt: now,
              commitSha: '18bc7a2e4d91c03f7a21',
              workflowName: 'checkout-integration-tests',
              attempt: 1,
            }
          : {
              id: `ev-sample-${control.id.toLowerCase()}`,
              source: 'sample',
              title: `Sample fixture verification · ${control.id}`,
              detail: `Recorded illustrative check result matching ${control.title} criteria on revision 18bc7a2.`,
              retrievedAt: now,
              commitSha: '18bc7a2e4d91c03f7a21',
            },
      ],
    };
  }

  const history: ActivityEvent[] = [
    {
      id: 'hist-sample-1',
      controlId: 'P04',
      previousStatus: 'pending',
      newStatus: 'failed',
      actorName: 'Sample Reviewer',
      actorId: 'sample-reviewer',
      timestamp: '2026-12-18T14:22:00.000Z',
      summary: 'Linked Run 42 evidence: order remained saved after payment recording failed.',
      version: 2,
    },
    {
      id: 'hist-sample-2',
      controlId: 'P08',
      previousStatus: 'pending',
      newStatus: 'verified',
      actorName: 'Sample Reviewer',
      actorId: 'sample-reviewer',
      timestamp: '2026-12-18T14:15:00.000Z',
      summary: 'Confirmed client bundle and .env.example contain no private credentials (covers L11, R01, R07).',
      version: 1,
    },
    {
      id: 'hist-sample-3',
      controlId: 'P02',
      previousStatus: 'pending',
      newStatus: 'verified',
      actorName: 'Sample Reviewer',
      actorId: 'sample-reviewer',
      timestamp: '2026-12-18T14:04:00.000Z',
      summary: 'Verified server policy rejects cross-workspace edits and viewer writes.',
      version: 1,
    },
  ];

  return {
    id: 'sample-orbit-18bc7a2',
    projectId: 'sample-orbit',
    workspaceId: 'sample-workspace',
    projectName: 'Orbit checkout',
    repositoryFullName: 'example-org/orbit-checkout',
    branch: 'main',
    revision: '18bc7a2',
    catalogVersion: CATALOG_VERSION,
    methodologyVersion: METHODOLOGY_VERSION,
    isSample: true,
    createdAt: '2026-12-18T13:50:00.000Z',
    updatedAt: now,
    version: 2,
    checks,
    history,
    workflowRuns: [
      {
        id: 42,
        name: 'checkout-integration-tests',
        status: 'completed',
        conclusion: 'failure',
        headSha: '18bc7a2e4d91c03f7a21',
        runAttempt: 1,
        htmlUrl: 'https://github.com',
        updatedAt: now,
        matchedRevision: true,
      },
      {
        id: 41,
        name: 'build-and-typecheck',
        status: 'completed',
        conclusion: 'success',
        headSha: '18bc7a2e4d91c03f7a21',
        runAttempt: 1,
        htmlUrl: 'https://github.com',
        updatedAt: '2026-12-18T14:01:00.000Z',
        matchedRevision: true,
      },
    ],
    scopeNotes:
      'Isolated example review illustrating why a 40/40 completed checklist stays Blocked when one required transaction check (P04) fails.',
    limitations: [
      'This is an isolated sample review using fixture data, not a live repository connection.',
      'Resetting this sample affects only local sample data and never touches any personal project or saved workspace.',
    ],
  };
}

/**
 * Generates an immutable JSON export payload (F09). Excludes tokens and secrets.
 */
export function buildReportExportPayload(review: ReviewSnapshot) {
  const summary = calculateReviewSummary(review.checks);
  const { redacted: safeScope } = redactSecrets(review.scopeNotes);

  return {
    exportFormat: 'shipcheck-report-v1',
    sample: review.isSample,
    label: review.isSample ? 'SAMPLE DATA — NOT A LIVE REPOSITORY' : 'RELEASE REVIEW SNAPSHOT',
    reportId: review.id,
    projectName: review.projectName,
    repositoryFullName: review.repositoryFullName ?? null,
    branch: review.branch ?? null,
    revision: review.revision,
    catalogVersion: review.catalogVersion,
    methodologyVersion: review.methodologyVersion,
    exportedAt: new Date().toISOString(),
    outcome: summary.outcome,
    counts: {
      totalChecks: summary.totalChecks,
      applicableChecks: summary.applicableChecks,
      reviewedChecks: summary.reviewedChecks,
      verifiedCount: summary.verifiedCount,
      failedCount: summary.failedCount,
      pendingCount: summary.pendingCount,
      staleCount: summary.staleCount,
      naCount: summary.naCount,
      evidenceCoveragePct: summary.evidenceCoveragePct,
      readinessScore: summary.readinessScore,
    },
    scopeNotes: safeScope,
    limitations: review.limitations,
    decisions: CONTROLS.map((control) => {
      const d = review.checks[control.id];
      return {
        controlId: control.id,
        domain: control.domain,
        category: control.category,
        title: control.title,
        criterion: control.criterion,
        status: d?.status ?? 'pending',
        stale: Boolean(d?.stale),
        note: redactSecrets(d?.note ?? '').redacted,
        naReason: d?.naReason ? redactSecrets(d.naReason).redacted : null,
        naApprovedByOwner: Boolean(d?.naApprovedByOwner),
        reviewerName: d?.reviewerName ?? null,
        updatedAt: d?.updatedAt ?? null,
        linkedPromptIds: control.promptIds,
        evidence: (d?.evidence ?? []).map((ev) => ({
          id: ev.id,
          source: ev.source,
          title: ev.title,
          detail: redactSecrets(ev.detail).redacted,
          filePath: ev.filePath ?? null,
          url: safeExternalUrl(ev.url),
          retrievedAt: ev.retrievedAt,
          isStaticOnly: Boolean(ev.isStaticOnly),
        })),
      };
    }),
    guideMapping: GUIDE_PROMPTS.map((p) => ({
      promptId: p.id,
      group: p.group,
      title: p.title,
      parentControlId: p.parentControlId,
    })),
  };
}

export function getShortSha(revision: string): string {
  if (/^[0-9a-f]{10,40}$/i.test(revision)) {
    return revision.slice(0, 7);
  }
  return revision;
}

export function formatUtcDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
  } catch {
    return iso;
  }
}
