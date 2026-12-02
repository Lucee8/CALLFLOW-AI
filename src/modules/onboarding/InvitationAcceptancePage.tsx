import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  LogOut,
  MailCheck,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  acceptBusinessInvitation,
  acceptPendingMembership,
  formatFirestoreUserMessage,
  getBusinessInvitationForInvitee,
} from '../../services/firestore/businessService';
import type {
  BusinessInvitationDocument,
  TenantRole,
  UserBusinessMembershipDocument,
} from '../../types/firestore';

export interface PendingInviteParams {
  businessId: string;
  inviteId: string;
}

interface InvitationAcceptancePageProps {
  initialInvite?: PendingInviteParams | null;
  onClearPendingInvite: () => void;
  onAccepted: (businessId: string) => void;
  onCreateOwnWorkspace: () => void;
  onBackToDashboard?: () => void;
  onBackToLanding: () => void;
}

const ROLE_LABELS: Record<TenantRole, string> = {
  owner: 'Owner',
  admin: 'Administrator',
  manager: 'Manager',
  agent: 'Agent',
};

function parseInviteInput(
  rawBusinessOrUrl: string,
  rawInviteId: string
): { businessId: string; inviteId: string } | null {
  const trimmedFirst = rawBusinessOrUrl.trim();
  const trimmedInvite = rawInviteId.trim();

  if (trimmedFirst.includes('businessId=') && trimmedFirst.includes('inviteId=')) {
    const queryPart = trimmedFirst.includes('?')
      ? trimmedFirst.slice(trimmedFirst.indexOf('?') + 1)
      : trimmedFirst;
    const params = new URLSearchParams(queryPart);
    const biz = params.get('businessId')?.trim();
    const inv = params.get('inviteId')?.trim();
    if (biz && inv) {
      return { businessId: biz, inviteId: inv };
    }
  }

  if (trimmedFirst && trimmedInvite) {
    return { businessId: trimmedFirst, inviteId: trimmedInvite };
  }
  return null;
}

