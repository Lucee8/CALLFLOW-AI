import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserX,
} from 'lucide-react';
import { Modal } from '../../../components/dashboard/ui/Modal';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import { useAuth } from '../../../context/AuthContext';
import { useWorkspace } from '../../../context/WorkspaceContext';
import {
  createBusinessInvitation,
  formatFirestoreUserMessage,
  generateInvitationId,
  getBusinessMember,
  listBusinessInvitations,
  listBusinessMembers,
  removeBusinessMember,
  revokeBusinessInvitation,
  updateBusinessMemberRole,
  updateBusinessMemberStatus,
} from '../../../services/firestore/businessService';
import type {
  BusinessInvitationDocument,
  BusinessMembershipDocument,
  FirestoreDateValue,
  TenantRole,
} from '../../../types/firestore';

type InvitableRole = Exclude<TenantRole, 'owner'>;

type PendingConfirmation =
  | {
      type: 'suspend';
      member: BusinessMembershipDocument;
      nextStatus: 'active' | 'suspended';
    }
  | {
      type: 'remove';
      member: BusinessMembershipDocument;
    }
  | {
      type: 'revoke_invite';
      invite: BusinessInvitationDocument;
    };

const ROLE_LABELS: Record<TenantRole, string> = {
  owner: 'Owner',
  admin: 'Administrator',
  manager: 'Manager',
  agent: 'Agent',
};

const ROLE_DESCRIPTIONS: Array<{
  role: string;
  summary: string;
}> = [
  {
    role: 'Owner',
    summary:
      'Full workspace control including assigning Administrators, managing roles, billing, and business profile settings.',
  },
  {
    role: 'Administrator',
    summary:
      'Manage team invitations and Manager/Agent roles, virtual numbers, templates, automations, and billing views.',
  },
  {
    role: 'Manager',
    summary:
      'Manage WhatsApp templates, automation rules, customer contacts, and view calls and analytics. Cannot manage team PII or invites.',
  },
  {
    role: 'Agent',
    summary:
      'View call history, manage customer contacts/notes, and view personal membership status. No team or automation edits.',
  },
];

function formatFirestoreDate(value: FirestoreDateValue | undefined): string {
  if (!value) return '—';
  let date: Date;
  if (typeof value === 'string') {
    date = new Date(value);
  } else if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    date = value.toDate();
  } else {
    return '—';
  }
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function buildInviteShareUrl(businessId: string, inviteId: string): string {
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  return `${base}#/accept-invite?businessId=${encodeURIComponent(
    businessId
  )}&inviteId=${encodeURIComponent(inviteId)}`;
}

