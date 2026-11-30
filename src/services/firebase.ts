import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import type { FirebaseClientConfig } from '../config/firebase';

const REQUIRED_ENV_MAP = [
  ['VITE_FIREBASE_API_KEY', 'apiKey'],
  ['VITE_FIREBASE_AUTH_DOMAIN', 'authDomain'],
  ['VITE_FIREBASE_PROJECT_ID', 'projectId'],
  ['VITE_FIREBASE_STORAGE_BUCKET', 'storageBucket'],
  ['VITE_FIREBASE_MESSAGING_SENDER_ID', 'messagingSenderId'],
  ['VITE_FIREBASE_APP_ID', 'appId'],
] as const;

function getValidatedFirebaseConfig(): FirebaseClientConfig {
  const envValues: Record<string, string | undefined> = {
    VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
    VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    VITE_FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
  };

  const missingKeys = REQUIRED_ENV_MAP
    .filter(([envKey]) => !envValues[envKey] || envValues[envKey]?.trim() === '')
    .map(([envKey]) => envKey);

  if (missingKeys.length > 0) {
    throw new Error(
      `[CALLFLOW Firebase] Missing required environment variable(s): ${missingKeys.join(
        ', '
      )}. Add them to your .env file using .env.example as a reference.`
    );
  }

  return {
    apiKey: envValues.VITE_FIREBASE_API_KEY!,
    authDomain: envValues.VITE_FIREBASE_AUTH_DOMAIN!,
    projectId: envValues.VITE_FIREBASE_PROJECT_ID!,
    storageBucket: envValues.VITE_FIREBASE_STORAGE_BUCKET!,
    messagingSenderId: envValues.VITE_FIREBASE_MESSAGING_SENDER_ID!,
    appId: envValues.VITE_FIREBASE_APP_ID!,
  };
}

const firebaseConfig = getValidatedFirebaseConfig();

// Prevent duplicate Firebase initialization across HMR or repeated imports
const app: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

const auth: Auth = getAuth(app);
const db: Firestore = getFirestore(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface ConnectionTestResult {
  projectId: string;
  status: 'connected' | 'permission_denied' | 'offline' | 'error';
  message: string;
}

/**
 * Verifies live Firestore server connectivity without altering security rules.
 */
export async function testFirestoreConnection(): Promise<ConnectionTestResult> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      projectId: app.options.projectId ?? '',
      status: 'connected',
      message: 'Firestore server responded successfully.',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';

    if (code === 'permission-denied' || message.toLowerCase().includes('insufficient permissions')) {
      return {
        projectId: app.options.projectId ?? '',
        status: 'permission_denied',
        message:
          'Firestore server is reachable, and security rules blocked unauthenticated read on test/connection (permission-denied).',
      };
    }

    if (message.includes('the client is offline') || code === 'unavailable') {
      return {
        projectId: app.options.projectId ?? '',
        status: 'offline',
        message: 'Firestore client is offline or unable to reach the backend.',
      };
    }

    return {
      projectId: app.options.projectId ?? '',
      status: 'error',
      message,
    };
  }
}

export { app, auth, db };
