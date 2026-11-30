import { ArrowRight, Check, PhoneIncoming } from 'lucide-react';
import { HERO_IMAGE_PATH, OPERATIONAL_METRICS } from '../../data/landingData';
import { SafeImage } from '../common/SafeImage';

interface HeroSectionProps {
  onRequestAccess: () => void;
}

export function HeroSection({ onRequestAccess }: HeroSectionProps) {
  return (
    <section className="border-b border-white/10 bg-[#090C10] pt-14 pb-16 lg:pt-20 lg:pb-20">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12 lg:items-stretch">
          {/* Left Column: Core Proposition */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#94A3B8]">
                <span>Built for Indian Businesses</span>
                <span className="mx-2 text-white/25" aria-hidden="true">·</span>
                <span>Post-Call WhatsApp Automation</span>
              </p>

              <h1
                className="mt-5 font-display font-bold tracking-tight text-[#F3F6FA] leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                  textWrap: 'balance',
                }}
              >
                Turn every incoming business call into an instant WhatsApp follow-up.
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
                CALLFLOW connects to your cloud telephony line, detects whether a call was missed,
                answered, or received after hours, and automatically sends your approved WhatsApp
                template to the customer within seconds.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={onRequestAccess}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#041B15] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 cursor-pointer"
                >
                  <span>Request Early Access</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <a
                  href="#how-it-works"
                  className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#CBD5E1] whitespace-nowrap shrink-0 underline decoration-white/20 underline-offset-8 transition-colors duration-150 hover:text-white hover:decoration-emerald-400"
                >
                  Inspect Workflow Preview
                </a>
              </div>
            </div>

            <div className="mt-10 border-t border-white/10 pt-6 text-xs text-[#94A3B8]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <span>Works with Exotel, Knowlarity &amp; Ozonetel</span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span>Meta Cloud API &amp; BSP Modular</span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span>Asia/Kolkata Business Hours</span>
              </div>
            </div>
          </div>

          {/* Right Column: Editorial Workspace Visual + Post-Call Dispatch Preview */}
          <div className="lg:col-span-5">
            <div className="relative h-full min-h-[340px] overflow-hidden rounded-xl border border-white/10 bg-[#10151D]">
              <SafeImage
                src={HERO_IMAGE_PATH}
                alt="Indian operations desk managing inbound business calls and post-call WhatsApp follow-ups"
                fallbackTitle="CALLFLOW Operations Workspace"
                className="h-full w-full object-cover object-center lg:min-h-[420px]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#090C10] via-[#090C10]/45 to-transparent"
              />

              {/* Bottom Scrim Overlay: Single-level concrete event preview */}
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <div className="rounded-lg border border-white/10 bg-[#0D1219]/95 p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PhoneIncoming className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                      <span className="truncate font-mono text-xs font-medium text-[#F3F6FA] tabular-nums">
                        +91 98204 11492
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#94A3B8] whitespace-nowrap shrink-0 tabular-nums">
                      Missed · 1:18 PM IST
                    </span>
                  </div>

                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#E2E8F0]">
                        Template dispatched: <span className="font-mono text-emerald-400">missed_call_slot_booking</span>
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                        “Namaste from Aarav Dental Studio. Pick a consultation slot directly or reply here for a callback.”
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-emerald-400 whitespace-nowrap shrink-0 tabular-nums">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      2.1s
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Operational Baseline Strip */}
        <div className="mt-12 grid grid-cols-1 gap-6 border-t border-white/10 pt-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {OPERATIONAL_METRICS.map((item) => (
            <div key={item.label} className="flex flex-col">
              <span className="font-mono text-2xl font-semibold tracking-tight text-[#F3F6FA] tabular-nums">
                {item.value}
              </span>
              <span className="mt-1.5 text-sm font-medium text-[#E2E8F0]">{item.label}</span>
              <span className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{item.detail}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
