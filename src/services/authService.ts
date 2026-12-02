import {
  applyActionCode,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type NextOrObserver,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';
import { upsertUserProfile } from './firestore/userService';

export interface RegisterWithEmailInput {
  fullName: string;
  email: string;
  password: string;
}

export function subscribeToAuthState(callback: NextOrObserver<User>): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (credential.user.emailVerified) {
    await credential.user.getIdToken(true).catch(() => undefined);
  }
  return credential.user;
}

export async function registerWithEmail({
  fullName,
  email,
  password,
}: RegisterWithEmailInput): Promise<User> {
  const trimmedEmail = email.trim();
  const trimmedName = fullName.trim();
  const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);

  if (trimmedName) {
    await updateProfile(credential.user, { displayName: trimmedName });
  }

  // Send Firebase email verification immediately after registration
  await sendEmailVerification(credential.user);

  // Best-effort creation of the base user profile (without passwords or privilege claims);
  // workspace creation also ensures users/{uid} exists atomically if this step is offline.
  try {
    await upsertUserProfile({
      uid: credential.user.uid,
      email: credential.user.email || trimmedEmail,
      displayName: trimmedName || credential.user.email || 'CALLFLOW User',
    });
  } catch {
    // Non-blocking: onboarding workspace batch will also initialize users/{uid} if absent.
  }

  return credential.user;
}

export async function sendVerificationEmailToCurrentUser(): Promise<void> {
  const current = auth.currentUser;
  if (!current) {
    throw new Error('No signed-in user session found. Sign in again to resend verification.');
  }
  await reload(current);
  if (current.emailVerified) {
    await current.getIdToken(true);
    return;
  }
  await sendEmailVerification(current);
}

export async function reloadCurrentUser(): Promise<User | null> {
  const current = auth.currentUser;
  if (!current) {
    return null;
  }
  await reload(current);
  if (current.emailVerified) {
    // Force-refresh ID token so Firestore Security Rules immediately see email_verified: true
    await current.getIdToken(true);
  }
  return auth.currentUser;
}

export async function applyEmailVerificationCode(oobCode: string): Promise<User | null> {
  await applyActionCode(auth, oobCode);
  return reloadCurrentUser();
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutCurrentUser(): Promise<void> {
  await signOut(auth);
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact your workspace administrator.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Verify your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Sign in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many requests sent recently. Wait a moment before trying again.';
    case 'auth/invalid-action-code':
    case 'auth/expired-action-code':
      return 'This verification link has expired or was already used. Request a new verification email.';
    case 'auth/operation-not-allowed':
      return 'Email/Password authentication is not enabled in Firebase Console (Authentication -> Sign-in method).';
    case 'auth/unauthorized-domain':
      return 'This preview or host domain is not listed under Authorized domains in Firebase Console.';
    case 'auth/network-request-failed':
      return 'Network request failed while contacting Firebase Authentication. Check your connection.';
    default:
      return error instanceof Error
        ? error.message
        : 'Authentication request failed. Please try again.';
  }
}
