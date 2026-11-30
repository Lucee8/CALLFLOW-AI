export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

/**
 * Reads Firebase Web SDK settings strictly from Vite environment variables.
 * No credentials are ever hardcoded in source files.
 */
export function getFirebaseClientConfig(): FirebaseClientConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket: storageBucket ?? '',
    messagingSenderId: messagingSenderId ?? '',
    appId,
  };
}

export const FIRESTORE_COLLECTIONS = {
  businesses: 'businesses',
  members: 'members',
  phoneConfigs: 'phoneConfigs',
  templates: 'templates',
  automationRules: 'automationRules',
  callRecords: 'callRecords',
  billing: 'billing',
  users: 'users',
  platform: 'platform',
} as const;
