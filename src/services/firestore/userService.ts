import {
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  UserBusinessMembershipDocument,
  UserDocument,
} from '../../types/firestore';
import { handleFirestoreError, OperationType } from '../firebase';
import { userDocRef, userMembershipsColRef } from './paths';

export interface UpsertUserProfileInput {
  uid: string;
  email: string;
  displayName: string;
  defaultBusinessId?: string;
}

export async function getUserProfile(uid: string): Promise<UserDocument | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(userDocRef(uid));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Creates or updates the authenticated user's profile without ever storing passwords or roles.
 */
export async function upsertUserProfile(input: UpsertUserProfileInput): Promise<void> {
  const path = `users/${input.uid}`;
  try {
    const ref = userDocRef(input.uid);
    const existing = await getDoc(ref);

    if (existing.exists()) {
      await updateDoc(ref, {
        displayName: input.displayName.trim(),
        ...(input.defaultBusinessId ? { defaultBusinessId: input.defaultBusinessId } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: input.uid,
        email: input.email.trim().toLowerCase(),
        displayName: input.displayName.trim(),
        ...(input.defaultBusinessId ? { defaultBusinessId: input.defaultBusinessId } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listAuthorizedBusinessesForUser(
  uid: string
): Promise<UserBusinessMembershipDocument[]> {
  const path = `users/${uid}/memberships`;
  try {
    const q = query(
      userMembershipsColRef(uid),
      where('status', '==', 'active')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listPendingUserMemberships(
  uid: string
): Promise<UserBusinessMembershipDocument[]> {
  const path = `users/${uid}/memberships`;
  try {
    const q = query(
      userMembershipsColRef(uid),
      where('status', '==', 'invited')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
