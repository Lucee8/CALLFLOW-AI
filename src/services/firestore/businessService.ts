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
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  assertValidFirestoreId,
  businessDocRef,
  businessInvitationDocRef,
  businessInvitationsColRef,
  businessMemberDocRef,
  businessMembersColRef,
  userMembershipDocRef,
} from './paths';

export interface CreateBusinessWorkspaceInput {
  businessId: string;
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  supportPhoneE164: string;
  legalName?: string;
  gstin?: string;
  businessHours: BusinessHoursWindow[];
}

/**
 * Atomically provisions a new isolated tenant business, its owner RBAC membership,
 * and the owner's authorized-business lookup entry in a single Firestore batch.
 */
export async function createBusinessWorkspace(
  input: CreateBusinessWorkspaceInput
): Promise<void> {
  const safeBizId = assertValidFirestoreId(input.businessId, 'businessId');
  const safeOwnerUid = assertValidFirestoreId(input.ownerUid, 'ownerUid');
  const path = `businesses/${safeBizId}`;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(businessDocRef(safeBizId), {
      id: safeBizId,
      ownerUid: safeOwnerUid,
      accountStatus: 'active',
      name: input.name.trim(),
      ...(input.legalName ? { legalName: input.legalName.trim() } : {}),
      ...(input.gstin ? { gstin: input.gstin.trim().toUpperCase() } : {}),
      industry: input.industry.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      timezone: 'Asia/Kolkata',
      supportPhoneE164: input.supportPhoneE164.trim(),
      businessHours: input.businessHours,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(businessMemberDocRef(safeBizId, safeOwnerUid), {
      uid: safeOwnerUid,
      businessId: safeBizId,
      email: input.ownerEmail.trim().toLowerCase(),
      fullName: input.ownerName.trim(),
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
      | 'city'
      | 'state'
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

export interface UpsertMemberInput {
  businessId: string;
  businessName: string;
  memberUid: string;
  email: string;
  fullName: string;
  role: Exclude<TenantRole, 'owner'>;
  status: BusinessMember['status'];
  invitedByUid: string;
}

/**
 * Atomically writes both the tenant membership record and the user's membership index.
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
      status: input.status,
      invitedByUid: input.invitedByUid,
      invitedAt: now,
      ...(input.status === 'active' ? { joinedAt: now } : {}),
      updatedAt: now,
    });

    batch.set(userMembershipDocRef(safeMemberUid, safeBizId), {
      businessId: safeBizId,
      businessName: input.businessName.trim(),
      uid: safeMemberUid,
      role: input.role,
      status: input.status,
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
 * Allows an invited user (`status === 'invited'`) to atomically accept their UID-targeted
 * membership invitation without changing their assigned role.
 */
export async function acceptPendingMembership(
  businessId: string,
  memberUid: string
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeMemberUid = assertValidFirestoreId(memberUid, 'memberUid');
  const path = `businesses/${safeBizId}/members/${safeMemberUid}`;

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

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(businessInvitationDocRef(safeBizId, safeInviteId), {
      id: safeInviteId,
      businessId: safeBizId,
      businessName: input.businessName.trim(),
      email: input.email.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      role: input.role,
      status: 'pending',
      invitedByUid: input.invitedByUid,
      createdAt: now,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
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

  try {
    const inviteRef = businessInvitationDocRef(safeBizId, safeInviteId);
    const inviteSnap = await getDoc(inviteRef);
    if (!inviteSnap.exists()) {
      throw new Error('Invitation does not exist.');
    }
    const invite = inviteSnap.data();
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
      email: input.email.trim().toLowerCase(),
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
