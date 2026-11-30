import { useState } from 'react';
import { ArrowUpRight, CheckCheck, Clock, PhoneCall, ShieldCheck } from 'lucide-react';
import { HOW_IT_WORKS_STEPS, WORKFLOW_SCENARIOS } from '../../data/landingData';

export function WorkflowSimulator() {
  const [activeScenarioId, setActiveScenarioId] = useState<'missed' | 'answered' | 'after_hours'>('missed');

  const scenario =
    WORKFLOW_SCENARIOS.find((item) => item.id === activeScenarioId) ?? WORKFLOW_SCENARIOS[0];

  return (
    <section id="how-it-works" className="border-b border-white/10 bg-[#0B0F15] py-20 lg:py-24">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-emerald-400">
            How It Works · Automated Post-Call Pipeline
          </p>
          <h2
            className="mt-3 font-display text-3xl font-bold tracking-tight text-[#F3F6FA] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            From call hang-up to WhatsApp conversation in three deterministic steps.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#94A3B8]">
            No manual number saving by front-desk staff. Every incoming call triggers rule evaluation,
            repeat-caller cooldown verification, and template dispatch.
          </p>
        </div>

        {/* 3 Numbered Editorial Steps */}
        <div className="mt-12 grid grid-cols-1 gap-8 border-t border-white/10 pt-10 lg:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <div key={step.index} className="flex flex-col">
              <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                {step.index}
              </span>
              <h3 className="mt-3 font-display text-lg font-semibold text-[#F3F6FA]">
                {step.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
                {step.description}
              </p>
              <p className="mt-3 text-xs font-medium text-[#CBD5E1]">{step.detail}</p>
            </div>
          ))}
        </div>

        {/* Interactive Workflow Preview */}
        <div className="mt-14 rounded-xl border border-white/10 bg-[#10151D] p-6 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#F3F6FA]">
                Interactive Workflow Preview
              </h3>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Select a call outcome below to inspect how CALLFLOW evaluates rules and formats your WhatsApp template.
              </p>
            </div>

            {/* Segmented Control Tabs */}
            <div
              role="tablist"
              aria-label="Call outcome scenarios"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#090C10] p-1"
            >
              {WORKFLOW_SCENARIOS.map((item) => {
                const isActive = item.id === scenario.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveScenarioId(item.id)}
                    className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500 text-[#041B15] font-semibold'
                        : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                    }`}
                  >
                    {item.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Inspection Grid */}
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Telephony Event & Rule Evaluation */}
            <div className="flex flex-col justify-between gap-6 lg:col-span-6">
              <div>
                <p className="text-xs font-medium text-[#94A3B8]">
                  01. Incoming Call Event · <span className="text-[#E2E8F0]">{scenario.businessName} ({scenario.city})</span>
                </p>

                <dl className="mt-4 divide-y divide-white/10 border-y border-white/10 text-sm">
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="flex items-center gap-2 text-[#94A3B8]">
                      <PhoneCall className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Caller Number</span>
                    </dt>
                    <dd className="font-mono text-xs text-[#F3F6FA] tabular-nums">
                      {scenario.callerNumber}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-[#94A3B8]">Business Virtual Line</dt>
                    <dd className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                      {scenario.virtualNumber}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="flex items-center gap-2 text-[#94A3B8]">
                      <Clock className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                      <span>Call Time &amp; Duration</span>
                    </dt>
                    <dd className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                      {scenario.callTimestampIst} · {scenario.callDuration}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-[#94A3B8]">Detected Outcome</dt>
                    <dd className="text-xs font-medium text-emerald-400">
                      {scenario.outcomeLabel}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="flex items-center gap-2 text-[#94A3B8]">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Guardrail Check</span>
                    </dt>
                    <dd className="text-xs text-[#CBD5E1]">{scenario.cooldownStatus}</dd>
                  </div>
                </dl>
              </div>

              <div>
                <p className="text-xs font-medium text-[#94A3B8]">
                  02. Matched Rule &amp; Template Variables
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[#F3F6FA]">{scenario.ruleName}</p>
                <div className="mt-3 overflow-hidden rounded-lg border border-white/10 bg-[#090C10]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-[#94A3B8]">
                        <th className="px-3.5 py-2 font-medium">Placeholder</th>
                        <th className="px-3.5 py-2 font-medium">Tenant Value Injected</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {scenario.variables.map((variable) => (
                        <tr key={variable.key}>
                          <td className="px-3.5 py-2 font-mono text-emerald-400">
                            {variable.key}
                          </td>
                          <td className="px-3.5 py-2 font-mono text-[#E2E8F0] break-all">
                            {variable.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right: Rendered WhatsApp Business Message Preview */}
            <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#090C10] p-5 sm:p-6 lg:col-span-6">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs text-[#94A3B8]">03. Outbound WhatsApp Preview</p>
                  <p className="mt-1 font-mono text-xs text-[#E2E8F0]">{scenario.templateName}</p>
                </div>
                <span className="text-xs font-medium text-emerald-400">Meta Utility Format</span>
              </div>

              <div className="my-6 rounded-xl border border-emerald-500/20 bg-[#121C18] p-5">
                <p className="text-sm font-semibold text-[#F3F6FA]">{scenario.messageHeader}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-[#D1FAE5]/90">
                  {scenario.messageBody}
                </p>
                <p className="mt-3 text-xs text-[#94A3B8]">{scenario.messageFooter}</p>

                <div className="mt-4 border-t border-white/10 pt-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                    <span>{scenario.ctaLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#94A3B8] tabular-nums">
                    {scenario.callTimestampIst}
                    <CheckCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  </span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#94A3B8]">
                Simulation preview only. Production message delivery uses your verified WhatsApp
                Business Account and tenant-scoped Cloud Functions once configured.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
