import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { CATALOG_VERSION, METHODOLOGY_VERSION } from './catalog';
import { calculateReviewSummary, createEmptyChecks } from './decision';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  ActivityEvent,
  CheckDecision,
  ProjectRecord,
  ReviewSnapshot,
  Role,
  WorkflowRunEvidence,
  WorkspaceMember,
  WorkspaceRecord,
} from './types';

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  activeWorkspaceId?: string;
  notifyOnBlocked?: boolean;
  notifyOnInvite?: boolean;
  themePreference?: 'light' | 'dark';
  createdAt: string;
  updatedAt: string;
}

function safeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${rand}`;
}

function toSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'workspace'
  );
}

export async function ensureUserProfile(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
}): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfileRecord;
    }
    const now = new Date().toISOString();
    const profile: UserProfileRecord = {
      uid: user.uid,
      email: (user.email || 'user@example.com').slice(0, 160),
      displayName: (user.displayName || user.email?.split('@')[0] || 'Developer').slice(0, 80),
      notifyOnBlocked: true,
      notifyOnInvite: true,
      themePreference: 'light',
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(ref, profile);
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<Pick<UserProfileRecord, 'displayName' | 'activeWorkspaceId' | 'notifyOnBlocked' | 'notifyOnInvite' | 'themePreference'>>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function listWorkspaces(ownerId: string): Promise<WorkspaceRecord[]> {
  try {
    const q = query(collection(db, 'workspaces'), where('ownerId', '==', ownerId), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as WorkspaceRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'workspaces');
  }
}

export async function createWorkspace(ownerId: string, name: string, ownerEmail: string, ownerName: string): Promise<WorkspaceRecord> {
  const id = safeId('ws');
  const now = new Date().toISOString();
  const cleanName = name.trim().slice(0, 80);
  const ws: WorkspaceRecord = {
    id,
    name: cleanName,
    slug: toSlug(cleanName),
    ownerId,
    planId: 'free',
    analysesUsed: 0,
    reportDownloadsUsed: 0,
    aiExplanationsUsed: 0,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, 'workspaces', id), ws);
    const member: WorkspaceMember = {
      userId: ownerId,
      email: ownerEmail.slice(0, 160),
      displayName: ownerName.slice(0, 80),
      role: 'owner',
      status: 'active',
      addedAt: now,
    };
    await setDoc(doc(db, 'workspaces', id, 'members', ownerId), member);
    return ws;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `workspaces/${id}`);
  }
}

export async function incrementWorkspaceCounter(
  workspace: WorkspaceRecord,
  field: 'analysesUsed' | 'reportDownloadsUsed' | 'aiExplanationsUsed'
): Promise<void> {
  const path = `workspaces/${workspace.id}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspace.id), {
      [field]: (workspace[field] ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function listWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]> {
  const path = `workspaces/${workspaceId}/members`;
  try {
    const snap = await getDocs(query(collection(db, 'workspaces', workspaceId, 'members'), limit(50)));
    return snap.docs.map((d) => d.data() as WorkspaceMember);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function inviteWorkspaceMember(
  workspaceId: string,
  email: string,
  role: Role
): Promise<WorkspaceMember> {
  const memberId = safeId('mem');
  const member: WorkspaceMember = {
    userId: memberId,
    email: email.trim().toLowerCase().slice(0, 160),
    displayName: email.split('@')[0].slice(0, 80),
    role,
    status: 'invited',
    addedAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'members', memberId), member);
    return member;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `workspaces/${workspaceId}/members/${memberId}`);
  }
}

export async function updateMemberRole(workspaceId: string, memberId: string, role: Role): Promise<void> {
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'members', memberId), { role });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `workspaces/${workspaceId}/members/${memberId}`);
  }
}

export async function removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'members', memberId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `workspaces/${workspaceId}/members/${memberId}`);
  }
}

export async function listProjects(ownerId: string): Promise<ProjectRecord[]> {
  try {
    const q = query(collection(db, 'projects'), where('ownerId', '==', ownerId), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ProjectRecord)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'projects');
  }
}

export async function getProject(projectId: string): Promise<ProjectRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'projects', projectId));
    return snap.exists() ? (snap.data() as ProjectRecord) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `projects/${projectId}`);
  }
}

export async function createProject(params: {
  workspaceId: string;
  ownerId: string;
  name: string;
  mode: 'manual' | 'github';
  repositoryFullName?: string;
  defaultBranch?: string;
}): Promise<ProjectRecord> {
  const id = safeId('proj');
  const now = new Date().toISOString();
  const project: ProjectRecord & { ownerId: string } = {
    id,
    workspaceId: params.workspaceId,
    ownerId: params.ownerId,
    name: params.name.trim().slice(0, 80),
    mode: params.mode,
    ...(params.repositoryFullName ? { repositoryFullName: params.repositoryFullName.slice(0, 160) } : {}),
    ...(params.defaultBranch ? { defaultBranch: params.defaultBranch.slice(0, 100) } : {}),
    archived: false,
    reviewCount: 0,
    createdBy: params.ownerId,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, 'projects', id), project);
    return project;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `projects/${id}`);
  }
}

export async function setProjectArchived(projectId: string, archived: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      archived,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `projects/${projectId}`);
  }
}

