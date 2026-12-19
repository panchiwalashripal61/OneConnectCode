import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { buildSampleReview } from '../lib/decision';
import { auth, googleProvider, testFirestoreConnection } from '../lib/firebase';
import {
  ensureUserProfile,
  listWorkspaces,
  updateUserProfile,
  type UserProfileRecord,
} from '../lib/store';
import type { ActivityEvent, CheckDecision, ReviewSnapshot, WorkspaceRecord } from '../lib/types';

export interface ServerCapabilities {
  aiConfigured: boolean;
  githubTokenConfigured: boolean;
  emailConfigured: boolean;
  billingConfigured: boolean;
}

interface AppContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfileRecord | null;
  workspaces: WorkspaceRecord[];
  activeWorkspace: WorkspaceRecord | null;
  setActiveWorkspaceId: (id: string) => void;
  refreshWorkspaces: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  capabilities: ServerCapabilities;
  sampleReview: ReviewSnapshot;
  updateSampleDecision: (controlId: string, updated: CheckDecision, summary: string) => void;
  resetSampleReview: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_STORAGE_KEY = 'shipcheck_theme';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string>('');
  const [sampleReview, setSampleReview] = useState<ReviewSnapshot>(() => buildSampleReview());
  const [capabilities, setCapabilities] = useState<ServerCapabilities>({
    aiConfigured: false,
    githubTokenConfigured: false,
    emailConfigured: false,
    billingConfigured: false,
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  useEffect(() => {
    testFirestoreConnection();
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data === 'object') {
          setCapabilities({
            aiConfigured: Boolean(data.aiConfigured),
            githubTokenConfigured: Boolean(data.githubTokenConfigured),
            emailConfigured: Boolean(data.emailConfigured),
            billingConfigured: Boolean(data.billingConfigured),
          });
        }
      })
      .catch(() => {
        // leave conservative defaults
      });
  }, []);

  const loadUserData = useCallback(async (currentUser: User) => {
    try {
      const prof = await ensureUserProfile({
        uid: currentUser.uid,
        email: currentUser.email,
        displayName: currentUser.displayName,
      });
      setProfile(prof);
      const ws = await listWorkspaces(currentUser.uid);
      setWorkspaces(ws);
      if (prof.activeWorkspaceId && ws.some((w) => w.id === prof.activeWorkspaceId)) {
        setActiveWorkspaceIdState(prof.activeWorkspaceId);
      } else if (ws.length > 0) {
        setActiveWorkspaceIdState(ws[0].id);
      } else {
        setActiveWorkspaceIdState('');
      }
    } catch {
      // errors logged via handleFirestoreError
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await loadUserData(currentUser);
      } else {
        setProfile(null);
        setWorkspaces([]);
        setActiveWorkspaceIdState('');
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadUserData]);

  const refreshWorkspaces = useCallback(async () => {
    if (!user) return;
    const ws = await listWorkspaces(user.uid);
    setWorkspaces(ws);
    if (ws.length > 0 && !ws.some((w) => w.id === activeWorkspaceId)) {
      setActiveWorkspaceIdState(ws[0].id);
    }
  }, [user, activeWorkspaceId]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const prof = await ensureUserProfile({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
    });
    setProfile(prof);
  }, [user]);

  const setActiveWorkspaceId = useCallback(
    (id: string) => {
      setActiveWorkspaceIdState(id);
      if (user) {
        updateUserProfile(user.uid, { activeWorkspaceId: id }).catch(() => {});
      }
    },
    [user]
  );

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (user) {
        updateUserProfile(user.uid, { themePreference: next }).catch(() => {});
      }
      return next;
    });
  }, [user]);

  const updateSampleDecision = useCallback((controlId: string, updated: CheckDecision, summary: string) => {
    setSampleReview((prev) => {
      const now = new Date().toISOString();
      const prevCheck = prev.checks[controlId];
      const nextVersion = prev.version + 1;
      const evt: ActivityEvent = {
        id: `hist-sample-${Date.now()}`,
        controlId,
        previousStatus: prevCheck?.status ?? 'pending',
        newStatus: updated.status,
        actorName: 'Sample Reviewer (local)',
        actorId: 'sample-local',
        timestamp: now,
        summary,
        version: nextVersion,
      };
      return {
        ...prev,
        version: nextVersion,
        updatedAt: now,
        checks: {
          ...prev.checks,
          [controlId]: {
            ...updated,
            updatedAt: now,
            version: (prevCheck?.version ?? 0) + 1,
          },
        },
        history: [evt, ...prev.history],
      };
    });
  }, []);

  const resetSampleReview = useCallback(() => {
    setSampleReview(buildSampleReview());
  }, []);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;

  return (
    <AppContext.Provider
      value={{
        authReady,
        user,
        profile,
        workspaces,
        activeWorkspace,
        setActiveWorkspaceId,
        refreshWorkspaces,
        refreshProfile,
        signInWithGoogle,
        signOut,
        theme,
        toggleTheme,
        capabilities,
        sampleReview,
        updateSampleDecision,
        resetSampleReview,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
