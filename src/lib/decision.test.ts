import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTROLS, GUIDE_PROMPTS } from './catalog';
import {
  buildReportExportPayload,
  buildSampleReview,
  calculateReviewSummary,
  compareReviews,
  createEmptyChecks,
  parseAndNormalizeGitHubUrl,
  redactSecrets,
  validateAiCitations,
  validateDecisionUpdate,
  validateImportJson,
} from './decision';

test('catalog has exactly 40 unique controls and 39 guide prompts mapped to 23 parent controls', () => {
  assert.equal(CONTROLS.length, 40);
  const controlIds = new Set(CONTROLS.map((c) => c.id));
  assert.equal(controlIds.size, 40);

  assert.equal(GUIDE_PROMPTS.length, 39);
  const parents = new Set(GUIDE_PROMPTS.map((p) => p.parentControlId));
  assert.equal(parents.size, 23);

  // L11, R01, R07 all resolve to P08 once and total decisions remain 40
  const p08Prompts = GUIDE_PROMPTS.filter((p) => p.parentControlId === 'P08').map((p) => p.id);
  assert.deepEqual(p08Prompts, ['L11', 'R01', 'R07']);
});

test('39 verified + 1 failed yields Blocked (even with 40/40 reviewed)', () => {
  const sample = buildSampleReview();
  const summary = calculateReviewSummary(sample.checks);
  assert.equal(summary.totalChecks, 40);
  assert.equal(summary.reviewedChecks, 40);
  assert.equal(summary.verifiedCount, 39);
  assert.equal(summary.failedCount, 1);
  assert.equal(summary.outcome, 'Blocked');
});

test('39 verified + 1 pending yields Incomplete', () => {
  const checks = createEmptyChecks();
  for (const c of CONTROLS) {
    checks[c.id] = {
      ...checks[c.id],
      status: c.id === 'P04' ? 'pending' : 'verified',
      note: c.id === 'P04' ? '' : 'Evidence recorded.',
    };
  }
  const summary = calculateReviewSummary(checks);
  assert.equal(summary.outcome, 'Incomplete');
  assert.equal(summary.pendingCount, 1);
  assert.equal(summary.verifiedCount, 39);
});

test('39 verified + 1 approved N/A yields Ready for human sign-off', () => {
  const checks = createEmptyChecks();
  for (const c of CONTROLS) {
    if (c.id === 'P10') {
      checks[c.id] = {
        ...checks[c.id],
        status: 'not_applicable',
        naReason: 'No database schema migrations exist in this static site.',
        naApprovedByOwner: true,
      };
    } else {
      checks[c.id] = {
        ...checks[c.id],
        status: 'verified',
        note: 'Verified with CI log.',
      };
    }
  }
  const summary = calculateReviewSummary(checks);
  assert.equal(summary.outcome, 'Ready for human sign-off');
  assert.equal(summary.applicableChecks, 39);
  assert.equal(summary.naCount, 1);
  assert.equal(summary.readinessScore, 100);
});

test('all 40 approved N/A yields Incomplete (zero applicable checks)', () => {
  const checks = createEmptyChecks();
  for (const c of CONTROLS) {
    checks[c.id] = {
      ...checks[c.id],
      status: 'not_applicable',
      naReason: 'Excluded in test fixture',
      naApprovedByOwner: true,
    };
  }
  const summary = calculateReviewSummary(checks);
  assert.equal(summary.outcome, 'Incomplete');
  assert.equal(summary.readinessScore, null);
  assert.equal(summary.evidenceCoveragePct, 0);
});

test('39 verified + 1 stale yields Incomplete', () => {
  const checks = createEmptyChecks();
  for (const c of CONTROLS) {
    checks[c.id] = {
      ...checks[c.id],
      status: 'verified',
      stale: c.id === 'P07',
      note: 'Previous run superseded by rerun failure.',
    };
  }
  const summary = calculateReviewSummary(checks);
  assert.equal(summary.outcome, 'Incomplete');
  assert.equal(summary.staleCount, 1);
});

test('missing evidence never silently counts as passing', () => {
  const checks = createEmptyChecks();
  const summary = calculateReviewSummary(checks);
  assert.equal(summary.readinessScore, null);
  assert.equal(summary.evidenceCoveragePct, 0);
  assert.equal(summary.outcome, 'Incomplete');
});

test('decision validation enforces evidence and owner approval for N/A', () => {
  assert.equal(
    validateDecisionUpdate({ status: 'verified', note: '', evidenceCount: 0 }).valid,
    false
  );
  assert.equal(
    validateDecisionUpdate({ status: 'failed', note: 'Run 42 failed', evidenceCount: 0 }).valid,
    true
  );
  assert.equal(
    validateDecisionUpdate({
      status: 'not_applicable',
      note: '',
      evidenceCount: 0,
      naReason: 'No DB exists',
      naApprovedByOwner: false,
    }).valid,
    false
  );
  assert.equal(
    validateDecisionUpdate({
      status: 'not_applicable',
      note: '',
      evidenceCount: 0,
      naReason: 'Static site has no relational database.',
      naApprovedByOwner: true,
    }).valid,
    true
  );
});

