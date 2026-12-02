import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import {
  applyEmailVerificationCode,
  loginWithEmail,
  logoutCurrentUser,
  registerWithEmail,
  reloadCurrentUser,
  sendPasswordReset,
  sendVerificationEmailToCurrentUser,
  subscribeToAuthState,
  type RegisterWithEmailInput,
} from '../services/authService';

interface AuthContextValue {
  user: User | null;
  emailVerified: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterWithEmailInput) => Promise<User>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  verifyEmailWithCode: (oobCode: string) => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [authVersion, setAuthVersion] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (nextUser) => {
      if (nextUser && nextUser.emailVerified) {
        // Ensure Firestore requests receive an up-to-date ID token after verification
        await nextUser.getIdToken().catch(() => undefined);
      }
      setUser(nextUser);
      setEmailVerified(Boolean(nextUser?.emailVerified));
      setAuthVersion((v) => v + 1);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const refreshUser = useCallback(async () => {
    const updated = await reloadCurrentUser();
    setUser(updated);
    setEmailVerified(Boolean(updated?.emailVerified));
    setAuthVersion((v) => v + 1);
    return updated;
  }, []);

  const verifyEmailWithCode = useCallback(async (oobCode: string) => {
    const updated = await applyEmailVerificationCode(oobCode);
    setUser(updated);
    setEmailVerified(Boolean(updated?.emailVerified));
    setAuthVersion((v) => v + 1);
    return updated;
  }, []);

  const handleLogin = useCallback(async (email: string, password: string) => {
    const signedIn = await loginWithEmail(email, password);
    setUser(signedIn);
    setEmailVerified(Boolean(signedIn.emailVerified));
    setAuthVersion((v) => v + 1);
    return signedIn;
  }, []);

  const handleRegister = useCallback(async (input: RegisterWithEmailInput) => {
    const created = await registerWithEmail(input);
    setUser(created);
    setEmailVerified(Boolean(created.emailVerified));
    setAuthVersion((v) => v + 1);
    return created;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      emailVerified,
      loading,
      login: handleLogin,
      register: handleRegister,
      logout: logoutCurrentUser,
      resetPassword: sendPasswordReset,
      resendVerificationEmail: sendVerificationEmailToCurrentUser,
      refreshUser,
      verifyEmailWithCode,
    }),
    [
      user,
      emailVerified,
      authVersion,
      loading,
      handleLogin,
      handleRegister,
      refreshUser,
      verifyEmailWithCode,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
