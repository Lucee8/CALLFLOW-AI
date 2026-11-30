import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type NextOrObserver,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';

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
  return credential.user;
}

export async function registerWithEmail({
  fullName,
  email,
  password,
}: RegisterWithEmailInput): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const trimmedName = fullName.trim();
  if (trimmedName) {
    await updateProfile(credential.user, { displayName: trimmedName });
  }
  return credential.user;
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
      return 'Too many failed attempts. Wait a moment before trying again.';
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
