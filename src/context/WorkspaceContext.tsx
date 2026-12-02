import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  BusinessDocument,
  TenantRole,
  UserBusinessMembershipDocument,
} from '../types/firestore';
import {
  formatFirestoreUserMessage,
  getBusinessProfile,
} from '../services/firestore/businessService';
import {
  getUserProfile,
  listAuthorizedBusinessesForUser,
  listPendingUserMemberships,
} from '../services/firestore/userService';
import { useAuth } from './AuthContext';

const STORAGE_KEY_PREFIX = 'callflow_active_business_';

interface WorkspaceContextValue {
  memberships: UserBusinessMembershipDocument[];
  pendingMemberships: UserBusinessMembershipDocument[];
  activeBusinessId: string | null;
  activeBusiness: BusinessDocument | null;
  activeRole: TenantRole | null;
  loadingWorkspaces: boolean;
  hasResolvedWorkspaces: boolean;
  workspaceError: string | null;
  selectBusiness: (businessId: string) => Promise<void>;
  refreshWorkspaces: (preferredBusinessId?: string) => Promise<void>;
  registerCreatedWorkspace: (businessId: string) => Promise<void>;
  updateActiveBusinessState: (next: BusinessDocument) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

function readStoredBusinessId(uid: string): string | null {
  try {
    return window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${uid}`);
  } catch {
    return null;
  }
}

function writeStoredBusinessId(uid: string, businessId: string): void {
  try {
    window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${uid}`, businessId);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user, emailVerified, loading: authLoading } = useAuth();

  const [memberships, setMemberships] = useState<UserBusinessMembershipDocument[]>([]);
  const [pendingMemberships, setPendingMemberships] = useState<UserBusinessMembershipDocument[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(null);
  const [activeBusiness, setActiveBusiness] = useState<BusinessDocument | null>(null);
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(false);
  const [hasResolvedWorkspaces, setHasResolvedWorkspaces] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const requestCounterRef = useRef(0);
  const activeBusinessIdRef = useRef<string | null>(null);
  activeBusinessIdRef.current = activeBusinessId;

  const loadWorkspaces = useCallback(
    async (preferredBusinessId?: string) => {
      if (!user || !emailVerified) {
        setMemberships([]);
        setPendingMemberships([]);
        setActiveBusinessId(null);
        setActiveBusiness(null);
        setWorkspaceError(null);
        setLoadingWorkspaces(false);
        setHasResolvedWorkspaces(false);
        return;
      }

      const requestId = ++requestCounterRef.current;
      setLoadingWorkspaces(true);
      setWorkspaceError(null);

      try {
        const [authorizedMemberships, invitedMemberships, userProfile] = await Promise.all([
          listAuthorizedBusinessesForUser(user.uid),
          listPendingUserMemberships(user.uid).catch(() => []),
          getUserProfile(user.uid).catch(() => null),
        ]);

        if (requestCounterRef.current !== requestId) return;

        setMemberships(authorizedMemberships);
        setPendingMemberships(invitedMemberships);

        if (authorizedMemberships.length === 0) {
          setActiveBusinessId(null);
          setActiveBusiness(null);
          setHasResolvedWorkspaces(true);
          setLoadingWorkspaces(false);
          return;
        }

        const validIds = new Set(authorizedMemberships.map((m) => m.businessId));
        const storedId = readStoredBusinessId(user.uid);
        const candidates = [
          preferredBusinessId,
          activeBusinessIdRef.current,
          storedId,
          userProfile?.defaultBusinessId,
          authorizedMemberships[0]?.businessId,
        ];

        const chosenId =
          candidates.find((id): id is string => Boolean(id && validIds.has(id))) ??
          authorizedMemberships[0].businessId;

        setActiveBusinessId(chosenId);
        writeStoredBusinessId(user.uid, chosenId);

        const businessDoc = await getBusinessProfile(chosenId);
        if (requestCounterRef.current !== requestId) return;

        setActiveBusiness(businessDoc);
        if (!businessDoc) {
          setWorkspaceError(
            'Authorized business profile could not be found. Select another workspace or contact support.'
          );
        }
        setHasResolvedWorkspaces(true);
      } catch (err) {
        if (requestCounterRef.current !== requestId) return;
        setWorkspaceError(formatFirestoreUserMessage(err));
        setHasResolvedWorkspaces(true);
      } finally {
        if (requestCounterRef.current === requestId) {
          setLoadingWorkspaces(false);
        }
      }
    },
    [user, emailVerified]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user || !emailVerified) {
      setMemberships([]);
      setPendingMemberships([]);
      setActiveBusinessId(null);
      setActiveBusiness(null);
      setWorkspaceError(null);
      setLoadingWorkspaces(false);
      setHasResolvedWorkspaces(false);
      return;
    }

    void loadWorkspaces();
  }, [authLoading, user, emailVerified, loadWorkspaces]);

  const selectBusiness = useCallback(
    async (businessId: string) => {
      if (!user || !emailVerified) return;
      const isAuthorized = memberships.some((m) => m.businessId === businessId);
      if (!isAuthorized) return;

      const requestId = ++requestCounterRef.current;
      setLoadingWorkspaces(true);
      setWorkspaceError(null);
      setActiveBusinessId(businessId);
      writeStoredBusinessId(user.uid, businessId);

      try {
        const businessDoc = await getBusinessProfile(businessId);
        if (requestCounterRef.current !== requestId) return;
        setActiveBusiness(businessDoc);
        if (!businessDoc) {
          setWorkspaceError('Selected business workspace could not be loaded.');
        }
      } catch (err) {
        if (requestCounterRef.current !== requestId) return;
        setActiveBusiness(null);
        setWorkspaceError(formatFirestoreUserMessage(err));
      } finally {
        if (requestCounterRef.current === requestId) {
          setLoadingWorkspaces(false);
        }
      }
    },
    [user, emailVerified, memberships]
  );

  const registerCreatedWorkspace = useCallback(
    async (businessId: string) => {
      if (user) {
        writeStoredBusinessId(user.uid, businessId);
      }
      await loadWorkspaces(businessId);
    },
    [user, loadWorkspaces]
  );

  const updateActiveBusinessState = useCallback((next: BusinessDocument) => {
    setActiveBusiness(next);
    setMemberships((prev) =>
      prev.map((m) =>
        m.businessId === next.id ? { ...m, businessName: next.name } : m
      )
    );
  }, []);

  const activeRole = useMemo<TenantRole | null>(() => {
    if (!activeBusinessId) return null;
    return memberships.find((m) => m.businessId === activeBusinessId)?.role ?? null;
  }, [memberships, activeBusinessId]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      memberships,
      pendingMemberships,
      activeBusinessId,
      activeBusiness,
      activeRole,
      loadingWorkspaces,
      hasResolvedWorkspaces,
      workspaceError,
      selectBusiness,
      refreshWorkspaces: loadWorkspaces,
      registerCreatedWorkspace,
      updateActiveBusinessState,
    }),
    [
      memberships,
      pendingMemberships,
      activeBusinessId,
      activeBusiness,
      activeRole,
      loadingWorkspaces,
      hasResolvedWorkspaces,
      workspaceError,
      selectBusiness,
      loadWorkspaces,
      registerCreatedWorkspace,
      updateActiveBusinessState,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside a WorkspaceProvider.');
  }
  return ctx;
}
