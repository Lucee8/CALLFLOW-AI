/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useWorkspace, WorkspaceProvider } from './context/WorkspaceContext';
import { AuthPage, type AuthScreenMode } from './modules/auth/AuthPage';
import { EmailVerificationPage } from './modules/auth/EmailVerificationPage';
import { DashboardApp } from './modules/dashboard/DashboardApp';
import { LandingPage } from './modules/landing/LandingPage';
import { OnboardingWizardPage } from './modules/onboarding/OnboardingWizardPage';
import {
  InvitationAcceptancePage,
  type PendingInviteParams,
} from './modules/onboarding/InvitationAcceptancePage';
import type { DashboardPageId } from './types/dashboard';

const PENDING_INVITE_STORAGE_KEY = 'callflow_pending_invite';

const VALID_DASHBOARD_PAGES: DashboardPageId[] = [
  'overview',
  'calls',
  'templates',
  'automations',
  'phone_numbers',
  'contacts',
  'analytics',
  'team',
  'settings',
  'billing',
];

type AppRoute =
  | { view: 'landing' }
  | { view: 'auth'; mode: AuthScreenMode }
  | { view: 'verify-email' }
  | { view: 'accept-invite'; invite: PendingInviteParams | null }
  | { view: 'onboarding'; allowExisting: boolean }
  | { view: 'dashboard'; dashboardPage: DashboardPageId };

function extractVerificationCodeFromUrl(): string | null {
  const searchParams = new URLSearchParams(window.location.search);
  const mode = searchParams.get('mode');
  const oobCode = searchParams.get('oobCode');
  if (mode === 'verifyEmail' && oobCode) {
    return oobCode;
  }

  const hashQueryIndex = window.location.hash.indexOf('?');
  if (hashQueryIndex !== -1) {
    const hashParams = new URLSearchParams(window.location.hash.slice(hashQueryIndex + 1));
    if (hashParams.get('mode') === 'verifyEmail' && hashParams.get('oobCode')) {
      return hashParams.get('oobCode');
    }
  }
  return null;
}

function extractInviteParamsFromUrl(): PendingInviteParams | null {
  const hashQueryIndex = window.location.hash.indexOf('?');
  if (hashQueryIndex !== -1) {
    const hashParams = new URLSearchParams(window.location.hash.slice(hashQueryIndex + 1));
    const biz = hashParams.get('businessId')?.trim();
    const inv = hashParams.get('inviteId')?.trim();
    if (biz && inv) {
      return { businessId: biz, inviteId: inv };
    }
  }

  const searchParams = new URLSearchParams(window.location.search);
  const biz = searchParams.get('businessId')?.trim();
  const inv = searchParams.get('inviteId')?.trim();
  if (biz && inv) {
    return { businessId: biz, inviteId: inv };
  }
  return null;
}

