import { INDUSTRY_CASES } from '../../data/landingData';
import { SafeImage } from '../common/SafeImage';

export function BenefitsSection() {
  return (
    <section id="benefits" className="border-b border-white/10 bg-[#090C10] py-20 lg:py-24">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-emerald-400">
              Built for High-Intent Indian Voice Leads
            </p>
            <h2
              className="mt-3 font-display text-3xl font-bold tracking-tight text-[#F3F6FA] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Every unanswered ring is a customer calling your competitor next.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#94A3B8]">
            Indian customers call first and expect details on WhatsApp immediately. CALLFLOW closes
            the gap between your phone desk and WhatsApp without extra staff headcount.
          </p>
        </div>

        {/* 2 Editorial Case / Benefit Cards with Adjacent Quantified Proof */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {INDUSTRY_CASES.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#10151D]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden border-b border-white/10 bg-[#0D1117]">
                <SafeImage
                  src={item.imageSrc}
                  alt={item.imageAlt}
                  fallbackTitle={item.sector}
                  className="h-full w-full object-cover object-center"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                <div>
                  <p className="text-xs font-medium text-[#94A3B8]">
                    <span>{item.sector}</span>
                    <span className="mx-2 text-white/25" aria-hidden="true">·</span>
                    <span>{item.city}</span>
                  </p>

                  <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-[#F3F6FA]">
                    {item.headline}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">{item.summary}</p>
                </div>

                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="font-mono text-lg font-semibold text-emerald-400 tabular-nums">
                    {item.metricValue}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">{item.metricContext}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
