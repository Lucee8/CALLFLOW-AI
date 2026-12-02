import { useState } from 'react';
import { ArrowRight, CheckCircle2, PauseCircle } from 'lucide-react';
import { CallVolumeTrendChart } from '../../../components/dashboard/ui/Charts';
import { Drawer } from '../../../components/dashboard/ui/Drawer';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import {
  CallOutcomeLabel,
  WhatsAppStatusLabel,
} from '../../../components/dashboard/ui/StatusText';
import type { CallRecord } from '../../../types/automation';
import type {
  DashboardDemoStore,
  DashboardPageId,
  WorkspaceUiState,
} from '../../../types/dashboard';

interface OverviewPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
  onNavigate: (page: DashboardPageId) => void;
}

export function OverviewPage({
  store,
  uiState,
  onRetryState,
  onNavigate,
}: OverviewPageProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14>(14);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);

  if (uiState === 'loading') {
    return <LoadingSkeleton variant="dashboard" />;
  }

  if (uiState === 'error') {
    return <ErrorStateCard onRetry={onRetryState} />;
  }

  if (uiState === 'empty') {
    return (
      <EmptyStateCard
        title="No call activity recorded yet"
        description="Once a cloud telephony webhook is connected to your business workspace, incoming calls and automated WhatsApp follow-ups will appear here."
        actionLabel="Configure Phone Numbers"
        onAction={() => onNavigate('phone_numbers')}
      />
    );
  }

  const series =
    rangeDays === 7 ? store.analyticsDaily.slice(-7) : store.analyticsDaily;

  const totalCalls = series.reduce((sum, d) => sum + d.totalCalls, 0);
  const missedCalls = series.reduce((sum, d) => sum + d.missedCalls, 0);
  const whatsappSent = series.reduce((sum, d) => sum + d.whatsappSent, 0);
  const whatsappDelivered = series.reduce((sum, d) => sum + d.whatsappDelivered, 0);
  const whatsappRead = series.reduce((sum, d) => sum + d.whatsappRead, 0);
  const deliveryRate =
    whatsappSent > 0 ? ((whatsappDelivered / whatsappSent) * 100).toFixed(1) : '0.0';
  const readRate =
    whatsappDelivered > 0 ? ((whatsappRead / whatsappDelivered) * 100).toFixed(1) : '0.0';

  const activeRulesCount = store.automations.filter((r) => r.isEnabled).length;
  const recentCalls = store.calls.slice(0, 5);
  const profile = store.businessProfile;
  const openDaysCount = profile.businessHours.filter((d) => d.isOpen).length;

  function getPhoneLabel(phoneConfigId: string): string {
    return (
      store.phoneNumbers.find((p) => p.id === phoneConfigId)?.label ??
      phoneConfigId
    );
  }

  function getRuleName(ruleId?: string): string {
    if (!ruleId) return 'None matched';
    return store.automations.find((r) => r.id === ruleId)?.name ?? ruleId;
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
            Workspace Overview
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            {profile.name} · {profile.city}, {profile.state} · Timezone {profile.timezone}
          </p>
        </div>

        <div
          role="group"
          aria-label="Date range"
          className="inline-flex items-center gap-1 self-start rounded-lg border border-white/10 bg-[#10151D] p-1 sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setRangeDays(7)}
            aria-pressed={rangeDays === 7}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              rangeDays === 7
                ? 'bg-emerald-500 text-[#041B15] font-semibold'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => setRangeDays(14)}
            aria-pressed={rangeDays === 14}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              rangeDays === 14
                ? 'bg-emerald-500 text-[#041B15] font-semibold'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            Last 14 Days
          </button>
        </div>
      </div>

      {/* Persisted Firestore Business Workspace Strip */}
      <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <p className="text-xs font-semibold text-emerald-400">
              Active Business Workspace (Persisted in Firestore)
            </p>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Call logs, analytics charts, templates, and automation metrics below remain sample demo data until telephony &amp; WhatsApp webhooks are connected.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-medium text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            Edit Business Profile
          </button>
        </div>
        <dl className="mt-3.5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-[#64748B]">Business Name &amp; Category</dt>
            <dd className="mt-1 font-medium text-[#F3F6FA]">{profile.name}</dd>
            <dd className="mt-0.5 text-[#94A3B8]">{profile.industry}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Location</dt>
            <dd className="mt-1 text-[#F3F6FA]">
              {profile.city}, {profile.state}
              {profile.country ? ` · ${profile.country}` : ''}
            </dd>
            <dd className="mt-0.5 truncate text-[#94A3B8]">
              {profile.address || (profile.pinCode ? `PIN ${profile.pinCode}` : 'No street address set')}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Contact</dt>
            <dd className="mt-1 font-mono text-[#F3F6FA]">{profile.supportPhoneE164}</dd>
            <dd className="mt-0.5 truncate text-[#94A3B8]">
              {profile.businessEmail || profile.websiteUrl || 'Email not specified'}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Schedule &amp; Tenant ID</dt>
            <dd className="mt-1 font-mono text-[#F3F6FA]">
              {openDaysCount} working days · {profile.timezone}
            </dd>
            <dd className="mt-0.5 truncate font-mono text-[11px] text-[#64748B]">{profile.id}</dd>
          </div>
        </dl>
      </div>

      {/* KPI Row (Demo Operational Data) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
          <p className="text-xs font-medium text-[#94A3B8]">Incoming Calls ({rangeDays}d)</p>
          <p className="mt-3 font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums">
            {totalCalls.toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-xs text-[#94A3B8]">
            Across {store.phoneNumbers.filter((p) => p.isActive).length} active virtual lines
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
          <p className="text-xs font-medium text-[#94A3B8]">Missed Calls Captured</p>
          <p className="mt-3 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {missedCalls.toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-xs text-[#94A3B8]">
            {totalCalls > 0 ? ((missedCalls / totalCalls) * 100).toFixed(1) : '0.0'}% of inbound traffic
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
          <p className="text-xs font-medium text-[#94A3B8]">WhatsApp Dispatched</p>
          <p className="mt-3 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {whatsappSent.toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-xs text-[#94A3B8]">
            {deliveryRate}% delivered · {readRate}% read rate
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
          <p className="text-xs font-medium text-[#94A3B8]">Monthly Quota Used</p>
          <p className="mt-3 font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums">
            {store.subscription.messagesUsedThisCycle.toLocaleString('en-IN')}
            <span className="text-sm font-normal text-[#94A3B8]">
              {' '}
              / {store.subscription.monthlyMessageQuota.toLocaleString('en-IN')}
            </span>
          </p>
          <p className="mt-2 text-xs text-[#94A3B8]">
            {activeRulesCount} of {store.automations.length} automation rules enabled
          </p>
        </div>
      </div>

      {/* Main Chart & Automation Summary Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
                Call Volume vs. WhatsApp Follow-Ups
              </h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Hover any day bar to inspect inbound call count and delivered WhatsApp templates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>Full Analytics</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <CallVolumeTrendChart data={series} />
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#10151D] p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
                Automation Summary
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('automations')}
                className="text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>

            <ul className="divide-y divide-white/10">
              {store.automations.map((rule) => (
                <li key={rule.id} className="py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F3F6FA]">
                        {rule.name}
                      </p>
                      <p className="mt-1 text-xs text-[#94A3B8]">
                        Triggers: {rule.triggerOutcomes.join(', ')} · {rule.delaySeconds}s delay
                      </p>
                    </div>
                    {rule.isEnabled ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Active</span>
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#94A3B8]">
                        <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Paused</span>
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94A3B8]">Approved Templates</span>
              <span className="font-mono font-medium text-[#F3F6FA] tabular-nums">
                {store.templates.filter((t) => t.approvalStatus === 'approved').length} /{' '}
                {store.templates.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('templates')}
              className="mt-3 w-full rounded-lg border border-white/10 bg-[#090C10] py-2 text-xs font-medium text-[#E2E8F0] transition-colors hover:bg-white/5 cursor-pointer"
            >
              Open Template Studio
            </button>
          </div>
        </div>
      </div>

      {/* Recent Calls Table */}
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#10151D]">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
              Recent Inbound Calls
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Click any call row to inspect matched rule and WhatsApp template receipt.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('calls')}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>All Call History</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#090C10]/60 text-[#94A3B8]">
                <th className="px-6 py-3 font-medium">Caller</th>
                <th className="px-6 py-3 font-medium">Virtual Line</th>
                <th className="px-6 py-3 font-medium">Outcome</th>
                <th className="px-6 py-3 font-medium">Duration</th>
                <th className="px-6 py-3 font-medium">WhatsApp Status</th>
                <th className="px-6 py-3 font-medium text-right">Time (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {recentCalls.map((call) => (
                <tr
                  key={call.id}
                  onClick={() => setSelectedCall(call)}
                  className="transition-colors hover:bg-white/[0.03] cursor-pointer"
                >
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-[#F3F6FA]">
                      {call.callerName ?? 'Unknown Caller'}
                    </p>
                    <p className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                      {call.callerNumberE164}
                    </p>
                  </td>
                  <td className="px-6 py-3.5 text-[#CBD5E1] whitespace-nowrap">
                    {getPhoneLabel(call.phoneConfigId)}
                  </td>
                  <td className="px-6 py-3.5 whitespace-nowrap">
                    <CallOutcomeLabel outcome={call.outcome} />
                  </td>
                  <td className="px-6 py-3.5 font-mono text-[#CBD5E1] tabular-nums">
                    {call.durationSeconds > 0 ? `${call.durationSeconds}s` : '—'}
                  </td>
                  <td className="px-6 py-3.5 whitespace-nowrap">
                    <WhatsAppStatusLabel status={call.whatsappDispatchStatus} />
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                    {new Date(call.startedAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Call Inspection Drawer */}
      <Drawer
        isOpen={selectedCall !== null}
        title={selectedCall?.callerName ?? selectedCall?.callerNumberE164 ?? 'Call Details'}
        subtitle={selectedCall ? `${selectedCall.id} · ${selectedCall.callerNumberE164}` : undefined}
        onClose={() => setSelectedCall(null)}
      >
        {selectedCall && (
          <div className="space-y-5 text-sm">
            <dl className="divide-y divide-white/10 border-y border-white/10 text-xs">
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#94A3B8]">Call Outcome</dt>
                <dd><CallOutcomeLabel outcome={selectedCall.outcome} /></dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#94A3B8]">Virtual Number</dt>
                <dd className="text-[#F3F6FA]">{getPhoneLabel(selectedCall.phoneConfigId)}</dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#94A3B8]">Matched Rule</dt>
                <dd className="text-[#F3F6FA]">{getRuleName(selectedCall.matchedRuleId)}</dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#94A3B8]">WhatsApp Dispatch</dt>
                <dd><WhatsAppStatusLabel status={selectedCall.whatsappDispatchStatus} /></dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => {
                setSelectedCall(null);
                onNavigate('calls');
              }}
              className="w-full rounded-lg bg-emerald-500 py-2.5 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 cursor-pointer"
            >
              Open Full Call History
            </button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
