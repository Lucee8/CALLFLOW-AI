import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mapFirebaseAuthError } from '../../services/authService';

export type AuthScreenMode = 'login' | 'register' | 'reset';

interface AuthPageProps {
  initialMode?: AuthScreenMode;
  redirectNotice?: string;
  onAuthSuccess: (user: import('firebase/auth').User) => void;
  onBackToLanding: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage({
  initialMode = 'login',
  redirectNotice,
  onAuthSuccess,
  onBackToLanding,
}: AuthPageProps) {
  const { login, register, resetPassword } = useAuth();

  const [mode, setMode] = useState<AuthScreenMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  function switchMode(nextMode: AuthScreenMode) {
    setMode(nextMode);
    setErrorMessage('');
    setSuccessMessage('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMessage('Enter a valid work email address.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await resetPassword(trimmedEmail);
        setSuccessMessage(
          `Password reset link sent to ${trimmedEmail} if an account exists. Check your inbox and spam folder.`
        );
      } catch (err) {
        setErrorMessage(mapFirebaseAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setErrorMessage('Enter your full name (at least 2 characters).');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const signedInUser =
        mode === 'login'
          ? await login(trimmedEmail, password)
          : await register({
              fullName: fullName.trim(),
              email: trimmedEmail,
              password,
            });
      onAuthSuccess(signedInUser);
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#090C10] px-6 py-8 text-[#F3F6FA]">
      {/* Top Bar Back Anchor */}
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between">
        <button
          type="button"
          onClick={onBackToLanding}
          className="font-display text-lg font-bold tracking-tight text-[#F3F6FA] cursor-pointer"
        >
          CALLFLOW
        </button>

        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex min-h-[38px] items-center gap-2 text-xs font-medium text-[#94A3B8] transition-colors hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Landing Page</span>
        </button>
      </div>

      {/* Main Auth Container */}
      <main className="mx-auto my-10 w-full max-w-md">
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 sm:p-8">
          {/* Header */}
          <div className="border-b border-white/10 pb-5">
            <p className="text-xs font-medium text-emerald-400">
              {mode === 'login' && 'Workspace Sign In'}
              {mode === 'register' && 'Create Business Account'}
              {mode === 'reset' && 'Reset Password'}
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
              {mode === 'login' && 'Sign in to CALLFLOW'}
              {mode === 'register' && 'Create your CALLFLOW account'}
              {mode === 'reset' && 'Recover workspace access'}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
              {mode === 'login' &&
                'Enter your email and password to access your post-call WhatsApp workspace.'}
              {mode === 'register' &&
                'Register with your work email to start managing automated post-call workflows.'}
              {mode === 'reset' &&
                'Enter your registered email address and Firebase Auth will send a reset link.'}
            </p>
          </div>

          {/* Mode Tabs (Login / Register) */}
          {mode !== 'reset' && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#090C10] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`min-h-[36px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-emerald-500 text-[#041B15] font-semibold'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`min-h-[36px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-emerald-500 text-[#041B15] font-semibold'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Register
              </button>
            </div>
          )}

          {/* Protected Route Notice */}
          {redirectNotice && !errorMessage && !successMessage && (
            <div className="mt-5 rounded-lg border border-white/10 bg-[#090C10] px-3.5 py-2.5 text-xs text-[#CBD5E1]">
              {redirectNotice}
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-[#1B1115] p-3.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {/* Success Banner */}
          {successMessage && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-[#121C18] p-3.5 text-xs text-emerald-200"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{successMessage}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-full-name" className="block text-xs font-medium text-[#CBD5E1]">
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <UserIcon
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-full-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Aarav Kulkarni"
                    disabled={submitting}
                    className="w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] pl-9 pr-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#CBD5E1]">
                Work Email
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ops@yourbusiness.in"
                  disabled={submitting}
                  className="w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] pl-9 pr-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    disabled={submitting}
                    className="w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] pl-9 pr-10 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#CBD5E1] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-medium text-[#CBD5E1]"
                >
                  Confirm Password
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    disabled={submitting}
                    className="w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] pl-9 pr-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>
                {mode === 'login' && (submitting ? 'Signing in...' : 'Sign In')}
                {mode === 'register' && (submitting ? 'Creating account...' : 'Create Account')}
                {mode === 'reset' && (submitting ? 'Sending link...' : 'Send Password Reset Email')}
              </span>
            </button>
          </form>

          {mode === 'reset' && (
            <div className="mt-5 border-t border-white/10 pt-4 text-center">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1200px] text-center text-xs text-[#64748B]">
        Firebase Email/Password Authentication · Project{' '}
        <span className="font-mono text-[#94A3B8]">callflow-2f5ca</span>
      </footer>
    </div>
  );
}
