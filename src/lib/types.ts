export type ControlDomain = 'production' | 'backend';

export type CheckStatus = 'pending' | 'verified' | 'failed' | 'not_applicable';

export type EvidenceSource =
  | 'manual'
  | 'github_static'
  | 'github_actions'
  | 'imported_legacy'
  | 'sample';

export type ReviewOutcome =
  | 'Blocked'
  | 'Incomplete'
  | 'Ready for human sign-off';

export type Role = 'owner' | 'maintainer' | 'viewer';

export type AssessmentBadge =
  | 'Verified'
  | 'Partially verified'
  | 'Not assessed'
  | 'Needs attention'
  | 'Critical issue';

export interface ControlDefinition {
  id: string; // P01..P20, B01..B20
  domain: ControlDomain;
  title: string;
  category: string;
  criterion: string;
  weight: number;
  guidance: string;
  promptIds: string[];
}

export interface GuidePromptDefinition {
  id: string; // L01..L19, R01..R20
  group: 'launch' | 'engineering';
  section: string;
  title: string;
  parentControlId: string;
  criterion: string;
}

export interface EvidenceRecord {
  id: string;
  source: EvidenceSource;
  title: string;
  detail: string;
  url?: string;
  filePath?: string;
  retrievedAt: string; // ISO UTC
  isStaticOnly?: boolean;
  commitSha?: string;
  workflowName?: string;
  attempt?: number;
}

export interface CheckDecision {
  controlId: string;
  status: CheckStatus;
  stale: boolean;
  note: string;
  naReason?: string;
  naApprovedByOwner?: boolean;
  reviewerName?: string;
  reviewerId?: string;
  updatedAt: string; // ISO UTC
  version: number;
  evidence: EvidenceRecord[];
  assessment?: AssessmentBadge;
}

export interface ActivityEvent {
  id: string;
  controlId: string;
  previousStatus: CheckStatus | null;
  newStatus: CheckStatus;
  actorName: string;
  actorId: string;
  timestamp: string; // ISO UTC
  summary: string;
  version: number;
}

export interface WorkflowRunEvidence {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  headSha: string;
  runAttempt: number;
  htmlUrl: string;
  updatedAt: string;
  matchedRevision: boolean;
}

export interface ReviewSnapshot {
  id: string;
  projectId: string;
  workspaceId: string;
  projectName: string;
  repositoryFullName?: string;
  branch?: string;
  revision: string; // full or short commit SHA or manual label
  catalogVersion: string;
  methodologyVersion: string;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
  version: number;
  checks: Record<string, CheckDecision>;
  history: ActivityEvent[];
  workflowRuns: WorkflowRunEvidence[];
  scopeNotes: string;
  limitations: string[];
  lastAiExplanation?: AiExplanationResult;
}

export interface ProjectRecord {
  id: string;
  workspaceId: string;
  name: string;
  mode: 'manual' | 'github';
  repositoryFullName?: string;
  defaultBranch?: string;
  latestRevision?: string;
  latestOutcome?: ReviewOutcome;
  lastReviewAt?: string;
  lastSyncAt?: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  latestReviewId?: string;
  reviewCount: number;
}

export interface WorkspaceRecord {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  planId: 'free' | 'pro';
  analysesUsed: number;
  reportDownloadsUsed: number;
  aiExplanationsUsed: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMember {
  userId: string;
  email: string;
  displayName: string;
  role: Role;
  status: 'active' | 'invited';
  addedAt: string;
}

export interface ReviewSummary {
  totalChecks: number;
  applicableChecks: number;
  reviewedChecks: number;
  verifiedCount: number;
  failedCount: number;
  pendingCount: number;
  staleCount: number;
  naCount: number;
  outcome: ReviewOutcome;
  assessedWithEvidenceCount: number;
  evidenceCoveragePct: number; // % of applicable checks with traceable evidence
  readinessScore: number | null; // null if zero verified/failed assessed checks
  categoryScores: CategoryScore[];
}

export interface CategoryScore {
  category: string;
  total: number;
  verified: number;
  failed: number;
  pending: number;
  na: number;
  assessed: number;
  score: number | null;
}

export interface GitHubInspectionResult {
  repositoryFullName: string;
  htmlUrl: string;
  description: string | null;
  defaultBranch: string;
  isPrivate: boolean;
  language: string | null;
  openIssuesCount: number;
  starsCount: number;
  pushedAt: string;
  commitSha: string;
  commitShortSha: string;
  commitMessage: string;
  commitDate: string;
  fileCount: number;
  truncatedTree: boolean;
  detectedStack: string[];
  hasReadme: boolean;
  hasLockfile: boolean;
  hasTests: boolean;
  hasCiWorkflows: boolean;
  hasEnvExample: boolean;
  hasSecurityRules: boolean;
  hasLicense: boolean;
  hasTypeScript: boolean;
  hasErrorBoundaryOrHandler: boolean;
  hasAccessibilityHints: boolean;
  dependenciesCount: number;
  devDependenciesCount: number;
  workflowRuns: WorkflowRunEvidence[];
  workflowRunsNote: string;
  findings: Record<string, CheckDecision>;
  retrievedAt: string;
  cached: boolean;
  limitations: string[];
  rateLimitRemaining?: number;
}

export interface AiCitation {
  evidenceId: string;
  label: string;
}

export interface AiExplanationResult {
  status: 'supported' | 'more_evidence_needed';
  observation: string;
  impact: string;
  nextStep: string;
  citations: AiCitation[];
  rejectedCitationIds: string[];
  model: string;
  generatedAt: string;
  redactedExcerptCount: number;
}

export interface ConsistencyFinding {
  ruleId: string;
  ruleSummary: string;
  snippetReference: string;
  observation: string;
  suggestedChange: string;
  conflictWarning?: string;
}

export interface PlanDefinition {
  id: 'free' | 'pro';
  name: string;
  audience: string;
  priceUsdMonthly: number;
  priceInrMonthly: number;
  activeProjectsLimit: number;
  analysesLimit: number;
  reportDownloadsLimit: number;
  aiExplanationsMonthly: number;
  githubSync: boolean;
  features: string[];
  isProposed: boolean;
}

export interface ReviewDiffResult {
  earlierId: string;
  currentId: string;
  earlierRevision: string;
  currentRevision: string;
  resolved: string[];
  newlyFailed: string[];
  newlyVerified: string[];
  remainingBlockers: string[];
  newlyPendingOrStale: string[];
  unchangedCount: number;
  coverageDelta: number;
}