export function TeamPage() {
  const { user } = useAuth();
  const { activeBusiness, activeBusinessId, activeRole } = useWorkspace();

  const canManageTeam = activeRole === 'owner' || activeRole === 'admin';
  const isOwnerCaller = activeRole === 'owner';

  const [members, setMembers] = useState<BusinessMembershipDocument[]>([]);
  const [invitations, setInvitations] = useState<BusinessInvitationDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState<{
    message: string;
    inviteUrl?: string;
  } | null>(null);

  // Invite modal state
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<InvitableRole>('agent');
  const [formError, setFormError] = useState('');
  const [submittingInvite, setSubmittingInvite] = useState(false);

  // Mutation / confirmation state
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<PendingConfirmation | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);

  const loadTeamData = useCallback(
    async (isBackgroundRefresh = false) => {
      if (!activeBusinessId || !user) {
        setMembers([]);
        setInvitations([]);
        setLoading(false);
        return;
      }

      if (isBackgroundRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setLoadError('');

      try {
        if (canManageTeam) {
          const [loadedMembers, loadedInvites] = await Promise.all([
            listBusinessMembers(activeBusinessId),
            listBusinessInvitations(activeBusinessId),
          ]);
          const roleOrder: Record<TenantRole, number> = {
            owner: 0,
            admin: 1,
            manager: 2,
            agent: 3,
          };
          loadedMembers.sort((a, b) => {
            const rankDiff = (roleOrder[a.role] ?? 9) - (roleOrder[b.role] ?? 9);
            if (rankDiff !== 0) return rankDiff;
            return a.fullName.localeCompare(b.fullName);
          });
          setMembers(loadedMembers);
          setInvitations(loadedInvites);
        } else {
          // Manager & Agent roles can read only their own canonical member doc under firestore.rules
          const selfMember = await getBusinessMember(activeBusinessId, user.uid);
          setMembers(selfMember ? [selfMember] : []);
          setInvitations([]);
        }
      } catch (err) {
        setLoadError(formatFirestoreUserMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeBusinessId, user, canManageTeam]
  );

  useEffect(() => {
    void loadTeamData(false);
  }, [loadTeamData]);

  const pendingInvitations = useMemo(
    () => invitations.filter((inv) => inv.status === 'pending'),
    [invitations]
  );

  const pastInvitations = useMemo(
    () => invitations.filter((inv) => inv.status !== 'pending'),
    [invitations]
  );

  async function handleCopyInviteLink(businessId: string, inviteId: string) {
    const url = buildInviteShareUrl(businessId, inviteId);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInviteId(inviteId);
      window.setTimeout(() => {
        setCopiedInviteId((prev) => (prev === inviteId ? null : prev));
      }, 2500);
    } catch {
      setActionNotice({
        message: 'Copy the invitation link manually from below:',
        inviteUrl: url,
      });
    }
  }

  function openInviteModal() {
    setFormError('');
    setFullName('');
    setEmail('');
    setRole('agent');
    setIsInviteOpen(true);
  }

  async function handleInviteSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activeBusiness || !activeBusinessId || !user || !canManageTeam) return;

    const trimmedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setFormError('Enter team member full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (!['admin', 'manager', 'agent'].includes(role)) {
      setFormError('Select a valid workspace role.');
      return;
    }
    if (role === 'admin' && !isOwnerCaller) {
      setFormError('Only the workspace Owner can invite Administrators.');
      return;
    }

    const existingMember = members.find(
      (m) => m.email.trim().toLowerCase() === normalizedEmail
    );
    if (existingMember) {
      setFormError(
        existingMember.role === 'owner'
          ? 'The workspace Owner already has full access and cannot be invited.'
          : 'This email address is already a member of this workspace.'
      );
      return;
    }

    if (
      pendingInvitations.some(
        (inv) => inv.email.trim().toLowerCase() === normalizedEmail
      )
    ) {
      setFormError('A pending invitation already exists for this email address.');
      return;
    }

    setSubmittingInvite(true);
    setFormError('');
    setActionError('');

    const newInviteId = generateInvitationId();
    try {
      await createBusinessInvitation({
        inviteId: newInviteId,
        businessId: activeBusinessId,
        businessName: activeBusiness.name,
        email: normalizedEmail,
        fullName: trimmedName,
        role,
        invitedByUid: user.uid,
      });

      const inviteUrl = buildInviteShareUrl(activeBusinessId, newInviteId);
      setIsInviteOpen(false);
      setActionNotice({
        message: `Pending invitation created for ${normalizedEmail} (${ROLE_LABELS[role]}). Automated email delivery is not configured yet—share the invite link below so they can verify their email and accept.`,
        inviteUrl,
      });
      await loadTeamData(true);
    } catch (err) {
      setFormError(formatFirestoreUserMessage(err));
    } finally {
      setSubmittingInvite(false);
    }
  }

  async function handleRoleChange(member: BusinessMembershipDocument, nextRole: InvitableRole) {
    if (!activeBusiness || !activeBusinessId || !user || !canManageTeam) return;
    if (member.uid === activeBusiness.ownerUid || member.role === 'owner') return;
    if (member.uid === user.uid) return;
    if (!isOwnerCaller && (member.role === 'admin' || nextRole === 'admin')) {
      setActionError('Only the workspace Owner can assign or modify Administrator roles.');
      return;
    }
    if (member.role === nextRole) return;

    setBusyUid(member.uid);
    setActionError('');
    setActionNotice(null);

    try {
      await updateBusinessMemberRole(activeBusinessId, member.uid, nextRole);
      setActionNotice({
        message: `Updated ${member.fullName}'s role to ${ROLE_LABELS[nextRole]}.`,
      });
      await loadTeamData(true);
    } catch (err) {
      setActionError(formatFirestoreUserMessage(err));
    } finally {
      setBusyUid(null);
    }
  }

  async function handleExecuteConfirmation() {
    if (!confirmation || !activeBusinessId || !canManageTeam) return;
    setConfirmBusy(true);
    setActionError('');
    setActionNotice(null);

    try {
      if (confirmation.type === 'suspend') {
        await updateBusinessMemberStatus(
          activeBusinessId,
          confirmation.member.uid,
          confirmation.nextStatus
        );
        setActionNotice({
          message:
            confirmation.nextStatus === 'suspended'
              ? `${confirmation.member.fullName} has been deactivated.`
              : `${confirmation.member.fullName} has been reactivated.`,
        });
      } else if (confirmation.type === 'remove') {
        await removeBusinessMember(activeBusinessId, confirmation.member.uid);
        setActionNotice({
          message: `${confirmation.member.fullName} was removed from ${activeBusiness?.name ?? 'the workspace'}.`,
        });
      } else if (confirmation.type === 'revoke_invite') {
        await revokeBusinessInvitation(activeBusinessId, confirmation.invite.id);
        setActionNotice({
          message: `Invitation for ${confirmation.invite.email} was revoked.`,
        });
      }
      setConfirmation(null);
      await loadTeamData(true);
    } catch (err) {
      setActionError(formatFirestoreUserMessage(err));
      setConfirmation(null);
    } finally {
      setConfirmBusy(false);
    }
  }

  if (!activeBusiness || !activeBusinessId) {
    return (
      <EmptyStateCard
        title="No active business workspace selected"
        description="Select or create a business workspace to view team members and invitations."
      />
    );
  }

  if (loading) {
    return <LoadingSkeleton variant="table" />;
  }

  if (loadError) {
    return (
      <ErrorStateCard
        title="Unable to load team members"
        description={loadError}
        onRetry={() => void loadTeamData(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
              Team Members
            </h1>
            <span className="font-mono text-xs text-[#94A3B8]">
              {members.length} {members.length === 1 ? 'member' : 'members'}
              {canManageTeam && pendingInvitations.length > 0
                ? ` · ${pendingInvitations.length} pending ${
                    pendingInvitations.length === 1 ? 'invite' : 'invites'
                  }`
                : ''}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Manage role-based workspace access for {activeBusiness.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadTeamData(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#10151D] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-white/30 hover:text-white disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          {canManageTeam && (
            <button
              type="button"
              onClick={openInviteModal}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Invite Member</span>
            </button>
          )}
        </div>
      </div>

      {/* Role Scoped Notice for Manager / Agent */}
      {!canManageTeam && (
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#10151D] p-4 text-xs leading-relaxed text-[#CBD5E1]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#F3F6FA]">
              Scoped Team Access ({activeRole ? ROLE_LABELS[activeRole] : 'Member'})
            </p>
            <p className="mt-1 text-[#94A3B8]">
              Under CALLFLOW Firestore security rules, viewing teammate email addresses, listing all
              members, and managing invitations or roles are restricted to Owners and Administrators.
              Your own verified workspace membership is shown below.
            </p>
          </div>
        </div>
      )}

      {/* Action Feedback Banners */}
      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {actionNotice && (
        <div className="space-y-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-100">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <span className="leading-relaxed">{actionNotice.message}</span>
          </div>
          {actionNotice.inviteUrl && (
            <div className="flex flex-col gap-2 rounded-lg border border-white/10 bg-[#090C10] p-3 sm:flex-row sm:items-center sm:justify-between">
              <code className="truncate font-mono text-[11px] text-[#CBD5E1]">
                {actionNotice.inviteUrl}
              </code>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(actionNotice.inviteUrl!);
                    setCopiedInviteId('latest');
                    window.setTimeout(() => setCopiedInviteId(null), 2500);
                  } catch {
                    // Fallback: link remains selectable above
                  }
                }}
                className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-1 text-[11px] font-semibold text-[#041B15] hover:bg-emerald-400 cursor-pointer"
              >
                {copiedInviteId === 'latest' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copied Link</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Invite Link</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Real Team Members Table */}
      {members.length === 0 ? (
        <EmptyStateCard
          title="No team members found"
          description="No membership records were found for this workspace."
          actionLabel={canManageTeam ? 'Invite First Member' : undefined}
          onAction={canManageTeam ? openInviteModal : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#10151D]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#090C10]/60 text-[#94A3B8]">
                  <th className="px-5 py-3 font-medium">Member</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Joined / Invited</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {members.map((member) => {
                  const isTargetOwner =
                    member.uid === activeBusiness.ownerUid || member.role === 'owner';
                  const isSelf = member.uid === user?.uid;
                  const canEditTarget =
                    canManageTeam &&
                    !isTargetOwner &&
                    !isSelf &&
                    (isOwnerCaller || member.role !== 'admin');
                  const isRowBusy = busyUid === member.uid;

                  return (
                    <tr key={member.uid} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-[#F3F6FA]">{member.fullName}</p>
                          {isSelf && (
                            <span className="font-mono text-[10px] uppercase text-emerald-400">
                              (You)
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#94A3B8]">{member.email}</p>
                      </td>

                      <td className="px-5 py-4">
                        {isTargetOwner ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Owner</span>
                          </span>
                        ) : canEditTarget ? (
                          <select
                            aria-label={`Role for ${member.fullName}`}
                            disabled={isRowBusy}
                            value={member.role}
                            onChange={(e) =>
                              void handleRoleChange(member, e.target.value as InvitableRole)
                            }
                            className="rounded-md border border-white/15 bg-[#090C10] px-2.5 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none disabled:opacity-50"
                          >
                            {isOwnerCaller && <option value="admin">Administrator</option>}
                            <option value="manager">Manager</option>
                            <option value="agent">Agent</option>
                          </select>
                        ) : (
                          <span className="font-medium text-[#E2E8F0]">
                            {ROLE_LABELS[member.role]}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {member.status === 'active' && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Active</span>
                          </span>
                        )}
                        {member.status === 'invited' && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-amber-400">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Invited (Awaiting Acceptance)</span>
                          </span>
                        )}
                        {member.status === 'suspended' && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-rose-400">
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Suspended</span>
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {member.joinedAt
                          ? formatFirestoreDate(member.joinedAt)
                          : `Invited ${formatFirestoreDate(member.invitedAt)}`}
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {isTargetOwner ? (
                          <span className="text-[11px] text-[#64748B]">Primary Owner</span>
                        ) : isSelf ? (
                          <span className="text-[11px] text-[#64748B]">Current Session</span>
                        ) : !canEditTarget ? (
                          <span className="text-[11px] text-[#64748B]">View Only</span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            {member.status === 'suspended' ? (
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() =>
                                  setConfirmation({
                                    type: 'suspend',
                                    member,
                                    nextStatus: 'active',
                                  })
                                }
                                className="rounded-md border border-white/10 bg-[#090C10] px-2.5 py-1 text-xs text-emerald-300 hover:border-emerald-500/30 hover:bg-emerald-500/10 disabled:opacity-50 cursor-pointer"
                              >
                                Reactivate
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() =>
                                  setConfirmation({
                                    type: 'suspend',
                                    member,
                                    nextStatus: 'suspended',
                                  })
                                }
                                className="rounded-md border border-white/10 bg-[#090C10] px-2.5 py-1 text-xs text-[#CBD5E1] hover:bg-white/5 disabled:opacity-50 cursor-pointer"
                              >
                                Deactivate
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isRowBusy}
                              onClick={() => setConfirmation({ type: 'remove', member })}
                              aria-label={`Remove ${member.fullName}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-[#090C10] text-[#94A3B8] hover:border-rose-500/30 hover:text-rose-400 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pending & Recent Invitations Section (Owner & Admin Only) */}
      {canManageTeam && (
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
                Invitations
              </h2>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Pending email invitations stored in Firestore. Automated email delivery is not yet
                configured—copy and share the invite link directly with your teammate.
              </p>
            </div>
            <span className="font-mono text-xs text-[#94A3B8]">
              {pendingInvitations.length} pending · {pastInvitations.length} completed/revoked
            </span>
          </div>

          {invitations.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-white/10 bg-[#090C10] px-4 py-6 text-center text-xs text-[#94A3B8]">
              No invitations created yet for {activeBusiness.name}. Use “Invite Member” above to
              generate a verified-email invitation.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-lg border border-white/10">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#090C10] text-[#94A3B8]">
                    <th className="px-4 py-2.5 font-medium">Invitee</th>
                    <th className="px-4 py-2.5 font-medium">Role</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Created</th>
                    <th className="px-4 py-2.5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 bg-[#090C10]/50">
                  {invitations.map((invite) => {
                    const isPending = invite.status === 'pending';
                    const isCopied = copiedInviteId === invite.id;
                    return (
                      <tr key={invite.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#F3F6FA]">{invite.fullName}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#94A3B8]">
                            {invite.email}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[#E2E8F0]">
                          {ROLE_LABELS[invite.role]}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {invite.status === 'pending' && (
                            <span className="inline-flex items-center gap-1.5 font-medium text-amber-400">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Pending (No Email Sent)</span>
                            </span>
                          )}
                          {invite.status === 'accepted' && (
                            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Accepted</span>
                            </span>
                          )}
                          {invite.status === 'revoked' && (
                            <span className="font-medium text-rose-400">Revoked</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[#94A3B8] whitespace-nowrap">
                          {formatFirestoreDate(invite.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {isPending ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyInviteLink(activeBusinessId, invite.id)
                                }
                                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#10151D] px-2.5 py-1 text-xs text-[#F3F6FA] hover:border-emerald-400/50 cursor-pointer"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" aria-hidden="true" />
                                    <span>Copy Link</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmation({ type: 'revoke_invite', invite })
                                }
                                className="rounded-md border border-white/10 bg-[#10151D] px-2.5 py-1 text-xs text-rose-300 hover:border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
                              >
                                Revoke
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#64748B]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Role Access Boundaries Reference */}
      <div className="rounded-xl border border-white/10 bg-[#10151D] p-6">
        <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
          Role Access Boundaries
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROLE_DESCRIPTIONS.map((item) => (
            <div key={item.role} className="rounded-lg border border-white/10 bg-[#090C10] p-4">
              <p className="text-xs font-semibold text-emerald-400">{item.role}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">{item.summary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Invite Member Modal */}
      <Modal
        isOpen={isInviteOpen}
        title="Invite Team Member"
        subtitle={`Create a verified-email invitation for ${activeBusiness.name}.`}
        onClose={() => {
          if (!submittingInvite) setIsInviteOpen(false);
        }}
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-[#090C10] p-3 text-[11px] leading-relaxed text-[#CBD5E1]">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span>
              Automated email delivery is not yet configured. Creating an invitation stores a
              pending record in Firestore and generates a shareable invite link that requires
              matching verified-email sign-in to accept.
            </span>
          </div>

          <div>
            <label htmlFor="invite-full-name" className="block text-xs font-medium text-[#CBD5E1]">
              Full Name
            </label>
            <input
              id="invite-full-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Priya Deshpande"
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="invite-email" className="block text-xs font-medium text-[#CBD5E1]">
              Email Address
            </label>
            <input
              id="invite-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@company.in"
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="invite-role" className="block text-xs font-medium text-[#CBD5E1]">
              Assigned Role
            </label>
            <select
              id="invite-role"
              value={role}
              onChange={(e) => setRole(e.target.value as InvitableRole)}
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            >
              {isOwnerCaller && (
                <option value="admin">Administrator — Manage team, numbers &amp; templates</option>
              )}
              <option value="manager">Manager — Manage templates, automations &amp; contacts</option>
              <option value="agent">Agent — View calls and manage customer notes</option>
            </select>
            {!isOwnerCaller && (
              <p className="mt-1 text-[11px] text-[#94A3B8]">
                Only the workspace Owner can invite Administrators.
              </p>
            )}
          </div>

          {formError && (
            <p role="alert" className="text-xs text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={submittingInvite}
              onClick={() => setIsInviteOpen(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingInvite}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              {submittingInvite ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Creating...</span>
                </>
              ) : (
                <span>Create Invitation</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Dialog for Destructive / Status Actions */}
      <Modal
        isOpen={Boolean(confirmation)}
        title={
          confirmation?.type === 'remove'
            ? 'Remove Team Member'
            : confirmation?.type === 'revoke_invite'
              ? 'Revoke Pending Invitation'
              : confirmation?.nextStatus === 'suspended'
                ? 'Deactivate Team Member'
                : 'Reactivate Team Member'
        }
        subtitle="This updates Firestore permissions immediately."
        onClose={() => {
          if (!confirmBusy) setConfirmation(null);
        }}
        maxWidthClass="max-w-md"
      >
        {confirmation && (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-[#CBD5E1]">
              {confirmation.type === 'remove' && (
                <>
                  Remove <strong className="text-white">{confirmation.member.fullName}</strong> (
                  {confirmation.member.email}) from{' '}
                  <strong className="text-white">{activeBusiness.name}</strong>? Their membership
                  and workspace index will be deleted atomically.
                </>
              )}
              {confirmation.type === 'suspend' && confirmation.nextStatus === 'suspended' && (
                <>
                  Deactivate <strong className="text-white">{confirmation.member.fullName}</strong>?
                  They will immediately lose access to {activeBusiness.name} until reactivated.
                </>
              )}
              {confirmation.type === 'suspend' && confirmation.nextStatus === 'active' && (
                <>
                  Reactivate <strong className="text-white">{confirmation.member.fullName}</strong>{' '}
                  with their existing <strong className="text-white">{ROLE_LABELS[confirmation.member.role]}</strong>{' '}
                  role?
                </>
              )}
              {confirmation.type === 'revoke_invite' && (
                <>
                  Revoke the pending invitation for{' '}
                  <strong className="text-white">{confirmation.invite.email}</strong>? The invite
                  link will no longer allow joining {activeBusiness.name}.
                </>
              )}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmation(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void handleExecuteConfirmation()}
                className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                  confirmation.type === 'suspend' && confirmation.nextStatus === 'active'
                    ? 'bg-emerald-500 text-[#041B15] hover:bg-emerald-400'
                    : 'bg-rose-500 text-white hover:bg-rose-400'
                }`}
              >
                {confirmBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>
                  {confirmation.type === 'remove'
                    ? 'Remove Member'
                    : confirmation.type === 'revoke_invite'
                      ? 'Revoke Invitation'
                      : confirmation.nextStatus === 'suspended'
                        ? 'Deactivate Member'
                        : 'Reactivate Member'}
                </span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
