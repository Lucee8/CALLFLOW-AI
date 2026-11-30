import { useState, type FormEvent } from 'react';
import { Check, Clock, Plus, Shield, Trash2 } from 'lucide-react';
import { Modal } from '../../../components/dashboard/ui/Modal';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import type { DashboardDemoStore, WorkspaceUiState } from '../../../types/dashboard';
import type { BusinessMember, UserRole } from '../../../types/tenant';

interface TeamPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
  onInviteMember: (member: BusinessMember) => void;
  onUpdateRole: (uid: string, role: Exclude<UserRole, 'super_admin'>) => void;
  onToggleSuspend: (uid: string) => void;
  onRemoveMember: (uid: string) => void;
}

const ROLE_DESCRIPTIONS: Array<{
  role: string;
  summary: string;
}> = [
  { role: 'Owner', summary: 'Full tenant control including subscription, billing, and ownership transfer.' },
  { role: 'Admin', summary: 'Manage templates, automation rules, virtual numbers, contacts, and team invites.' },
  { role: 'Agent', summary: 'View call history, manage customer notes, and track WhatsApp follow-ups.' },
  { role: 'Viewer', summary: 'Read-only access to overview metrics, analytics reports, and call logs.' },
];

export function TeamPage({
  store,
  uiState,
  onRetryState,
  onInviteMember,
  onUpdateRole,
  onToggleSuspend,
  onRemoveMember,
}: TeamPageProps) {
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'agent' | 'viewer'>('agent');
  const [formError, setFormError] = useState('');

  if (uiState === 'loading') return <LoadingSkeleton variant="table" />;
  if (uiState === 'error') return <ErrorStateCard onRetry={onRetryState} />;

  const activeMembers = uiState === 'empty' ? [] : store.teamMembers;

  function handleInviteSubmit(e: FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setFormError('Enter team member full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Enter a valid work email address.');
      return;
    }
    if (store.teamMembers.some((m) => m.email.toLowerCase() === email.trim().toLowerCase())) {
      setFormError('This email address is already in the workspace.');
      return;
    }

    onInviteMember({
      uid: `usr_${Date.now()}`,
      businessId: store.businessProfile.id,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      role,
      status: 'invited',
      invitedAt: new Date().toISOString(),
    });
    setFullName('');
    setEmail('');
    setRole('agent');
    setFormError('');
    setIsInviteOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
            Team Members
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Manage role-based workspace access for {store.businessProfile.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsInviteOpen(true)}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Invite Member</span>
        </button>
      </div>

      {activeMembers.length === 0 ? (
        <EmptyStateCard
          title="No team members in view"
          description="Invite front-desk coordinators, branch admins, or accountants with scoped role permissions."
          actionLabel="Invite First Member"
          onAction={() => setIsInviteOpen(true)}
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
                  <th className="px-5 py-3 font-medium">Added</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {activeMembers.map((member) => {
                  const isOwner = member.role === 'owner';
                  return (
                    <tr key={member.uid} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#F3F6FA]">{member.fullName}</p>
                        <p className="text-[11px] text-[#94A3B8]">{member.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        {isOwner ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Owner</span>
                          </span>
                        ) : (
                          <select
                            aria-label={`Role for ${member.fullName}`}
                            value={member.role}
                            onChange={(e) =>
                              onUpdateRole(
                                member.uid,
                                e.target.value as Exclude<UserRole, 'super_admin'>
                              )
                            }
                            className="rounded-md border border-white/15 bg-[#090C10] px-2.5 py-1 text-xs capitalize text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                          >
                            <option value="admin">Admin</option>
                            <option value="agent">Agent</option>
                            <option value="viewer">Viewer</option>
                          </select>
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
                            <span>Invited (Local Demo)</span>
                          </span>
                        )}
                        {member.status === 'suspended' && (
                          <span className="font-medium text-rose-400">Suspended</span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {new Date(member.joinedAt ?? member.invitedAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {isOwner ? (
                          <span className="text-[11px] text-[#64748B]">Primary Owner</span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onToggleSuspend(member.uid)}
                              className="rounded-md border border-white/10 bg-[#090C10] px-2.5 py-1 text-xs text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
                            >
                              {member.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveMember(member.uid)}
                              aria-label={`Remove ${member.fullName}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-[#090C10] text-[#94A3B8] hover:border-rose-500/30 hover:text-rose-400 cursor-pointer"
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

      {/* Role Permissions Matrix */}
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

      {/* Invite Modal */}
      <Modal
        isOpen={isInviteOpen}
        title="Invite Team Member"
        subtitle="Invitations are saved to local demo state; Firebase Auth email invites connect in Stage 3."
        onClose={() => setIsInviteOpen(false)}
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Priya Deshpande"
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Work Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@aaravdental.in"
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Assign Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'admin' | 'agent' | 'viewer')}
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            >
              <option value="admin">Admin — Manage automations, templates &amp; team</option>
              <option value="agent">Agent — View calls, contacts &amp; notes</option>
              <option value="viewer">Viewer — Read-only reports &amp; call logs</option>
            </select>
          </div>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsInviteOpen(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] hover:bg-emerald-400 cursor-pointer"
            >
              Create Invite Draft
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
