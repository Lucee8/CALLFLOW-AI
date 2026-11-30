import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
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
import type {
  CallOutcomeStatus,
  CallRecord,
  WhatsAppDispatchStatus,
} from '../../../types/automation';
import type { DashboardDemoStore, WorkspaceUiState } from '../../../types/dashboard';

interface CallHistoryPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
}

function formatDuration(seconds: number): string {
  if (seconds <= 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CallHistoryPage({
  store,
  uiState,
  onRetryState,
}: CallHistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | CallOutcomeStatus>('all');
  const [lineFilter, setLineFilter] = useState<string>('all');
  const [dispatchFilter, setDispatchFilter] = useState<'all' | WhatsAppDispatchStatus>('all');
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);

  const filteredCalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.calls.filter((call) => {
      if (outcomeFilter !== 'all' && call.outcome !== outcomeFilter) return false;
      if (lineFilter !== 'all' && call.phoneConfigId !== lineFilter) return false;
      if (dispatchFilter !== 'all' && call.whatsappDispatchStatus !== dispatchFilter) return false;
      if (!q) return true;
      return (
        call.id.toLowerCase().includes(q) ||
        call.callerNumberE164.toLowerCase().includes(q) ||
        (call.callerName ?? '').toLowerCase().includes(q)
      );
    });
  }, [store.calls, searchQuery, outcomeFilter, lineFilter, dispatchFilter]);

  if (uiState === 'loading') return <LoadingSkeleton variant="table" />;
  if (uiState === 'error') return <ErrorStateCard onRetry={onRetryState} />;

  const activeCalls = uiState === 'empty' ? [] : filteredCalls;

  function getPhoneInfo(id: string) {
    return store.phoneNumbers.find((p) => p.id === id);
  }

  function getRuleAndTemplate(ruleId?: string) {
    const rule = store.automations.find((r) => r.id === ruleId);
    const template = rule
      ? store.templates.find((t) => t.id === rule.templateId)
      : undefined;
    return { rule, template };
  }

  function handleExportCsv() {
    const headers = [
      'Call ID',
      'Caller Name',
      'Caller Number',
      'Virtual Line',
      'Outcome',
      'Duration (s)',
      'Started At (IST)',
      'WhatsApp Dispatch',
    ];
    const rows = activeCalls.map((c) => [
      c.id,
      c.callerName ?? 'Unknown',
      c.callerNumberE164,
      getPhoneInfo(c.phoneConfigId)?.label ?? c.phoneConfigId,
      c.outcome,
      String(c.durationSeconds),
      c.startedAt,
      c.whatsappDispatchStatus,
    ]);
    const csv = [headers, ...rows]
      .map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'callflow-call-history-demo.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
            Call History
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Searchable inbound call log paired with matched automation rules and WhatsApp delivery receipts.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={activeCalls.length === 0}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-white/15 bg-[#10151D] px-4 py-2 text-xs font-medium text-[#E2E8F0] transition-colors hover:bg-white/5 disabled:opacity-40 sm:self-auto cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#10151D] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search caller name, +91 number, or call ID..."
            className="w-full min-h-[38px] rounded-lg border border-white/10 bg-[#090C10] pl-9 pr-3 py-1.5 text-xs text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#090C10] p-1">
            {(['all', 'missed', 'answered', 'after_hours', 'busy'] as const).map((outcome) => (
              <button
                key={outcome}
                type="button"
                onClick={() => setOutcomeFilter(outcome)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize whitespace-nowrap transition-colors cursor-pointer ${
                  outcomeFilter === outcome
                    ? 'bg-emerald-500 text-[#041B15] font-semibold'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {outcome === 'after_hours' ? 'After-Hours' : outcome}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by virtual number"
            value={lineFilter}
            onChange={(e) => setLineFilter(e.target.value)}
            className="min-h-[36px] rounded-lg border border-white/10 bg-[#090C10] px-3 py-1.5 text-xs text-[#E2E8F0] focus:border-emerald-400 focus:outline-none"
          >
            <option value="all">All Virtual Lines</option>
            {store.phoneNumbers.map((line) => (
              <option key={line.id} value={line.id}>
                {line.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by WhatsApp dispatch status"
            value={dispatchFilter}
            onChange={(e) =>
              setDispatchFilter(e.target.value as 'all' | WhatsAppDispatchStatus)
            }
            className="min-h-[36px] rounded-lg border border-white/10 bg-[#090C10] px-3 py-1.5 text-xs text-[#E2E8F0] focus:border-emerald-400 focus:outline-none"
          >
            <option value="all">All WhatsApp Statuses</option>
            <option value="read">Read</option>
            <option value="delivered">Delivered</option>
            <option value="sent">Sent</option>
            <option value="skipped_cooldown">Cooldown Skipped</option>
            <option value="skipped_opt_out">Opt-Out Skipped</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Table or Empty State */}
      {activeCalls.length === 0 ? (
        <EmptyStateCard
          title="No call records match the current filters"
          description={
            uiState === 'empty'
              ? 'Incoming call events from your connected telephony webhook will appear in this log.'
              : 'Try clearing your search query or switching back to all call outcomes.'
          }
          actionLabel={uiState === 'empty' ? undefined : 'Reset Filters'}
          onAction={
            uiState === 'empty'
              ? undefined
              : () => {
                  setSearchQuery('');
                  setOutcomeFilter('all');
                  setLineFilter('all');
                  setDispatchFilter('all');
                }
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#10151D]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#090C10]/60 text-[#94A3B8]">
                  <th className="px-5 py-3 font-medium">Caller</th>
                  <th className="px-5 py-3 font-medium">Line &amp; Agent</th>
                  <th className="px-5 py-3 font-medium">Outcome</th>
                  <th className="px-5 py-3 font-medium">Duration</th>
                  <th className="px-5 py-3 font-medium">WhatsApp Status</th>
                  <th className="px-5 py-3 font-medium text-right">Call Timestamp (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {activeCalls.map((call) => {
                  const phone = getPhoneInfo(call.phoneConfigId);
                  return (
                    <tr
                      key={call.id}
                      onClick={() => setSelectedCall(call)}
                      className="transition-colors hover:bg-white/[0.03] cursor-pointer"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#F3F6FA]">
                          {call.callerName ?? 'Unknown Caller'}
                        </p>
                        <p className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                          {call.callerNumberE164} · {call.id}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-[#E2E8F0]">{phone?.label ?? call.phoneConfigId}</p>
                        <p className="text-[11px] text-[#94A3B8]">
                          {call.assignedAgentName ?? 'Unassigned / Automated'}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <CallOutcomeLabel outcome={call.outcome} />
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[#CBD5E1] tabular-nums">
                        {formatDuration(call.durationSeconds)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <WhatsAppStatusLabel status={call.whatsappDispatchStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {new Date(call.startedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Call Detail Drawer */}
      <Drawer
        isOpen={selectedCall !== null}
        title={selectedCall?.callerName ?? 'Call Inspection'}
        subtitle={
          selectedCall
            ? `${selectedCall.id} · ${selectedCall.callerNumberE164}`
            : undefined
        }
        onClose={() => setSelectedCall(null)}
      >
        {selectedCall && (() => {
          const phone = getPhoneInfo(selectedCall.phoneConfigId);
          const { rule, template } = getRuleAndTemplate(selectedCall.matchedRuleId);
          return (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#94A3B8]">Telephony Record</p>
                <dl className="mt-2 divide-y divide-white/10 border-y border-white/10 text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Direction</dt>
                    <dd className="capitalize text-[#F3F6FA]">{selectedCall.direction}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Outcome</dt>
                    <dd><CallOutcomeLabel outcome={selectedCall.outcome} /></dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Virtual Line</dt>
                    <dd className="font-mono text-[#E2E8F0]">
                      {phone ? `${phone.label} (${phone.virtualNumberE164})` : selectedCall.phoneConfigId}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Duration</dt>
                    <dd className="font-mono text-[#E2E8F0] tabular-nums">
                      {formatDuration(selectedCall.durationSeconds)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Started (IST)</dt>
                    <dd className="font-mono text-[#E2E8F0] tabular-nums">
                      {selectedCall.startedAt}
                    </dd>
                  </div>
                </dl>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#94A3B8]">
                  Automation &amp; WhatsApp Receipt
                </p>
                <dl className="mt-2 divide-y divide-white/10 border-y border-white/10 text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Matched Rule</dt>
                    <dd className="text-[#F3F6FA]">{rule?.name ?? 'No matching rule'}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Dispatch Status</dt>
                    <dd><WhatsAppStatusLabel status={selectedCall.whatsappDispatchStatus} /></dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Message ID</dt>
                    <dd className="font-mono text-[#CBD5E1]">
                      {selectedCall.whatsappMessageId ?? 'Not dispatched'}
                    </dd>
                  </div>
                </dl>

                {template && (
                  <div className="mt-4 rounded-xl border border-emerald-500/20 bg-[#121C18] p-4">
                    <p className="font-mono text-[11px] text-emerald-400">{template.name}</p>
                    {template.headerText && (
                      <p className="mt-2 text-xs font-semibold text-[#F3F6FA]">
                        {template.headerText}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs leading-relaxed text-[#D1FAE5]/90">
                      {template.bodyText}
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-white/10 bg-[#090C10] p-3.5 text-xs text-[#94A3B8]">
                Demo call record preview. Live webhook ingestion and WhatsApp message re-dispatch
                activate once Firebase Cloud Functions and Meta WABA are connected.
              </div>
            </div>
          );
        })()}
      </Drawer>
    </div>
  );
}
