import { useState } from 'react';
import { Download } from 'lucide-react';
import {
  CallVolumeTrendChart,
  HourlyDistributionChart,
} from '../../../components/dashboard/ui/Charts';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import type { DashboardDemoStore, WorkspaceUiState } from '../../../types/dashboard';

interface AnalyticsPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
}

export function AnalyticsPage({
  store,
  uiState,
  onRetryState,
}: AnalyticsPageProps) {
  const [range, setRange] = useState<'7d' | '14d'>('14d');

  if (uiState === 'loading') return <LoadingSkeleton variant="dashboard" />;
  if (uiState === 'error') return <ErrorStateCard onRetry={onRetryState} />;
  if (uiState === 'empty') {
    return (
      <EmptyStateCard
        title="No analytics data available"
        description="Daily call outcomes, WhatsApp delivery percentages, and hourly IST traffic will populate once incoming calls are logged."
      />
    );
  }

  const dailyRows =
    range === '7d' ? store.analyticsDaily.slice(-7) : store.analyticsDaily;

  const totals = dailyRows.reduce(
    (acc, row) => ({
      calls: acc.calls + row.totalCalls,
      missed: acc.missed + row.missedCalls,
      sent: acc.sent + row.whatsappSent,
      delivered: acc.delivered + row.whatsappDelivered,
      read: acc.read + row.whatsappRead,
      skipped: acc.skipped + row.cooldownSkipped,
    }),
    { calls: 0, missed: 0, sent: 0, delivered: 0, read: 0, skipped: 0 }
  );

  const deliveryRate =
    totals.sent > 0 ? ((totals.delivered / totals.sent) * 100).toFixed(1) : '0.0';
  const readRate =
    totals.delivered > 0 ? ((totals.read / totals.delivered) * 100).toFixed(1) : '0.0';

  function exportReportCsv() {
    const headers = [
      'Date',
      'Total Calls',
      'Missed Calls',
      'Answered Calls',
      'After-Hours',
      'WhatsApp Sent',
      'Delivered',
      'Read',
      'Cooldown Skipped',
    ];
    const csv = [
      headers,
      ...dailyRows.map((r) => [
        r.isoDate,
        String(r.totalCalls),
        String(r.missedCalls),
        String(r.answeredCalls),
        String(r.afterHoursCalls),
        String(r.whatsappSent),
        String(r.whatsappDelivered),
        String(r.whatsappRead),
        String(r.cooldownSkipped),
      ]),
    ]
      .map((line) => line.join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `callflow-analytics-${range}-demo.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Date-wise call performance, WhatsApp delivery funnel, and IST hourly traffic (demo dataset).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#10151D] p-1">
            {(['7d', '14d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-3 py-1 text-xs font-medium uppercase transition-colors cursor-pointer ${
                  range === r
                    ? 'bg-emerald-500 text-[#041B15] font-semibold'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={exportReportCsv}
            className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-white/15 bg-[#10151D] px-3.5 py-1.5 text-xs font-medium text-[#E2E8F0] hover:bg-white/5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Funnel Summary Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
          <p className="text-xs text-[#94A3B8]">Total Inbound Calls</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums">
            {totals.calls.toLocaleString('en-IN')}
          </p>
          <p className="mt-1.5 text-xs text-[#94A3B8]">
            {totals.missed} missed · {totals.calls - totals.missed} answered/other
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
          <p className="text-xs text-[#94A3B8]">WhatsApp Delivery Rate</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {deliveryRate}%
          </p>
          <p className="mt-1.5 text-xs text-[#94A3B8]">
            {totals.delivered.toLocaleString('en-IN')} of {totals.sent.toLocaleString('en-IN')} sent
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
          <p className="text-xs text-[#94A3B8]">Customer Read Rate</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums">
            {readRate}%
          </p>
          <p className="mt-1.5 text-xs text-[#94A3B8]">
            {totals.read.toLocaleString('en-IN')} messages opened on WhatsApp
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10151D] p-5">
          <p className="text-xs text-[#94A3B8]">Cooldown Guardrail Saves</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums">
            {totals.skipped}
          </p>
          <p className="mt-1.5 text-xs text-[#94A3B8]">
            Duplicate messages prevented on repeat calls
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 lg:col-span-8">
          <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
            Daily Call &amp; WhatsApp Delivery Trend
          </h2>
          <p className="mt-1 mb-4 text-xs text-[#94A3B8]">
            Hover over any date to inspect total calls, missed calls, and delivered messages.
          </p>
          <CallVolumeTrendChart data={dailyRows} />
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 lg:col-span-4">
          <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
            Peak Hours (IST)
          </h2>
          <p className="mt-1 mb-4 text-xs text-[#94A3B8]">
            Distribution across clinic and evening enquiry windows.
          </p>
          <HourlyDistributionChart data={store.analyticsHourly} />
        </div>
      </div>

      {/* Date-Wise Performance Table */}
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#10151D]">
        <div className="border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
            Date-Wise Performance Ledger
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#090C10]/60 text-[#94A3B8]">
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium text-right">Calls</th>
                <th className="px-5 py-3 font-medium text-right">Missed</th>
                <th className="px-5 py-3 font-medium text-right">Answered</th>
                <th className="px-5 py-3 font-medium text-right">After-Hours</th>
                <th className="px-5 py-3 font-medium text-right">WA Sent</th>
                <th className="px-5 py-3 font-medium text-right">Delivered</th>
                <th className="px-5 py-3 font-medium text-right">Read %</th>
                <th className="px-5 py-3 font-medium text-right">Skipped</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 font-mono tabular-nums">
              {[...dailyRows].reverse().map((row) => {
                const rowReadPct =
                  row.whatsappDelivered > 0
                    ? ((row.whatsappRead / row.whatsappDelivered) * 100).toFixed(0)
                    : '0';
                return (
                  <tr key={row.isoDate} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-sans font-medium text-[#F3F6FA]">
                      {row.dateLabel}
                    </td>
                    <td className="px-5 py-3 text-right text-[#E2E8F0]">{row.totalCalls}</td>
                    <td className="px-5 py-3 text-right text-amber-400">{row.missedCalls}</td>
                    <td className="px-5 py-3 text-right text-[#CBD5E1]">{row.answeredCalls}</td>
                    <td className="px-5 py-3 text-right text-[#94A3B8]">{row.afterHoursCalls}</td>
                    <td className="px-5 py-3 text-right text-[#E2E8F0]">{row.whatsappSent}</td>
                    <td className="px-5 py-3 text-right text-emerald-400">
                      {row.whatsappDelivered}
                    </td>
                    <td className="px-5 py-3 text-right text-[#CBD5E1]">{rowReadPct}%</td>
                    <td className="px-5 py-3 text-right text-[#94A3B8]">{row.cooldownSkipped}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
