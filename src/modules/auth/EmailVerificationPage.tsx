import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
  Send,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mapFirebaseAuthError } from '../../services/authService';

interface EmailVerificationPageProps {
  pendingOobCode?: string | null;
  onClearOobCode?: () => void;
  onVerified: () => void;
  onBackToLanding: () => void;
}

const RESEND_COOLDOWN_SECONDS = 45;

export function EmailVerificationPage({
  pendingOobCode,
  onClearOobCode,
  onVerified,
  onBackToLanding,
}: EmailVerificationPageProps) {
  const {
    user,
    emailVerified,
    resendVerificationEmail,
    refreshUser,
    verifyEmailWithCode,
    logout,
  } = useAuth();

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState(
    'A verification email has been sent. Open the link in your inbox, then refresh your verification status below.'
  );
  const appliedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (emailVerified) {
      onVerified();
    }
  }, [emailVerified, onVerified]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!pendingOobCode || appliedCodeRef.current === pendingOobCode) return;
    appliedCodeRef.current = pendingOobCode;

    let cancelled = false;
    async function applyCode() {
      setChecking(true);
      setErrorMessage('');
      try {
        const updated = await verifyEmailWithCode(pendingOobCode!);
        if (cancelled) return;
        onClearOobCode?.();
        if (updated?.emailVerified) {
          onVerified();
        } else {
          setStatusMessage('Email verification confirmed. Sign in or refresh to continue.');
        }
      } catch (err) {
        if (cancelled) return;
        onClearOobCode?.();
        setErrorMessage(mapFirebaseAuthError(err));
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    }

    void applyCode();
    return () => {
      cancelled = true;
    };
  }, [pendingOobCode, verifyEmailWithCode, onClearOobCode, onVerified]);

  async function handleRefreshStatus() {
    setChecking(true);
    setErrorMessage('');
    try {
      const updated = await refreshUser();
      if (updated?.emailVerified) {
        onVerified();
        return;
      }
      setStatusMessage(
        'Your email is still pending verification. Click the confirmation link sent to your inbox (check Spam/Promotions if missing) and try again.'
      );
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setChecking(false);
    }
  }

  async function handleResendEmail() {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setErrorMessage('');
    try {
      await resendVerificationEmail();
      const updated = await refreshUser();
      if (updated?.emailVerified) {
        onVerified();
        return;
      }
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStatusMessage(
        `Verification email re-sent to ${user?.email ?? 'your inbox'}. Open the latest link and refresh below.`
      );
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setResending(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#090C10] px-6 py-8 text-[#F3F6FA]">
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

      <main className="mx-auto my-10 w-full max-w-md">
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 sm:p-8">
          <div className="border-b border-white/10 pb-5">
            <div className="flex items-center gap-2.5 text-xs font-medium text-emerald-400">
              <MailCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Step 1 of 2 · Verify Work Email</span>
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
              Verify your email to continue
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
              We sent a Firebase verification link to{' '}
              <span className="font-mono font-medium text-[#F3F6FA]">
                {user?.email ?? 'your registered email'}
              </span>
              . Business workspace creation is unlocked as soon as your email is verified.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-[#1B1115] p-3.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {statusMessage && !errorMessage && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-500/25 bg-[#121C18] p-3.5 text-xs text-emerald-200"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{statusMessage}</p>
            </div>
          )}

          <ol className="mt-5 space-y-2.5 rounded-lg border border-white/10 bg-[#090C10] p-4 text-xs text-[#CBD5E1]">
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-emerald-400">01</span>
              <span>Open the verification email from CALLFLOW / Firebase Auth.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-emerald-400">02</span>
              <span>Click the confirmation link inside the message.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-emerald-400">03</span>
              <span>Return to this tab and select Refresh Verification Status.</span>
            </li>
          </ol>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={handleRefreshStatus}
              disabled={checking}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
            >
              {checking ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{checking ? 'Checking status...' : 'Refresh Verification Status'}</span>
            </button>

            <button
              type="button"
              onClick={handleResendEmail}
              disabled={resending || cooldown > 0}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#090C10] px-4 py-2 text-xs font-medium text-[#E2E8F0] transition-colors hover:border-white/30 hover:text-white disabled:opacity-60 cursor-pointer"
            >
              {resending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {resending
                  ? 'Sending verification email...'
                  : cooldown > 0
                    ? `Resend Available in ${cooldown}s`
                    : 'Resend Verification Email'}
              </span>
            </button>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
            <span className="text-[#64748B]">Wrong email address?</span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 font-medium text-[#CBD5E1] hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingOut ? 'Signing out...' : 'Sign out & switch account'}</span>
            </button>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1200px] text-center text-xs text-[#64748B]">
        Firebase Email Verification Required · Project{' '}
        <span className="font-mono text-[#94A3B8]">callflow-2f5ca</span>
      </footer>
    </div>
  );
}