export async function listReviewsForOwner(ownerId: string, projectId?: string): Promise<ReviewSnapshot[]> {
  try {
    const constraints = [where('ownerId', '==', ownerId)];
    if (projectId) constraints.push(where('projectId', '==', projectId));
    const q = query(collection(db, 'reviews'), ...constraints, limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ReviewSnapshot)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function getReviewById(reviewId: string): Promise<ReviewSnapshot | null> {
  try {
    const snap = await getDoc(doc(db, 'reviews', reviewId));
    return snap.exists() ? (snap.data() as ReviewSnapshot) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `reviews/${reviewId}`);
  }
}

export async function createReviewSnapshot(params: {
  ownerId: string;
  project: ProjectRecord;
  revision: string;
  branch?: string;
  initialChecks?: Record<string, CheckDecision>;
  workflowRuns?: WorkflowRunEvidence[];
  scopeNotes?: string;
  limitations?: string[];
}): Promise<ReviewSnapshot> {
  const id = safeId('rev');
  const now = new Date().toISOString();
  const checks = params.initialChecks ?? createEmptyChecks(now);
  const summary = calculateReviewSummary(checks);

  const review: ReviewSnapshot & { ownerId: string } = {
    id,
    projectId: params.project.id,
    workspaceId: params.project.workspaceId,
    ownerId: params.ownerId,
    projectName: params.project.name.slice(0, 80),
    ...(params.project.repositoryFullName ? { repositoryFullName: params.project.repositoryFullName } : {}),
    ...(params.branch || params.project.defaultBranch ? { branch: params.branch || params.project.defaultBranch } : {}),
    revision: params.revision.trim().slice(0, 64),
    catalogVersion: CATALOG_VERSION,
    methodologyVersion: METHODOLOGY_VERSION,
    isSample: false,
    version: 1,
    scopeNotes: (params.scopeNotes ?? 'Release candidate review against all 40 ShipCheck controls.').slice(0, 2000),
    checks,
    history: [
      {
        id: safeId('evt'),
        controlId: 'REVIEW',
        previousStatus: null,
        newStatus: 'pending',
        actorName: auth.currentUser?.displayName || auth.currentUser?.email || 'Owner',
        actorId: params.ownerId,
        timestamp: now,
        summary: `Created review for revision ${params.revision.trim().slice(0, 12)}.`,
        version: 1,
      },
    ],
    workflowRuns: (params.workflowRuns ?? []).slice(0, 50),
    limitations: (params.limitations ?? ['Manual verification required for controls without automated evidence.']).slice(0, 50),
    createdAt: now,
    updatedAt: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'reviews', id), review);
    batch.update(doc(db, 'projects', params.project.id), {
      latestRevision: review.revision,
      latestOutcome: summary.outcome,
      latestReviewId: id,
      lastReviewAt: now,
      ...(params.workflowRuns ? { lastSyncAt: now } : {}),
      reviewCount: (params.project.reviewCount ?? 0) + 1,
      updatedAt: now,
    });
    await batch.commit();
    return review;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `reviews/${id}`);
  }
}

export async function saveReviewDecision(params: {
  review: ReviewSnapshot;
  controlId: string;
  updatedDecision: CheckDecision;
  eventSummary: string;
  actorName: string;
  actorId: string;
}): Promise<ReviewSnapshot> {
  const { review, controlId, updatedDecision, eventSummary, actorName, actorId } = params;
  const now = new Date().toISOString();
  const prev = review.checks[controlId];
  const nextVersion = review.version + 1;

  const newEvent: ActivityEvent = {
    id: safeId('evt'),
    controlId,
    previousStatus: prev?.status ?? 'pending',
    newStatus: updatedDecision.status,
    actorName: actorName.slice(0, 80),
    actorId,
    timestamp: now,
    summary: eventSummary.slice(0, 280),
    version: nextVersion,
  };

  const nextChecks = {
    ...review.checks,
    [controlId]: {
      ...updatedDecision,
      updatedAt: now,
      version: (prev?.version ?? 0) + 1,
    },
  };
  const nextHistory = [newEvent, ...review.history].slice(0, 500);
  const summary = calculateReviewSummary(nextChecks);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'reviews', review.id), {
      checks: nextChecks,
      history: nextHistory,
      version: nextVersion,
      updatedAt: now,
    });
    batch.update(doc(db, 'projects', review.projectId), {
      latestOutcome: summary.outcome,
      lastReviewAt: now,
      updatedAt: now,
    });
    await batch.commit();
    return {
      ...review,
      checks: nextChecks,
      history: nextHistory,
      version: nextVersion,
      updatedAt: now,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${review.id}`);
  }
}

export async function updateReviewWorkflowRuns(
  review: ReviewSnapshot,
  runs: WorkflowRunEvidence[]
): Promise<ReviewSnapshot> {
  const now = new Date().toISOString();
  const nextRuns = runs.slice(0, 50);
  try {
    await updateDoc(doc(db, 'reviews', review.id), {
      workflowRuns: nextRuns,
      updatedAt: now,
      version: review.version + 1,
    });
    return { ...review, workflowRuns: nextRuns, updatedAt: now, version: review.version + 1 };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${review.id}`);
  }
}

export async function deleteAllUserData(uid: string): Promise<void> {
  try {
    const reviews = await listReviewsForOwner(uid);
    const projects = await listProjects(uid);
    const workspaces = await listWorkspaces(uid);

    const batch = writeBatch(db);
    for (const r of reviews) batch.delete(doc(db, 'reviews', r.id));
    for (const p of projects) batch.delete(doc(db, 'projects', p.id));
    for (const w of workspaces) batch.delete(doc(db, 'workspaces', w.id));
    batch.delete(doc(db, 'users', uid));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}
