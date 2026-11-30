import { useState } from 'react';
import { Check } from 'lucide-react';
import { PRICING_PLANS } from '../../data/landingData';
import type { BillingCycle } from '../../types/tenant';

interface PricingSectionProps {
  onSelectPlan: (planName: string) => void;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function PricingSection({ onSelectPlan }: PricingSectionProps) {
  const [cycle, setCycle] = useState<BillingCycle>('annual');

  return (
    <section id="pricing" className="border-b border-white/10 bg-[#090C10] py-20 lg:py-24">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-wide text-emerald-400">
              Transparent INR Pricing Preview
            </p>
            <h2
              className="mt-3 font-display text-3xl font-bold tracking-tight text-[#F3F6FA] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Predictable monthly plans sized for Indian clinics, showrooms, and teams.
            </h2>
          </div>

          {/* Interactive Monthly / Annual Billing Toggle */}
          <div
            role="group"
            aria-label="Billing cadence"
            className="inline-flex items-center gap-1 self-start rounded-lg border border-white/10 bg-[#10151D] p-1 sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              aria-pressed={cycle === 'monthly'}
              className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                cycle === 'monthly'
                  ? 'bg-emerald-500 text-[#041B15] font-semibold'
                  : 'text-[#94A3B8] hover:text-[#F3F6FA]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle('annual')}
              aria-pressed={cycle === 'annual'}
              className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                cycle === 'annual'
                  ? 'bg-emerald-500 text-[#041B15] font-semibold'
                  : 'text-[#94A3B8] hover:text-[#F3F6FA]'
              }`}
            >
              Annual · Save 20%
            </button>
          </div>
        </div>

        {/* 3 Pricing Tiers */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
          {PRICING_PLANS.map((plan) => {
            const activePrice =
              cycle === 'annual' ? plan.annualMonthlyInr : plan.monthlyInr;

            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-xl border p-6 sm:p-8 ${
                  plan.highlighted
                    ? 'border-emerald-500/40 bg-[#121A18]'
                    : 'border-white/10 bg-[#10151D]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-display text-xl font-semibold text-[#F3F6FA]">
                      {plan.name}
                    </h3>
                    {plan.highlighted && (
                      <span className="text-xs font-medium text-emerald-400">
                        Most Selected
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-[#94A3B8]">{plan.audience}</p>

                  <div className="mt-6 flex items-baseline gap-2 border-b border-white/10 pb-6">
                    <span className="font-mono text-3xl font-semibold tracking-tight text-[#F3F6FA] tabular-nums">
                      {formatInr(activePrice)}
                    </span>
                    <span className="text-xs text-[#94A3B8]">
                      / month {cycle === 'annual' ? '· billed annually' : ''}
                    </span>
                  </div>

                  {/* Concrete Limits Matrix */}
                  <dl className="mt-5 divide-y divide-white/10 text-xs">
                    {plan.specs.map((spec) => (
                      <div key={spec.label} className="flex items-center justify-between py-2.5">
                        <dt className="text-[#94A3B8]">{spec.label}</dt>
                        <dd className="font-mono font-medium text-[#F3F6FA] tabular-nums">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-sm text-[#CBD5E1]">
                    {plan.included.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan(`${plan.name} (${cycle === 'annual' ? 'Annual' : 'Monthly'})`)}
                  className={`mt-8 flex min-h-[44px] w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                    plan.highlighted
                      ? 'bg-emerald-500 text-[#041B15] hover:bg-emerald-400'
                      : 'border border-white/15 bg-[#161D27] text-[#F3F6FA] hover:border-white/30 hover:bg-[#1C2532]'
                  }`}
                >
                  {plan.ctaLabel}
                </button>
              </div>
            );
          })}
        </div>

        <p className="mt-6 text-xs text-[#94A3B8]">
          All plans are priced in INR excluding 18% GST. Official Meta WhatsApp conversation fees
          apply directly at pass-through rates. Subscription billing activates in the upcoming
          billing release.
        </p>
      </div>
    </section>
  );
}
