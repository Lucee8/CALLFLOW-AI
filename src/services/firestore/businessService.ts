import {
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type {
  BusinessDocument,
  BusinessInvitationDocument,
  BusinessMembershipDocument,
  TenantRole,
} from '../../types/firestore';
import type { BusinessHoursWindow, BusinessMember } from '../../types/tenant';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  assertValidFirestoreId,
  businessDocRef,
  businessInvitationDocRef,
  businessInvitationsColRef,
  businessMemberDocRef,
  businessMembersColRef,
  userDocRef,
  userMembershipDocRef,
} from './paths';

export interface CreateBusinessWorkspaceInput {
  businessId: string;
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  name: string;
  industry: string;
  businessEmail?: string;
  address?: string;
  city: string;
  state: string;
  pinCode?: string;
  country?: string;
  timezone: string;
  websiteUrl?: string;
  supportPhoneE164: string;
  legalName?: string;
  gstin?: string;
  businessHours: BusinessHoursWindow[];
}

/**
 * Generates a deterministic-format Firestore-safe businessId slug + random suffix
 * matching `^[a-zA-Z0-9_-]{1,128}$`.
 */
export function generateBusinessId(businessName: string): string {
  const slug = businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  const randomSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `biz_${slug || 'workspace'}_${randomSuffix}`;
}

export function generateInvitationId(): string {
  const randomSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `inv_${randomSuffix}`;
}

export function formatFirestoreUserMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Unable to complete the workspace operation. Please try again.';
  }

  let raw = error.message;
  try {
    const parsed = JSON.parse(error.message) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      raw = parsed.error;
    }
  } catch {
    // Message is already plain text
  }

  const lower = raw.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return 'Permission denied by Firestore security rules. Ensure your email is verified, your role permits this action, and your workspace is active.';
  }
  if (lower.includes('offline') || lower.includes('unavailable')) {
    return 'Unable to reach Cloud Firestore. Check your internet connection and retry.';
  }
  if (lower.includes('already exists')) {
    return 'This record already exists. Refresh and verify before retrying.';
  }
  return raw;
}

/**
 * Atomically provisions a new isolated tenant business, its owner RBAC membership,
 * the owner's authorized-business lookup entry, and the user's defaultBusinessId
 * in a single Firestore batch. Requires a verified Firebase Auth email.
 */
