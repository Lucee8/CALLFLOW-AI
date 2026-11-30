import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { FEATURE_HIGHLIGHTS } from '../../data/landingData';
import { APP_MODULES } from '../../modules/registry';

export function FeaturesSection() {
  const [showArchitecture, setShowArchitecture] = useState(false);

  return (
    <section id="features" className="border-b border-white/10 bg-[#0B0F15] py-20 lg:py-24">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-emerald-400">
              Platform Capabilities · Multi-Tenant SaaS Foundation
            </p>
            <h2
              className="mt-3 font-display text-3xl font-bold tracking-tight text-[#F3F6FA] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Engineered for strict tenant isolation and reliable post-call delivery.
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowArchitecture((prev) => !prev)}
            aria-expanded={showArchitecture}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-white/15 bg-[#10151D] px-4 py-2 text-xs font-medium text-[#E2E8F0] whitespace-nowrap shrink-0 transition-colors hover:border-white/25 hover:bg-[#161D27] cursor-pointer lg:self-auto"
          >
            <span>{showArchitecture ? 'Hide 11-Module Blueprint' : 'Inspect 11-Module Blueprint'}</span>
            {showArchitecture ? (
              <ChevronUp className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Hairline 2x3 Feature Grid */}
        <div className="mt-12 grid grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-[#10151D] md:grid-cols-2 md:divide-y-0 lg:grid-cols-3">
          {FEATURE_HIGHLIGHTS.map((feature, idx) => (
            <div
              key={feature.index}
              className={`flex flex-col justify-between p-6 sm:p-8 ${
                idx >= 3 ? 'lg:border-t lg:border-white/10' : ''
              } ${idx >= 2 ? 'md:border-t md:border-white/10 lg:border-t-0' : ''} ${
                idx % 3 !== 0 ? 'lg:border-l lg:border-white/10' : ''
              } ${idx % 2 !== 0 ? 'md:border-l md:border-white/10 lg:border-l-0' : ''}`}
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                    {feature.index}
                  </span>
                  <span className="text-xs text-[#94A3B8]">{feature.scopeNote}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#F3F6FA]">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Expandable 11-Module Multi-Tenant Architecture Matrix */}
        {showArchitecture && (
          <div className="mt-8 overflow-hidden rounded-xl border border-white/10 bg-[#10151D]">
            <div className="border-b border-white/10 px-6 py-4">
              <h3 className="font-display text-base font-semibold text-[#F3F6FA]">
                CALLFLOW Application Module Architecture (11 Modules)
              </h3>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Each tenant workspace is isolated by <span className="font-mono text-[#CBD5E1]">businessId</span> in Cloud Firestore with modular telephony and WhatsApp provider adapters.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#090C10]/60 text-[#94A3B8]">
                    <th className="px-6 py-3 font-medium">Module</th>
                    <th className="px-6 py-3 font-medium">Route</th>
                    <th className="px-6 py-3 font-medium">Isolation Scope</th>
                    <th className="px-6 py-3 font-medium">Purpose</th>
                    <th className="px-6 py-3 font-medium text-right">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {APP_MODULES.map((mod) => (
                    <tr key={mod.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-3 font-medium text-[#F3F6FA] whitespace-nowrap">
                        <span className="font-mono text-[#94A3B8] mr-2 tabular-nums">
                          {String(mod.order).padStart(2, '0')}.
                        </span>
                        {mod.title}
                      </td>
                      <td className="px-6 py-3 font-mono text-[#CBD5E1] whitespace-nowrap">
                        {mod.routePath}
                      </td>
                      <td className="px-6 py-3 text-[#94A3B8] whitespace-nowrap">
                        {mod.tenantScoped ? 'Tenant (businessId)' : 'Platform / Public'}
                      </td>
                      <td className="px-6 py-3 text-[#94A3B8] min-w-[260px]">
                        {mod.description}
                      </td>
                      <td className="px-6 py-3 text-right whitespace-nowrap font-medium">
                        <span
                          className={
                            mod.status === 'active' ? 'text-emerald-400' : 'text-[#94A3B8]'
                          }
                        >
                          {mod.status === 'active' ? 'Active (Stage 1)' : 'Foundation Ready'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