test('GitHub URL normalizer accepts valid repos and rejects unrelated or SSRF URLs', () => {
  const ok1 = parseAndNormalizeGitHubUrl('https://github.com/vercel/next.js/tree/canary?tab=readme#top');
  assert.equal(ok1.ok, true);
  if (ok1.ok) {
    assert.equal(ok1.fullName, 'vercel/next.js');
    assert.equal(ok1.canonicalUrl, 'https://github.com/vercel/next.js');
  }

  const ok2 = parseAndNormalizeGitHubUrl('facebook/react');
  assert.equal(ok2.ok, true);
  if (ok2.ok) assert.equal(ok2.fullName, 'facebook/react');

  assert.equal(parseAndNormalizeGitHubUrl('https://example.com/owner/repo').ok, false);
  assert.equal(parseAndNormalizeGitHubUrl('http://127.0.0.1:8080/owner/repo').ok, false);
  assert.equal(parseAndNormalizeGitHubUrl('https://user:pass@github.com/owner/repo').ok, false);
  assert.equal(parseAndNormalizeGitHubUrl('javascript:alert(1)').ok, false);
});

test('secret redactor masks keys, tokens, DB URLs, and emails', () => {
  const raw = 'GEMINI_API_KEY=AIzaSyAbcdef12345678901234567890123 token=ghp_123456789012345678901234 email=dev@company.com postgres://user:pass@host/db';
  const { redacted, redactionCount } = redactSecrets(raw);
  assert.ok(!redacted.includes('AIzaSy'));
  assert.ok(!redacted.includes('ghp_'));
  assert.ok(!redacted.includes('dev@company.com'));
  assert.ok(!redacted.includes('postgres://user:pass'));
  assert.ok(redactionCount >= 3);
});

test('AI citation validator drops fabricated IDs and falls back to More evidence needed', () => {
  const invalid = validateAiCitations(
    {
      observation: 'Looks fine.',
      impact: 'Low risk.',
      nextStep: 'Ship it.',
      citationIds: ['ev-fake-999'],
    },
    [{ id: 'ev-real-1', label: 'Run 42' }],
    'gemini-helium',
    0
  );
  assert.equal(invalid.status, 'more_evidence_needed');
  assert.equal(invalid.observation, 'More evidence needed.');
  assert.deepEqual(invalid.rejectedCitationIds, ['ev-fake-999']);

  const valid = validateAiCitations(
    {
      observation: 'Transaction rollback missed payment insert.',
      impact: 'Orphaned orders can persist.',
      nextStep: 'Wrap writes in one transaction.',
      citationIds: ['ev-real-1', 'ev-invented'],
    },
    [{ id: 'ev-real-1', label: 'Run 42' }],
    'gemini-helium',
    1
  );
  assert.equal(valid.status, 'supported');
  assert.equal(valid.citations.length, 1);
  assert.equal(valid.citations[0].evidenceId, 'ev-real-1');
  assert.deepEqual(valid.rejectedCitationIds, ['ev-invented']);
});

test('JSON import validates all 40 controls and rejects duplicates or missing entries', () => {
  const sample = buildSampleReview();
  const payload = buildReportExportPayload(sample);
  assert.equal(payload.sample, true);

  const ok = validateImportJson(
    JSON.stringify({
      projectName: 'Orbit checkout',
      revision: '18bc7a2',
      checks: payload.decisions.map((d) => ({ controlId: d.controlId, status: d.status, note: d.note })),
    })
  );
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.rows.length, 40);

  const missing = validateImportJson(
    JSON.stringify({ checks: [{ controlId: 'P01', status: 'verified', note: 'ok' }] })
  );
  assert.equal(missing.ok, false);

  const dup = validateImportJson(
    JSON.stringify({
      checks: [
        ...payload.decisions.map((d) => ({ controlId: d.controlId, status: d.status, note: d.note })),
        { controlId: 'P01', status: 'verified', note: 'dup' },
      ],
    })
  );
  assert.equal(dup.ok, false);
});

test('compareReviews detects resolved and newly failed checks', () => {
  const earlier = buildSampleReview();
  const current = buildSampleReview();
  current.id = 'sample-2';
  current.revision = '99df01b';
  current.checks.P04 = { ...current.checks.P04, status: 'verified', note: 'Fixed transaction boundary.' };
  current.checks.P09 = { ...current.checks.P09, status: 'failed', note: 'Advisory found in lockfile.' };

  const diff = compareReviews(earlier, current);
  assert.deepEqual(diff.resolved, ['P04']);
  assert.deepEqual(diff.newlyFailed, ['P09']);
  assert.equal(diff.remainingBlockers.length, 0);
});
