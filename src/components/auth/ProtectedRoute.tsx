import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AuthPage } from '../../modules/auth/AuthPage';

interface ProtectedRouteProps {
  onBackToLanding: () => void;
  onAuthenticated: () => void;
  children: ReactNode;
}

export function ProtectedRoute({
  onBackToLanding,
  onAuthenticated,
  children,
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090C10] px-6 text-center text-[#F3F6FA]">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-400" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-[#CBD5E1]">
          Checking workspace authentication...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        initialMode="login"
        redirectNotice="Sign in with your CALLFLOW account to access the Business Dashboard."
        onAuthSuccess={onAuthenticated}
        onBackToLanding={onBackToLanding}
      />
    );
  }

  return <>{children}</>;
}