export function InvitationAcceptancePage({
  initialInvite,
  onClearPendingInvite,
  onAccepted,
  onCreateOwnWorkspace,
  onBackToDashboard,
  onBackToLanding,
}: InvitationAcceptancePageProps) {
  const { user, emailVerified, logout } = useAuth();
  const {
    memberships,
    pendingMemberships,
    registerCreatedWorkspace,
  } = useWorkspace();

  const [lookupBusinessId, setLookupBusinessId] = useState(initialInvite?.businessId ?? '');
  const [lookupInviteId, setLookupInviteId] = useState(initialInvite?.inviteId ?? '');
  const [loadingInvite, setLoadingInvite] = useState(false);
  const [loadedInvite, setLoadedInvite] = useState<BusinessInvitationDocument | null>(null);
  const [inviteError, setInviteError] = useState('');
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const loadInviteDetails = useCallback(
    async (businessId: string, inviteId: string) => {
      if (!user) {
        setInviteError('Sign in with your invited email account to view this invitation.');
        return;
      }
      if (!emailVerified) {
        setInviteError('Verify your email address before viewing or accepting this invitation.');
        return;
      }

      setLoadingInvite(true);
      setInviteError('');
      setLoadedInvite(null);

      try {
        const invite = await getBusinessInvitationForInvitee(businessId, inviteId);
        if (!invite) {
          setInviteError(
            'This invitation link is invalid or does not exist. Verify the Business ID and Invitation ID with your workspace administrator.'
          );
          return;
        }
        if (invite.status === 'accepted') {
          setInviteError('This invitation has already been accepted.');
          return;
        }
        if (invite.status === 'revoked') {
          setInviteError('This invitation was revoked by a workspace administrator.');
          return;
        }
        if (invite.status !== 'pending') {
          setInviteError('This invitation is no longer pending.');
          return;
        }
        setLoadedInvite(invite);
      } catch (err) {
        const msg = formatFirestoreUserMessage(err);
        if (msg.toLowerCase().includes('permission denied')) {
          setInviteError(
            `Unable to open this invitation as ${user.email ?? 'current user'}. Confirm you are signed in with the exact verified email address invited, and that the invitation is still pending (not revoked or already accepted).`
          );
        } else {
          setInviteError(msg);
        }
      } finally {
        setLoadingInvite(false);
      }
    },
    [user, emailVerified]
  );

  useEffect(() => {
    if (initialInvite?.businessId && initialInvite?.inviteId) {
      setLookupBusinessId(initialInvite.businessId);
      setLookupInviteId(initialInvite.inviteId);
      if (user && emailVerified) {
        void loadInviteDetails(initialInvite.businessId, initialInvite.inviteId);
      }
    }
  }, [initialInvite, user, emailVerified, loadInviteDetails]);

  async function handleManualLookup(e: FormEvent) {
    e.preventDefault();
    const parsed = parseInviteInput(lookupBusinessId, lookupInviteId);
    if (!parsed) {
      setInviteError('Enter both a valid Business ID and Invitation ID (or paste the full invite URL).');
      return;
    }
    setLookupBusinessId(parsed.businessId);
    setLookupInviteId(parsed.inviteId);
    await loadInviteDetails(parsed.businessId, parsed.inviteId);
  }

  async function handleAcceptEmailInvitation() {
    if (!loadedInvite || !user || !emailVerified || acceptingId) return;
    setAcceptingId(loadedInvite.id);
    setInviteError('');

    try {
      await acceptBusinessInvitation({
        businessId: loadedInvite.businessId,
        inviteId: loadedInvite.id,
        uid: user.uid,
        email: user.email || loadedInvite.email,
        fullName: user.displayName || loadedInvite.fullName,
      });

      onClearPendingInvite();
      setSuccessMessage(
        `Joined ${loadedInvite.businessName} as ${ROLE_LABELS[loadedInvite.role]}. Loading your workspace...`
      );
      await registerCreatedWorkspace(loadedInvite.businessId);
      onAccepted(loadedInvite.businessId);
    } catch (err) {
      setInviteError(formatFirestoreUserMessage(err));
      setAcceptingId(null);
    }
  }

  async function handleAcceptUidMembership(membership: UserBusinessMembershipDocument) {
    if (!user || !emailVerified || acceptingId) return;
    setAcceptingId(membership.businessId);
    setInviteError('');

    try {
      await acceptPendingMembership(membership.businessId, user.uid);
      onClearPendingInvite();
      setSuccessMessage(
        `Joined ${membership.businessName} as ${ROLE_LABELS[membership.role]}. Loading your workspace...`
      );
      await registerCreatedWorkspace(membership.businessId);
      onAccepted(membership.businessId);
    } catch (err) {
      setInviteError(formatFirestoreUserMessage(err));
      setAcceptingId(null);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  }

  const emailMatchesInvite =
    loadedInvite &&
    user?.email &&
    user.email.trim().toLowerCase() === loadedInvite.email.trim().toLowerCase();

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#090C10] px-4 py-8 text-[#F3F6FA] sm:px-6">
      <div className="mx-auto flex w-full max-w-[920px] items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToLanding}
          className="font-display text-lg font-bold tracking-tight text-[#F3F6FA] cursor-pointer"
        >
          CALLFLOW
        </button>

        <div className="flex items-center gap-4 text-xs">
          {memberships.length > 0 && onBackToDashboard && (
            <button
              type="button"
              onClick={() => {
                onClearPendingInvite();
                onBackToDashboard();
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-[#CBD5E1] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Dashboard</span>
            </button>
          )}
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-[#94A3B8] hover:text-white disabled:opacity-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      <main className="mx-auto my-8 w-full max-w-[640px] space-y-6">
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 sm:p-8">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <UserPlus className="h-5 w-5" aria-hidden="true" />
            <span className="font-mono text-xs uppercase tracking-wider">
              Workspace Invitation
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
            Join an Existing CALLFLOW Workspace
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            Accepting an invitation grants verified role access to the inviting business without
            creating a separate workspace.
          </p>

          {user && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#090C10] px-4 py-3 text-xs">
              <div className="min-w-0">
                <p className="text-[#94A3B8]">Signed in as</p>
                <p className="truncate font-mono text-[#F3F6FA]">{user.email}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  emailVerified ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{emailVerified ? 'Email Verified' : 'Verification Required'}</span>
              </span>
            </div>
          )}

          {successMessage && (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          {inviteError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{inviteError}</span>
            </div>
          )}

          {/* Direct UID-Targeted Pending Memberships */}
          {pendingMemberships.length > 0 && (
            <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                Pending Team Memberships ({pendingMemberships.length})
              </h2>
              <div className="space-y-2.5">
                {pendingMemberships.map((membership) => (
                  <div
                    key={membership.businessId}
                    className="flex flex-col gap-3 rounded-lg border border-white/10 bg-[#090C10] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                        <p className="truncate text-sm font-semibold text-[#F3F6FA]">
                          {membership.businessName}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-[#94A3B8]">
                        Assigned role:{' '}
                        <span className="font-medium text-emerald-300">
                          {ROLE_LABELS[membership.role]}
                        </span>
                        <span className="mx-1.5 text-white/20">·</span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {membership.businessId}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(acceptingId) || !emailVerified}
                      onClick={() => void handleAcceptUidMembership(membership)}
                      className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                    >
                      {acceptingId === membership.businessId ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>Joining...</span>
                        </>
                      ) : (
                        <span>Accept &amp; Join</span>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Email Invitation Card */}
          {loadingInvite && (
            <div className="mt-6 flex items-center gap-3 rounded-lg border border-white/10 bg-[#090C10] p-4 text-xs text-[#CBD5E1]">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" aria-hidden="true" />
              <span>Checking invitation status with Firestore...</span>
            </div>
          )}

          {loadedInvite && !loadingInvite && (
            <div className="mt-6 rounded-lg border border-emerald-500/25 bg-[#090C10] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                    Verified Pending Invitation
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-[#F3F6FA]">
                    {loadedInvite.businessName}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{ROLE_LABELS[loadedInvite.role]}</span>
                </span>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-[#94A3B8]">Invited Name</dt>
                  <dd className="mt-0.5 font-medium text-[#F3F6FA]">{loadedInvite.fullName}</dd>
                </div>
                <div>
                  <dt className="text-[#94A3B8]">Invited Email</dt>
                  <dd className="mt-0.5 font-mono text-[#F3F6FA]">{loadedInvite.email}</dd>
                </div>
              </dl>

              {!emailMatchesInvite ? (
                <p className="mt-4 text-xs text-rose-300">
                  Signed-in email ({user?.email}) does not match {loadedInvite.email}. Sign out and
                  sign in with the invited email to accept.
                </p>
              ) : (
                <button
                  type="button"
                  disabled={Boolean(acceptingId) || !emailVerified}
                  onClick={() => void handleAcceptEmailInvitation()}
                  className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                >
                  {acceptingId === loadedInvite.id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Accepting Invitation...</span>
                    </>
                  ) : (
                    <span>Accept Invitation &amp; Open Workspace</span>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Manual Lookup Fallback */}
          {!loadedInvite && (
            <form onSubmit={handleManualLookup} className="mt-6 space-y-3 border-t border-white/10 pt-5">
              <p className="text-xs font-medium text-[#CBD5E1]">
                Have an invitation link or code?
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="invite-biz-id" className="block text-[11px] text-[#94A3B8]">
                    Business ID (or paste full invite URL)
                  </label>
                  <input
                    id="invite-biz-id"
                    type="text"
                    value={lookupBusinessId}
                    onChange={(e) => setLookupBusinessId(e.target.value)}
                    placeholder="biz_aarav_dental_..."
                    className="mt-1 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="invite-id-input" className="block text-[11px] text-[#94A3B8]">
                    Invitation ID
                  </label>
                  <input
                    id="invite-id-input"
                    type="text"
                    value={lookupInviteId}
                    onChange={(e) => setLookupInviteId(e.target.value)}
                    placeholder="inv_..."
                    className="mt-1 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loadingInvite}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-white/15 bg-[#090C10] px-4 py-2 text-xs font-medium text-[#F3F6FA] hover:border-white/30 disabled:opacity-50 cursor-pointer"
              >
                <span>Load Invitation</span>
              </button>
            </form>
          )}

          {memberships.length === 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs">
              <span className="text-[#94A3B8]">
                Not joining an existing team right now?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearPendingInvite();
                  onCreateOwnWorkspace();
                }}
                className="font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
              >
                Create a new business workspace instead
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[920px] text-center text-[11px] text-[#64748B]">
        CALLFLOW Team Access · Verified-email invitation acceptance enforced by Firestore Security Rules
      </footer>
    </div>
  );
}