export async function createBusinessWorkspace(
  input: CreateBusinessWorkspaceInput
): Promise<void> {
  const safeBizId = assertValidFirestoreId(input.businessId, 'businessId');
  const safeOwnerUid = assertValidFirestoreId(input.ownerUid, 'ownerUid');
  const path = `businesses/${safeBizId}`;

  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== safeOwnerUid) {
    throw new Error('You must be signed in with your account before creating a workspace.');
  }
  if (!currentUser.emailVerified) {
    throw new Error('Verify your email address before creating a business workspace.');
  }

  // Force refresh ID token so Firestore Security Rules immediately see email_verified: true
  await currentUser.getIdToken(true);

  const trimmedEmail = input.businessEmail?.trim().toLowerCase();
  const trimmedAddress = input.address?.trim();
  const trimmedPin = input.pinCode?.trim();
  const trimmedCountry = input.country?.trim() || 'India';
  const trimmedWebsite = input.websiteUrl?.trim();
  const trimmedLegal = input.legalName?.trim();
  const trimmedGstin = input.gstin?.trim().toUpperCase();
  const trimmedOwnerName = input.ownerName.trim() || 'CALLFLOW Owner';

  try {
    const existingUserSnap = await getDoc(userDocRef(safeOwnerUid));
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(businessDocRef(safeBizId), {
      id: safeBizId,
      ownerUid: safeOwnerUid,
      accountStatus: 'active',
      name: input.name.trim(),
      ...(trimmedLegal ? { legalName: trimmedLegal } : {}),
      ...(trimmedGstin ? { gstin: trimmedGstin } : {}),
      industry: input.industry.trim(),
      ...(trimmedEmail ? { businessEmail: trimmedEmail } : {}),
      ...(trimmedAddress ? { address: trimmedAddress } : {}),
      city: input.city.trim(),
      state: input.state.trim(),
      ...(trimmedPin ? { pinCode: trimmedPin } : {}),
      country: trimmedCountry,
      timezone: input.timezone.trim() || 'Asia/Kolkata',
      ...(trimmedWebsite ? { websiteUrl: trimmedWebsite } : {}),
      supportPhoneE164: input.supportPhoneE164.trim(),
      businessHours: input.businessHours,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(businessMemberDocRef(safeBizId, safeOwnerUid), {
      uid: safeOwnerUid,
      businessId: safeBizId,
      email: input.ownerEmail.trim().toLowerCase(),
      fullName: trimmedOwnerName,
      role: 'owner',
      status: 'active',
      invitedByUid: safeOwnerUid,
      invitedAt: now,
      joinedAt: now,
      updatedAt: now,
    });

    batch.set(userMembershipDocRef(safeOwnerUid, safeBizId), {
      businessId: safeBizId,
      businessName: input.name.trim(),
      uid: safeOwnerUid,
      role: 'owner',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });

    if (existingUserSnap.exists()) {
      batch.update(userDocRef(safeOwnerUid), {
        defaultBusinessId: safeBizId,
        updatedAt: now,
      });
    } else {
      batch.set(userDocRef(safeOwnerUid), {
        uid: safeOwnerUid,
        email: input.ownerEmail.trim().toLowerCase(),
        displayName: trimmedOwnerName,
        defaultBusinessId: safeBizId,
        createdAt: now,
        updatedAt: now,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getBusinessProfile(
  businessId: string
): Promise<BusinessDocument | null> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}`;
  try {
    const snap = await getDoc(businessDocRef(safeBizId));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateBusinessProfile(
  businessId: string,
  updates: Partial<
    Pick<
      BusinessDocument,
      | 'name'
      | 'legalName'
      | 'gstin'
      | 'industry'
      | 'businessEmail'
      | 'address'
      | 'city'
      | 'state'
      | 'pinCode'
      | 'country'
      | 'timezone'
      | 'websiteUrl'
      | 'supportPhoneE164'
      | 'businessHours'
    >
  >
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}`;
  try {
    await updateDoc(businessDocRef(safeBizId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listBusinessMembers(
  businessId: string
): Promise<BusinessMembershipDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/members`;
  try {
    const snap = await getDocs(businessMembersColRef(safeBizId));
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getBusinessMember(
  businessId: string,
  memberUid: string
): Promise<BusinessMembershipDocument | null> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeMemberUid = assertValidFirestoreId(memberUid, 'memberUid');
  const path = `businesses/${safeBizId}/members/${safeMemberUid}`;
  try {
    const snap = await getDoc(businessMemberDocRef(safeBizId, safeMemberUid));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface UpsertMemberInput {
  businessId: string;
  businessName: string;
  memberUid: string;
  email: string;
  fullName: string;
  role: Exclude<TenantRole, 'owner'>;
  invitedByUid: string;
}

/**
 * Atomically invites a UID-targeted team member (`status: 'invited'`) and mirrors their
 * user membership index. Activation must happen via the invitee's verified acceptance flow.
 */
export async function upsertBusinessMember(input: UpsertMemberInput): Promise<void> {
  const safeBizId = assertValidFirestoreId(input.businessId, 'businessId');
  const safeMemberUid = assertValidFirestoreId(input.memberUid, 'memberUid');
  const path = `businesses/${safeBizId}/members/${safeMemberUid}`;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(businessMemberDocRef(safeBizId, safeMemberUid), {
      uid: safeMemberUid,
      businessId: safeBizId,
      email: input.email.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      role: input.role,
      status: 'invited',
      invitedByUid: input.invitedByUid,
      invitedAt: now,
      updatedAt: now,
    });

    batch.set(userMembershipDocRef(safeMemberUid, safeBizId), {
      businessId: safeBizId,
      businessName: input.businessName.trim(),
      uid: safeMemberUid,
      role: input.role,
      status: 'invited',
      createdAt: now,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateBusinessMemberRole(
  businessId: string,
  memberUid: string,
  role: Exclude<TenantRole, 'owner'>
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeMemberUid = assertValidFirestoreId(memberUid, 'memberUid');
  const path = `businesses/${safeBizId}/members/${safeMemberUid}`;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.update(businessMemberDocRef(safeBizId, safeMemberUid), {
      role,
      updatedAt: now,
    });
    batch.update(userMembershipDocRef(safeMemberUid, safeBizId), {
      role,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBusinessMemberStatus(
  businessId: string,
  memberUid: string,
  status: Extract<BusinessMember['status'], 'active' | 'suspended'>
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeMemberUid = assertValidFirestoreId(memberUid, 'memberUid');
  const path = `businesses/${safeBizId}/members/${safeMemberUid}`;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.update(businessMemberDocRef(safeBizId, safeMemberUid), {
      status,
      updatedAt: now,
    });
    batch.update(userMembershipDocRef(safeMemberUid, safeBizId), {
      status,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Allows a verified invited user (`status === 'invited'`) to atomically accept their UID-targeted
 * membership invitation without changing their assigned role.
 */
export async function acceptPendingMembership(
  businessId: string,
  memberUid: string
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeMemberUid = assertValidFirestoreId(memberUid, 'memberUid');
  const path = `businesses/${safeBizId}/members/${safeMemberUid}`;

  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== safeMemberUid) {
    throw new Error('You must sign in as the invited account to accept this membership.');
  }
  if (!currentUser.emailVerified) {
    throw new Error('Verify your email address before accepting a workspace invitation.');
  }
  await currentUser.getIdToken(true);

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.update(businessMemberDocRef(safeBizId, safeMemberUid), {
      status: 'active',
      joinedAt: now,
      updatedAt: now,
    });
    batch.update(userMembershipDocRef(safeMemberUid, safeBizId), {
      status: 'active',
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CreateInvitationInput {
  inviteId: string;
  businessId: string;
  businessName: string;
  email: string;
  fullName: string;
  role: Exclude<TenantRole, 'owner'>;
  invitedByUid: string;
}

export async function createBusinessInvitation(
  input: CreateInvitationInput
): Promise<void> {
  const safeBizId = assertValidFirestoreId(input.businessId, 'businessId');
  const safeInviteId = assertValidFirestoreId(input.inviteId, 'inviteId');
  const path = `businesses/${safeBizId}/invitations/${safeInviteId}`;

  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== input.invitedByUid) {
    throw new Error('You must be signed in with your workspace account to send invitations.');
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedName = input.fullName.trim();
  if (normalizedName.length < 2) {
    throw new Error('Enter the invited member full name (at least 2 characters).');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid email address for the invitation.');
  }
  if (!['admin', 'manager', 'agent'].includes(input.role)) {
    throw new Error('Unsupported role selected for invitation.');
  }

  try {
    const [existingMembers, existingInvites] = await Promise.all([
      listBusinessMembers(safeBizId),
      listBusinessInvitations(safeBizId),
    ]);

    const matchingMember = existingMembers.find(
      (member) => member.email.trim().toLowerCase() === normalizedEmail
    );
    if (matchingMember) {
      if (matchingMember.role === 'owner') {
        throw new Error('The business owner already has full access and cannot be invited.');
      }
      throw new Error(`${normalizedEmail} is already a member of this workspace.`);
    }

    const duplicatePending = existingInvites.find(
      (invite) =>
        invite.email.trim().toLowerCase() === normalizedEmail &&
        invite.status === 'pending'
    );
    if (duplicatePending) {
      throw new Error(`A pending invitation already exists for ${normalizedEmail}.`);
    }

    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(businessInvitationDocRef(safeBizId, safeInviteId), {
      id: safeInviteId,
      businessId: safeBizId,
      businessName: input.businessName.trim(),
      email: normalizedEmail,
      fullName: normalizedName,
      role: input.role,
      status: 'pending',
      invitedByUid: input.invitedByUid,
      createdAt: now,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    if (error instanceof Error && !error.message.startsWith('{')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listBusinessInvitations(
  businessId: string
): Promise<BusinessInvitationDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/invitations`;
  try {
    const q = query(businessInvitationsColRef(safeBizId), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function revokeBusinessInvitation(
  businessId: string,
  inviteId: string
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeInviteId = assertValidFirestoreId(inviteId, 'inviteId');
  const path = `businesses/${safeBizId}/invitations/${safeInviteId}`;
  try {
    await updateDoc(businessInvitationDocRef(safeBizId, safeInviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getBusinessInvitationForInvitee(
  businessId: string,
  inviteId: string
): Promise<BusinessInvitationDocument | null> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeInviteId = assertValidFirestoreId(inviteId, 'inviteId');
  const path = `businesses/${safeBizId}/invitations/${safeInviteId}`;

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sign in with your invited email account to view this invitation.');
  }
  if (!currentUser.emailVerified) {
    throw new Error('Verify your email address before viewing or accepting this invitation.');
  }
  await currentUser.getIdToken(true);

  try {
    const snap = await getDoc(businessInvitationDocRef(safeBizId, safeInviteId));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface AcceptInvitationInput {
  businessId: string;
  inviteId: string;
  uid: string;
  email: string;
  fullName: string;
}

/**
 * Atomically claims a verified email-based invitation, creates the canonical member record,
 * and creates the user's authorized business index entry in one batch.
 */
export async function acceptBusinessInvitation(
  input: AcceptInvitationInput
): Promise<void> {
  const safeBizId = assertValidFirestoreId(input.businessId, 'businessId');
  const safeInviteId = assertValidFirestoreId(input.inviteId, 'inviteId');
  const safeUid = assertValidFirestoreId(input.uid, 'uid');
  const path = `businesses/${safeBizId}/invitations/${safeInviteId}`;

  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== safeUid) {
    throw new Error('You must sign in with the invited account to accept this invitation.');
  }
  if (!currentUser.emailVerified) {
    throw new Error('Verify your email address before accepting a workspace invitation.');
  }
  await currentUser.getIdToken(true);

  try {
    const inviteRef = businessInvitationDocRef(safeBizId, safeInviteId);
    const inviteSnap = await getDoc(inviteRef);
    if (!inviteSnap.exists()) {
      throw new Error('Invitation does not exist or is no longer available.');
    }
    const invite = inviteSnap.data();
    if (invite.status === 'accepted') {
      throw new Error('This invitation has already been accepted.');
    }
    if (invite.status === 'revoked') {
      throw new Error('This invitation was revoked by a workspace administrator.');
    }
    if (invite.status !== 'pending') {
      throw new Error('This invitation is no longer pending.');
    }

    const signedInEmail = (currentUser.email || input.email).trim().toLowerCase();
    if (!signedInEmail || signedInEmail !== invite.email.trim().toLowerCase()) {
      throw new Error(
        `This invitation was issued to ${invite.email}. Sign in with that verified email to accept.`
      );
    }

    const now = serverTimestamp();
    const batch = writeBatch(db);

    batch.update(inviteRef, {
      status: 'accepted',
      acceptedByUid: safeUid,
      acceptedAt: now,
      updatedAt: now,
    });

    batch.set(businessMemberDocRef(safeBizId, safeUid), {
      uid: safeUid,
      businessId: safeBizId,
      email: signedInEmail,
      fullName: input.fullName.trim() || invite.fullName,
      role: invite.role,
      status: 'active',
      invitedByUid: invite.invitedByUid,
      inviteId: safeInviteId,
      invitedAt: invite.createdAt,
      joinedAt: now,
      updatedAt: now,
    });

    batch.set(userMembershipDocRef(safeUid, safeBizId), {
      businessId: safeBizId,
      businessName: invite.businessName,
      uid: safeUid,
      role: invite.role,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    if (error instanceof Error && !error.message.startsWith('{')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeBusinessMember(
  businessId: string,
  memberUid: string
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeMemberUid = assertValidFirestoreId(memberUid, 'memberUid');
  const path = `businesses/${safeBizId}/members/${safeMemberUid}`;

  try {
    const batch = writeBatch(db);
    batch.delete(businessMemberDocRef(safeBizId, safeMemberUid));
    batch.delete(userMembershipDocRef(safeMemberUid, safeBizId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
