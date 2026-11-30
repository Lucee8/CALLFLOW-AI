import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  app,
  testFirestoreConnection,
  type ConnectionTestResult,
} from '../../services/firebase';

interface IntegrationsStatusPanelProps {
  firebaseConfigured: boolean;
}

export function IntegrationsStatusPanel({
  firebaseConfigured,
}: IntegrationsStatusPanelProps) {
  const { user } = useAuth();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);

  async function handleRunConnectionTest() {
    setTesting(true);
    try {
      const result = await testFirestoreConnection();
      setTestResult(result);
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
              Firebase Authentication &amp; Cloud Firestore
            </h3>
            <p className="mt-1 text-xs text-[#94A3B8]">
              SDK initialized for project{' '}
              <span className="font-mono text-[#E2E8F0]">
                {app.options.projectId ?? 'unknown'}
              </span>{' '}
              · {user ? `Signed in as ${user.email}` : 'No active user session'} · Firestore business data sync pending.
            </p>
          </div>

          <span
            className={`text-xs font-medium whitespace-nowrap ${
              firebaseConfigured ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {user
              ? 'Auth Active (Firestore Sync Pending)'
              : firebaseConfigured
                ? 'SDK Initialized (Sign-In Required)'
                : 'Not Configured'}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <p className="text-xs text-[#94A3B8]">
            Verify live Firestore server reachability for{' '}
            <span className="font-mono text-[#CBD5E1]">test/connection</span> without
            altering security rules.
          </p>
          <button
            type="button"
            disabled={testing}
            onClick={handleRunConnectionTest}
            className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-white/15 bg-[#090C10] px-3.5 py-1.5 text-xs font-medium text-[#F3F6FA] transition-colors hover:bg-white/5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{testing ? 'Checking...' : 'Run Firestore Connection Check'}</span>
          </button>
        </div>

        {testResult && (
          <div
            className={`mt-3 rounded-lg border p-3 text-xs ${
              testResult.status === 'connected'
                ? 'border-emerald-500/30 bg-[#121C18] text-emerald-300'
                : 'border-amber-500/25 bg-[#17140E] text-[#FDE68A]'
            }`}
          >
            <p className="font-mono font-medium">
              Status: {testResult.status} · Project: {testResult.projectId}
            </p>
            <p className="mt-1 leading-relaxed">{testResult.message}</p>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
            Cloud Telephony Webhook Adapter (Exotel / Knowlarity / Ozonetel)
          </h3>
          <span className="text-xs font-medium text-amber-400">
            Not Connected · Server-Side Cloud Functions Pending
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
          TelephonyProviderAdapter contract defined in src/services/contracts/telephony.ts.
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
            WhatsApp Business API Adapter (Meta Cloud API / Gupshup / Interakt)
          </h3>
          <span className="text-xs font-medium text-amber-400">
            Not Connected · WABA Credentials Pending
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
          WhatsAppProviderAdapter contract defined in src/services/contracts/whatsapp.ts.
        </p>
      </div>
    </div>
  );
}
