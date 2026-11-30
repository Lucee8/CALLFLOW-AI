import { useState } from 'react';
import { Check, FileText } from 'lucide-react';
import { Modal } from '../../../components/dashboard/ui/Modal';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import { PLAN_CATALOG } from '../../../data/dashboardDemoData';
import type {
  DashboardDemoStore,
  InvoiceRecord,
  WorkspaceUiState,
} from '../../../types/dashboard';
import type { BillingCycle, SubscriptionTier } from '../../../types/tenant';

interface BillingPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
  onSelectPreviewPlan: (tier: SubscriptionTier, cycle: BillingCycle) => void;
}

export function BillingPage({
  store,
  uiState,
  onRetryState,
  onSelectPreviewPlan,
}: BillingPageProps) {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(store.subscription.cycle);
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);
  const [planNotice, setPlanNotice] = useState('');

  if (uiState === 'loading') return <LoadingSkeleton variant="dashboard" />;
  if (uiState === 'error') return <ErrorStateCard onRetry={onRetryState} />;
  if (uiState === 'empty') {
    return (
      <EmptyStateCard
        title="No billing subscription active"
        description="Select a monthly or annual INR plan once payment gateway integration is enabled."
      />
    );
  }

  const currentPlan =
    PLAN_CATALOG.find((p) => p.tier === store.subscription.tier) ?? PLAN_CATALOG[1];
  const quotaPct = Math.min(
    100,
    Math.round(
      (store.subscription.messagesUsedThisCycle / store.subscription.monthlyMessageQuota) *
        100
    )
  );

  function handlePlanSelect(tier: SubscriptionTier) {
    onSelectPreviewPlan(tier, billingCycle);
    setPlanNotice(
      `Preview subscription updated locally to ${tier.toUpperCase()} (${billingCycle}). Live INR payment checkout connects in the billing stage.`
    );
    setTimeout(() => setPlanNotice(''), 4000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
          Billing &amp; Usage
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Subscription quota, INR plan options, and GST tax invoice previews (demo state).
        </p>
      </div>

      {planNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-[#121C18] px-4 py-3 text-xs text-emerald-300">
          <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{planNotice}</span>
        </div>
      )}

      {/* Current Subscription & Usage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <p className="text-xs text-[#94A3B8]">Current Workspace Plan</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#F3F6FA]">
                {currentPlan.name} ·{' '}
                <span className="font-mono tabular-nums">
                  ₹
                  {(store.subscription.cycle === 'annual'
                    ? currentPlan.annualMonthlyInr
                    : currentPlan.monthlyInr
                  ).toLocaleString('en-IN')}
                </span>
                /mo
              </h2>
              <p className="mt-1 text-xs text-[#94A3B8]">
                {currentPlan.audience} · Billed {store.subscription.cycle} (+ 18% GST)
              </p>
            </div>
            <span className="text-xs font-medium text-emerald-400">
              Demo Cycle Active
            </span>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#CBD5E1]">Automated WhatsApp Messages</span>
                <span className="font-mono text-[#F3F6FA] tabular-nums">
                  {store.subscription.messagesUsedThisCycle.toLocaleString('en-IN')} /{' '}
                  {store.subscription.monthlyMessageQuota.toLocaleString('en-IN')} ({quotaPct}%)
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-sm bg-white/10">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs">
              <span className="text-[#94A3B8]">Virtual Phone Lines Allocated</span>
              <span className="font-mono text-[#F3F6FA] tabular-nums">
                {store.phoneNumbers.length} / {store.subscription.includedVirtualNumbers} lines
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
            GST Billing Entity
          </h2>
          <dl className="mt-4 divide-y divide-white/10 border-y border-white/10 text-xs">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#94A3B8]">Legal Entity</dt>
              <dd className="text-right text-[#F3F6FA]">
                {store.businessProfile.legalName ?? store.businessProfile.name}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#94A3B8]">GSTIN</dt>
              <dd className="font-mono text-[#E2E8F0]">
                {store.businessProfile.gstin ?? 'Not provided'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#94A3B8]">Place of Supply</dt>
              <dd className="text-[#E2E8F0]">{store.businessProfile.state}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#94A3B8]">Payment Gateway</dt>
              <dd className="text-amber-400">Not Connected (Demo)</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Plan Switcher */}
      <div className="rounded-xl border border-white/10 bg-[#10151D] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
              Compare INR Plans
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Preview switching plans locally before live payment integration is connected.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 self-start rounded-lg border border-white/10 bg-[#090C10] p-1 sm:self-auto">
            {(['monthly', 'annual'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setBillingCycle(c)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  billingCycle === c
                    ? 'bg-emerald-500 text-[#041B15] font-semibold'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {c === 'annual' ? 'Annual (Save 20%)' : 'Monthly'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLAN_CATALOG.map((plan) => {
            const isCurrent =
              store.subscription.tier === plan.tier &&
              store.subscription.cycle === billingCycle;
            const price =
              billingCycle === 'annual' ? plan.annualMonthlyInr : plan.monthlyInr;
            return (
              <div
                key={plan.tier}
                className={`flex flex-col justify-between rounded-lg border p-5 ${
                  isCurrent
                    ? 'border-emerald-500/40 bg-[#121C18]'
                    : 'border-white/10 bg-[#090C10]'
                }`}
              >
                <div>
                  <h3 className="font-display text-base font-semibold text-[#F3F6FA]">
                    {plan.name}
                  </h3>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#F3F6FA] tabular-nums">
                    ₹{price.toLocaleString('en-IN')}
                    <span className="text-xs font-normal text-[#94A3B8]">/mo</span>
                  </p>
                  <ul className="mt-3 space-y-1.5 text-xs text-[#94A3B8]">
                    <li>{plan.monthlyMessageQuota.toLocaleString('en-IN')} messages / mo</li>
                    <li>{plan.includedVirtualNumbers} virtual phone lines</li>
                    <li>{plan.seatLimitLabel}</li>
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => handlePlanSelect(plan.tier)}
                  className={`mt-5 w-full rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    isCurrent
                      ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300 cursor-default'
                      : 'border border-white/15 bg-[#10151D] text-[#F3F6FA] hover:bg-white/5'
                  }`}
                >
                  {isCurrent ? 'Current Preview Plan' : `Preview ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Invoices Table */}
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#10151D]">
        <div className="border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
            Sample GST Invoices
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#090C10]/60 text-[#94A3B8]">
                <th className="px-5 py-3 font-medium">Invoice #</th>
                <th className="px-5 py-3 font-medium">Billing Period</th>
                <th className="px-5 py-3 font-medium">Plan</th>
                <th className="px-5 py-3 font-medium text-right">Subtotal</th>
                <th className="px-5 py-3 font-medium text-right">GST (18%)</th>
                <th className="px-5 py-3 font-medium text-right">Total INR</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 font-mono tabular-nums">
              {store.invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5 text-[#F3F6FA]">{inv.invoiceNumber}</td>
                  <td className="px-5 py-3.5 font-sans text-[#CBD5E1]">{inv.billingPeriod}</td>
                  <td className="px-5 py-3.5 font-sans text-[#94A3B8]">{inv.planName}</td>
                  <td className="px-5 py-3.5 text-right text-[#CBD5E1]">
                    ₹{inv.subtotalInr.toLocaleString('en-IN')}
                  </td>
                  <td className="px-5 py-3.5 text-right text-[#94A3B8]">
                    ₹{inv.gstInr.toLocaleString('en-IN')}
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-emerald-400">
                    ₹{inv.totalInr.toLocaleString('en-IN')}
                  </td>
                  <td className="px-5 py-3.5 text-right font-sans">
                    <button
                      type="button"
                      onClick={() => setPreviewInvoice(inv)}
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#090C10] px-2.5 py-1 text-xs text-[#E2E8F0] hover:bg-white/5 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* GST Invoice Modal */}
      <Modal
        isOpen={previewInvoice !== null}
        title={previewInvoice ? `Tax Invoice ${previewInvoice.invoiceNumber}` : 'Invoice'}
        subtitle="Sample GST invoice breakdown (demo record)"
        onClose={() => setPreviewInvoice(null)}
        maxWidthClass="max-w-md"
      >
        {previewInvoice && (
          <div className="space-y-4 text-xs">
            <dl className="divide-y divide-white/10 border-y border-white/10">
              <div className="flex justify-between py-2.5">
                <dt className="text-[#94A3B8]">Billed To</dt>
                <dd className="text-right text-[#F3F6FA]">
                  {store.businessProfile.legalName ?? store.businessProfile.name}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#94A3B8]">Customer GSTIN</dt>
                <dd className="font-mono text-[#E2E8F0]">
                  {store.businessProfile.gstin ?? 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#94A3B8]">Period</dt>
                <dd className="text-[#CBD5E1]">{previewInvoice.billingPeriod}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#94A3B8]">Plan Subtotal</dt>
                <dd className="font-mono text-[#F3F6FA] tabular-nums">
                  ₹{previewInvoice.subtotalInr.toLocaleString('en-IN')}.00
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#94A3B8]">{previewInvoice.gstBreakdownType}</dt>
                <dd className="font-mono text-[#CBD5E1] tabular-nums">
                  ₹{previewInvoice.gstInr.toLocaleString('en-IN')}.00
                </dd>
              </div>
              <div className="flex justify-between py-3 font-semibold">
                <dt className="text-[#F3F6FA]">Total Invoice Amount</dt>
                <dd className="font-mono text-emerald-400 tabular-nums">
                  ₹{previewInvoice.totalInr.toLocaleString('en-IN')}.00
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
