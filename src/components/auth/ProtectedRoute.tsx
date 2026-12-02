import type { ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { AlertTriangle, Building2, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { AuthPage } from '../../modules/auth/AuthPage';
import { EmailVerificationPage } from '../../modules/auth/EmailVerificationPage';
import {
  InvitationAcceptancePage,
  type PendingInviteParams,
} from '../../modules/onboarding/InvitationAcceptancePage';
import { OnboardingWizardPage } from '../../modules/onboarding/OnboardingWizardPage';

interface ProtectedRouteProps {
  pendingOobCode?: string | null;
  onClearOobCode?: () => void;
  pendingInvite?: PendingInviteParams | null;
  onClearPendingInvite?: () => void;
  onCreateOwnWorkspace?: () => void;
  onBackToLanding: () => void;
  onAuthenticated: (user: User) => void;
  onVerified: () => void;
  onWorkspaceCreated: () => void;
  children: ReactNode;
}

export function ProtectedRoute({
  pendingOobCode,
  onClearOobCode,
  pendingInvite,
  onClearPendingInvite,
  onCreateOwnWorkspace,
  onBackToLanding,
  onAuthenticated,
  onVerified,
  onWorkspaceCreated,
  children,
}: ProtectedRouteProps) {
  const { user, emailVerified, loading: authLoading, logout } = useAuth();
  const {
    memberships,
    pendingMemberships,
    activeBusinessId,
    activeBusiness,
    loadingWorkspaces,
    hasResolvedWorkspaces,
    workspaceError,
    selectBusiness,
    refreshWorkspaces,
  } = useWorkspace();

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090C10] px-6 text-center text-[#F3F6FA]">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-400" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-[#CBD5E1]">
          Checking workspace authentication...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        initialMode="login"
        redirectNotice="Sign in with your CALLFLOW account to access the Business Dashboard."
        onAuthSuccess={onAuthenticated}
        onBackToLanding={onBackToLanding}
      />
    );
  }

  if (!emailVerified) {
    return (
      <EmailVerificationPage
        pendingOobCode={pendingOobCode}
        onClearOobCode={onClearOobCode}
        onVerified={onVerified}
        onBackToLanding={onBackToLanding}
      />
    );
  }

  if (!hasResolvedWorkspaces || (loadingWorkspaces && !activeBusiness)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090C10] px-6 text-center text-[#F3F6FA]">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-400" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-[#CBD5E1]">
          Loading your authorized business workspaces...
        </p>
      </div>
    );
  }

  if (memberships.length === 0) {
    if (pendingInvite || pendingMemberships.length > 0) {
      return (
        <InvitationAcceptancePage
          initialInvite={pendingInvite}
          onClearPendingInvite={() => onClearPendingInvite?.()}
          onAccepted={() => onWorkspaceCreated()}
          onCreateOwnWorkspace={() => onCreateOwnWorkspace?.()}
          onBackToLanding={onBackToLanding}
        />
      );
    }

    return (
      <OnboardingWizardPage
        onWorkspaceCreated={onWorkspaceCreated}
        onBackToLanding={onBackToLanding}
      />
    );
  }

  if (workspaceError || !activeBusiness) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090C10] px-6 text-[#F3F6FA]">
        <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#10151D] p-6 sm:p-8">
          <div className="flex items-center gap-2.5 text-amber-400">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h1 className="font-display text-lg font-bold text-[#F3F6FA]">
              Workspace Unavailable
            </h1>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1]">
            {workspaceError ??
              'Unable to load the selected business workspace. It may be suspended or unreachable.'}
          </p>

          {memberships.length > 1 && (
            <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#94A3B8]">
                Switch to another authorized business:
              </p>
              <div className="space-y-1.5">
                {memberships.map((m) => (
                  <button
                    key={m.businessId}
                    type="button"
                    onClick={() => void selectBusiness(m.businessId)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      m.businessId === activeBusinessId
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                        : 'border-white/10 bg-[#090C10] text-[#E2E8F0] hover:border-white/25'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate font-medium">
                      <Building2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span className="truncate">{m.businessName}</span>
                    </span>
                    <span className="font-mono text-[11px] uppercase text-[#94A3B8]">{m.role}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void refreshWorkspaces(activeBusinessId ?? undefined)}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] hover:bg-emerald-400 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#090C10] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
