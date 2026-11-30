import { useState, type FormEvent } from 'react';
import { AlertCircle, Copy, Link2, Phone, Plus } from 'lucide-react';
import { Drawer } from '../../../components/dashboard/ui/Drawer';
import { Modal } from '../../../components/dashboard/ui/Modal';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import type { DashboardDemoStore, PhoneNumberRecord, WorkspaceUiState } from '../../../types/dashboard';
import type { TelephonyProviderId } from '../../../types/tenant';

interface PhoneNumbersPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
  onAddPhoneNumber: (record: PhoneNumberRecord) => void;
  onTogglePhoneActive: (id: string) => void;
}

export function PhoneNumbersPage({
  store,
  uiState,
  onRetryState,
  onAddPhoneNumber,
  onTogglePhoneActive,
}: PhoneNumbersPageProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [inspectingLine, setInspectingLine] = useState<PhoneNumberRecord | null>(null);
  const [checkFeedback, setCheckFeedback] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [label, setLabel] = useState('');
  const [virtualNumber, setVirtualNumber] = useState('');
  const [provider, setProvider] = useState<TelephonyProviderId>('exotel');
  const [assignedDesk, setAssignedDesk] = useState('');
  const [formError, setFormError] = useState('');

  if (uiState === 'loading') return <LoadingSkeleton variant="table" />;
  if (uiState === 'error') return <ErrorStateCard onRetry={onRetryState} />;

  const activeLines = uiState === 'empty' ? [] : store.phoneNumbers;

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    if (label.trim().length < 2) {
      setFormError('Enter a descriptive line label (e.g., Mumbai Front Desk).');
      return;
    }
    const digits = virtualNumber.replace(/\D/g, '');
    if (digits.length < 10) {
      setFormError('Enter a valid Indian virtual phone number with STD or +91 code.');
      return;
    }

    const endpointId = `wh_${provider.slice(0, 3)}_${Date.now().toString().slice(-4)}`;
    onAddPhoneNumber({
      id: `ph_${Date.now()}`,
      businessId: store.businessProfile.id,
      label: label.trim(),
      virtualNumberE164: virtualNumber.trim().startsWith('+')
        ? virtualNumber.trim()
        : `+91 ${virtualNumber.trim()}`,
      provider,
      webhookEndpointId: endpointId,
      isActive: true,
      connectionState: 'not_connected',
      assignedDesk: assignedDesk.trim() || 'General Inbound Desk',
      callsLast30Days: 0,
      createdAt: new Date().toISOString(),
    });

    setLabel('');
    setVirtualNumber('');
    setAssignedDesk('');
    setFormError('');
    setIsAddOpen(false);
  }

  function handleCopyWebhook(line: PhoneNumberRecord) {
    const url = `https://asia-south1-callflow.cloudfunctions.net/telephonyWebhook/${line.businessId}/${line.webhookEndpointId}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(line.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
            Phone Numbers
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Manage cloud telephony virtual numbers and inspect tenant-scoped webhook endpoints.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Virtual Number</span>
        </button>
      </div>

      {/* Honest Integration Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-[#17140E] p-4 text-xs text-[#FDE68A]">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
        <p className="leading-relaxed">
          Telephony webhooks are not connected in this demo workspace. Adding or toggling virtual
          lines updates local configuration state only; live call ingestion requires deploying
          Firebase Cloud Functions and linking your Exotel, Knowlarity, or Ozonetel webhook.
        </p>
      </div>

      {activeLines.length === 0 ? (
        <EmptyStateCard
          title="No virtual numbers added"
          description="Add your cloud telephony virtual number to generate a dedicated tenant webhook endpoint."
          actionLabel="Add Virtual Number"
          onAction={() => setIsAddOpen(true)}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#10151D]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#090C10]/60 text-[#94A3B8]">
                  <th className="px-5 py-3 font-medium">Line Label &amp; Number</th>
                  <th className="px-5 py-3 font-medium">Provider</th>
                  <th className="px-5 py-3 font-medium">Connection Status</th>
                  <th className="px-5 py-3 font-medium text-right">Calls (30d)</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {activeLines.map((line) => (
                  <tr key={line.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <Phone className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                        <div>
                          <p className="font-medium text-[#F3F6FA]">{line.label}</p>
                          <p className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                            {line.virtualNumberE164} · {line.assignedDesk}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 capitalize text-[#CBD5E1]">{line.provider}</td>
                    <td className="px-5 py-4">
                      <span className="text-xs font-medium text-amber-400">
                        Not Connected · Integration Pending
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-[#E2E8F0] tabular-nums">
                      {line.callsLast30Days.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onTogglePhoneActive(line.id)}
                          className="rounded-md border border-white/10 bg-[#090C10] px-2.5 py-1 text-xs text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
                        >
                          {line.isActive ? 'Enabled' : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setInspectingLine(line);
                            setCheckFeedback('');
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#090C10] px-2.5 py-1 text-xs text-emerald-400 hover:bg-white/5 cursor-pointer"
                        >
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Webhook</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Virtual Number Modal */}
      <Modal
        isOpen={isAddOpen}
        title="Add Virtual Phone Number"
        subtitle={`Quota usage: ${store.phoneNumbers.length} of ${store.subscription.includedVirtualNumbers} included lines`}
        onClose={() => setIsAddOpen(false)}
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Line Label</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Viman Nagar Clinic Desk"
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Virtual Number (E.164)
              </label>
              <input
                type="tel"
                value={virtualNumber}
                onChange={(e) => setVirtualNumber(e.target.value)}
                placeholder="+91 20 6721 4950"
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Telephony Provider
              </label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as TelephonyProviderId)}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              >
                <option value="exotel">Exotel</option>
                <option value="knowlarity">Knowlarity</option>
                <option value="ozonetel">Ozonetel</option>
                <option value="twilio">Twilio</option>
                <option value="custom_webhook">Custom Webhook</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Assigned Desk / Branch
            </label>
            <input
              type="text"
              value={assignedDesk}
              onChange={(e) => setAssignedDesk(e.target.value)}
              placeholder="Front Desk Reception"
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] hover:bg-emerald-400 cursor-pointer"
            >
              Save Number Draft
            </button>
          </div>
        </form>
      </Modal>

      {/* Webhook Configuration Drawer */}
      <Drawer
        isOpen={inspectingLine !== null}
        title={inspectingLine?.label ?? 'Webhook Setup'}
        subtitle={inspectingLine?.virtualNumberE164}
        onClose={() => setInspectingLine(null)}
      >
        {inspectingLine && (
          <div className="space-y-5 text-xs">
            <div>
              <p className="font-medium text-[#94A3B8]">Tenant Webhook Endpoint Pattern</p>
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#090C10] p-3">
                <code className="break-all font-mono text-[11px] text-emerald-300">
                  {`https://asia-south1-callflow.cloudfunctions.net/telephonyWebhook/${inspectingLine.businessId}/${inspectingLine.webhookEndpointId}`}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyWebhook(inspectingLine)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-white/10 px-2 py-1 text-[11px] text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  <span>{copiedId === inspectingLine.id ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <dl className="divide-y divide-white/10 border-y border-white/10">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#94A3B8]">Provider Adapter</dt>
                <dd className="capitalize text-[#F3F6FA]">{inspectingLine.provider}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#94A3B8]">Connection State</dt>
                <dd className="text-amber-400">Not Connected (Demo)</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#94A3B8]">Signature Verification</dt>
                <dd className="font-mono text-[#CBD5E1]">HMAC-SHA256 Required</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() =>
                setCheckFeedback(
                  'Live webhook verification is unavailable in demo mode. Deploy Stage 3 Cloud Functions and configure provider secrets to verify live events.'
                )
              }
              className="w-full rounded-lg border border-white/15 bg-[#090C10] py-2.5 text-xs font-medium text-[#F3F6FA] hover:bg-white/5 cursor-pointer"
            >
              Check Live Webhook Connection
            </button>

            {checkFeedback && (
              <div className="rounded-lg border border-amber-500/25 bg-[#17140E] p-3 leading-relaxed text-[#FDE68A]">
                {checkFeedback}
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