function readStoredPendingInvite(): PendingInviteParams | null {
  const fromUrl = extractInviteParamsFromUrl();
  if (fromUrl) {
    try {
      window.sessionStorage.setItem(PENDING_INVITE_STORAGE_KEY, JSON.stringify(fromUrl));
    } catch {
      // Ignore storage errors
    }
    return fromUrl;
  }
  try {
    const raw = window.sessionStorage.getItem(PENDING_INVITE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingInviteParams>;
    if (parsed.businessId && parsed.inviteId) {
      return { businessId: parsed.businessId, inviteId: parsed.inviteId };
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

function parseRouteFromHash(): AppRoute {
  const rawHash = window.location.hash.replace(/^#/, '');
  const [hashPath, hashQuery] = rawHash.split('?');
  if (hashPath === '/login') {
    return { view: 'auth', mode: 'login' };
  }
  if (hashPath === '/register') {
    return { view: 'auth', mode: 'register' };
  }
  if (hashPath === '/reset-password') {
    return { view: 'auth', mode: 'reset' };
  }
  if (hashPath === '/verify-email') {
    return { view: 'verify-email' };
  }
  if (hashPath === '/accept-invite') {
    const params = new URLSearchParams(hashQuery ?? '');
    const biz = params.get('businessId')?.trim();
    const inv = params.get('inviteId')?.trim();
    return {
      view: 'accept-invite',
      invite: biz && inv ? { businessId: biz, inviteId: inv } : null,
    };
  }
  if (hashPath === '/onboarding') {
    const params = new URLSearchParams(hashQuery ?? '');
    return { view: 'onboarding', allowExisting: params.get('new') === '1' };
  }
  if (hashPath.startsWith('/dashboard')) {
    const segment = hashPath.replace(/^\/dashboard\/?/, '') as DashboardPageId;
    const matched = VALID_DASHBOARD_PAGES.includes(segment) ? segment : 'overview';
    return { view: 'dashboard', dashboardPage: matched };
  }
  return { view: 'landing' };
}

function AppRouter() {
  const { user, emailVerified, loading: authLoading } = useAuth();
  const {
    memberships,
    pendingMemberships,
    hasResolvedWorkspaces,
    loadingWorkspaces,
    refreshWorkspaces,
  } = useWorkspace();

  const [pendingOobCode, setPendingOobCode] = useState<string | null>(
    extractVerificationCodeFromUrl
  );
  const [pendingInvite, setPendingInvite] = useState<PendingInviteParams | null>(
    readStoredPendingInvite
  );
  const [route, setRoute] = useState<AppRoute>(() => {
    if (extractVerificationCodeFromUrl()) {
      return { view: 'verify-email' };
    }
    return parseRouteFromHash();
  });

  useEffect(() => {
    function handleHashChange() {
      const next = parseRouteFromHash();
      if (next.view === 'accept-invite' && next.invite) {
        setPendingInvite(next.invite);
        try {
          window.sessionStorage.setItem(PENDING_INVITE_STORAGE_KEY, JSON.stringify(next.invite));
        } catch {
          // Ignore storage errors
        }
      }
      setRoute(next);
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const clearOobCodeFromUrl = useCallback(() => {
    setPendingOobCode(null);
    if (window.location.search.includes('oobCode')) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.hash}`
      );
    }
  }, []);

  const clearPendingInvite = useCallback(() => {
    setPendingInvite(null);
    try {
      window.sessionStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const navigateToDashboard = useCallback((page: DashboardPageId = 'overview') => {
    window.location.hash = `/dashboard/${page}`;
    setRoute({ view: 'dashboard', dashboardPage: page });
    window.scrollTo({ top: 0 });
  }, []);

  const navigateToAuth = useCallback((mode: AuthScreenMode = 'login') => {
    const targetHash =
      mode === 'register'
        ? '/register'
        : mode === 'reset'
          ? '/reset-password'
          : '/login';
    window.location.hash = targetHash;
    setRoute({ view: 'auth', mode });
    window.scrollTo({ top: 0 });
  }, []);

  const navigateToVerifyEmail = useCallback(() => {
    window.location.hash = '/verify-email';
    setRoute({ view: 'verify-email' });
    window.scrollTo({ top: 0 });
  }, []);

  const navigateToAcceptInvite = useCallback((invite?: PendingInviteParams | null) => {
    if (invite?.businessId && invite?.inviteId) {
      window.location.hash = `/accept-invite?businessId=${encodeURIComponent(
        invite.businessId
      )}&inviteId=${encodeURIComponent(invite.inviteId)}`;
      setRoute({ view: 'accept-invite', invite });
    } else {
      window.location.hash = '/accept-invite';
      setRoute({ view: 'accept-invite', invite: null });
    }
    window.scrollTo({ top: 0 });
  }, []);

  const navigateToOnboarding = useCallback((allowExisting = false) => {
    window.location.hash = allowExisting ? '/onboarding?new=1' : '/onboarding';
    setRoute({ view: 'onboarding', allowExisting });
    window.scrollTo({ top: 0 });
  }, []);

  const navigateToLanding = useCallback(() => {
    window.location.hash = '';
    setRoute({ view: 'landing' });
    window.scrollTo({ top: 0 });
  }, []);

  const handleAuthSuccess = useCallback(
    (signedInUser: User) => {
      if (!signedInUser.emailVerified) {
        navigateToVerifyEmail();
        return;
      }
      if (pendingInvite) {
        navigateToAcceptInvite(pendingInvite);
        return;
      }
      navigateToDashboard('overview');
    },
    [navigateToVerifyEmail, navigateToAcceptInvite, navigateToDashboard, pendingInvite]
  );

  const handleVerified = useCallback(async () => {
    await refreshWorkspaces();
  }, [refreshWorkspaces]);

  // Keep protected routes synchronized with user verification and membership/invitation status
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      if (route.view === 'verify-email' || route.view === 'onboarding') {
        navigateToAuth('login');
      }
      return;
    }

    if (!emailVerified) {
      if (
        route.view === 'auth' ||
        route.view === 'onboarding' ||
        route.view === 'accept-invite'
      ) {
        navigateToVerifyEmail();
      }
      return;
    }

    if (!hasResolvedWorkspaces || loadingWorkspaces) return;

    if (route.view === 'auth' || route.view === 'verify-email') {
      if (pendingInvite) {
        navigateToAcceptInvite(pendingInvite);
        return;
      }
      if (memberships.length === 0 && pendingMemberships.length > 0) {
        navigateToAcceptInvite(null);
        return;
      }
      if (memberships.length > 0) {
        navigateToDashboard('overview');
      } else {
        navigateToOnboarding(false);
      }
      return;
    }

    if (route.view === 'onboarding' && !route.allowExisting) {
      if (pendingInvite || (memberships.length === 0 && pendingMemberships.length > 0)) {
        navigateToAcceptInvite(pendingInvite);
        return;
      }
      if (memberships.length > 0) {
        navigateToDashboard('overview');
      }
    }
  }, [
    authLoading,
    user,
    emailVerified,
    hasResolvedWorkspaces,
    loadingWorkspaces,
    memberships.length,
    pendingMemberships.length,
    pendingInvite,
    route,
    navigateToAuth,
    navigateToVerifyEmail,
    navigateToAcceptInvite,
    navigateToDashboard,
    navigateToOnboarding,
  ]);

  if (route.view === 'dashboard') {
    return (
      <ProtectedRoute
        pendingOobCode={pendingOobCode}
        onClearOobCode={clearOobCodeFromUrl}
        pendingInvite={pendingInvite}
        onClearPendingInvite={clearPendingInvite}
        onCreateOwnWorkspace={() => {
          clearPendingInvite();
          navigateToOnboarding(true);
        }}
        onBackToLanding={navigateToLanding}
        onAuthenticated={handleAuthSuccess}
        onVerified={handleVerified}
        onWorkspaceCreated={() => navigateToDashboard('overview')}
      >
        <DashboardApp
          activePage={route.dashboardPage}
          onNavigate={(page) => navigateToDashboard(page)}
          onCreateNewBusiness={() => navigateToOnboarding(true)}
          onExitDashboard={navigateToLanding}
        />
      </ProtectedRoute>
    );
  }

  if (route.view === 'accept-invite') {
    if (authLoading || (user && emailVerified && (!hasResolvedWorkspaces || loadingWorkspaces))) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#090C10] px-6 text-center text-[#F3F6FA]">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#CBD5E1]">
            Preparing workspace invitation...
          </p>
        </div>
      );
    }

    if (!user) {
      return (
        <AuthPage
          initialMode="login"
          redirectNotice="Sign in or create an account with your invited email address to accept your workspace invitation."
          onAuthSuccess={handleAuthSuccess}
          onBackToLanding={navigateToLanding}
        />
      );
    }

    if (!emailVerified) {
      return (
        <EmailVerificationPage
          pendingOobCode={pendingOobCode}
          onClearOobCode={clearOobCodeFromUrl}
          onVerified={() => {
            void handleVerified();
          }}
          onBackToLanding={navigateToLanding}
        />
      );
    }

    return (
      <InvitationAcceptancePage
        initialInvite={route.invite ?? pendingInvite}
        onClearPendingInvite={clearPendingInvite}
        onAccepted={() => navigateToDashboard('overview')}
        onCreateOwnWorkspace={() => {
          clearPendingInvite();
          navigateToOnboarding(true);
        }}
        onBackToDashboard={
          memberships.length > 0 ? () => navigateToDashboard('overview') : undefined
        }
        onBackToLanding={navigateToLanding}
      />
    );
  }

  if (route.view === 'verify-email') {
    if (authLoading || (user && emailVerified && (!hasResolvedWorkspaces || loadingWorkspaces))) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#090C10] px-6 text-center text-[#F3F6FA]">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#CBD5E1]">
            Verifying your account and workspace status...
          </p>
        </div>
      );
    }

    if (!user) {
      return (
        <AuthPage
          initialMode="login"
          redirectNotice="Sign in to view or resend your email verification link."
          onAuthSuccess={handleAuthSuccess}
          onBackToLanding={navigateToLanding}
        />
      );
    }

    return (
      <EmailVerificationPage
        pendingOobCode={pendingOobCode}
        onClearOobCode={clearOobCodeFromUrl}
        onVerified={() => {
          void handleVerified();
        }}
        onBackToLanding={navigateToLanding}
      />
    );
  }

  if (route.view === 'onboarding') {
    if (authLoading || (user && emailVerified && (!hasResolvedWorkspaces || loadingWorkspaces))) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#090C10] px-6 text-center text-[#F3F6FA]">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#CBD5E1]">
            Preparing business onboarding...
          </p>
        </div>
      );
    }

    if (!user) {
      return (
        <AuthPage
          initialMode="login"
          redirectNotice="Sign in to complete business onboarding."
          onAuthSuccess={handleAuthSuccess}
          onBackToLanding={navigateToLanding}
        />
      );
    }

    if (!emailVerified) {
      return (
        <EmailVerificationPage
          pendingOobCode={pendingOobCode}
          onClearOobCode={clearOobCodeFromUrl}
          onVerified={() => {
            void handleVerified();
          }}
          onBackToLanding={navigateToLanding}
        />
      );
    }

    return (
      <OnboardingWizardPage
        allowCancelToDashboard={memberships.length > 0}
        onCancelToDashboard={() => navigateToDashboard('overview')}
        onWorkspaceCreated={() => navigateToDashboard('overview')}
        onBackToLanding={navigateToLanding}
      />
    );
  }

  if (route.view === 'auth') {
    if (user && !emailVerified) {
      return (
        <EmailVerificationPage
          pendingOobCode={pendingOobCode}
          onClearOobCode={clearOobCodeFromUrl}
          onVerified={() => {
            void handleVerified();
          }}
          onBackToLanding={navigateToLanding}
        />
      );
    }

    if (user && emailVerified) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#090C10] px-6 text-center text-[#F3F6FA]">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#CBD5E1]">
            Redirecting to your workspace...
          </p>
        </div>
      );
    }

    return (
      <AuthPage
        key={route.mode}
        initialMode={route.mode}
        redirectNotice={
          pendingInvite
            ? 'Sign in or create an account with your invited email address to accept your workspace invitation.'
            : undefined
        }
        onAuthSuccess={handleAuthSuccess}
        onBackToLanding={navigateToLanding}
      />
    );
  }

  return (
    <LandingPage
      onOpenDashboard={() => {
        if (!user) {
          navigateToAuth('login');
          return;
        }
        if (!emailVerified) {
          navigateToVerifyEmail();
          return;
        }
        if (pendingInvite || (hasResolvedWorkspaces && memberships.length === 0 && pendingMemberships.length > 0)) {
          navigateToAcceptInvite(pendingInvite);
          return;
        }
        if (hasResolvedWorkspaces && memberships.length === 0) {
          navigateToOnboarding(false);
          return;
        }
        navigateToDashboard('overview');
      }}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <AppRouter />
      </WorkspaceProvider>
    </AuthProvider>
  );
}
