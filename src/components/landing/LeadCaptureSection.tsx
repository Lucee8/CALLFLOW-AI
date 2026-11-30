import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  formatIndianPhoneDisplay,
  validateDemoRequest,
  type DemoRequestInput,
  type ValidationErrors,
} from '../../services/contracts/leadCapture';

interface LeadCaptureFormProps {
  initialPlan?: string;
  onSuccessResetLabel?: string;
}

export function LeadCaptureForm({
  initialPlan = '',
  onSuccessResetLabel = 'Submit Another Enquiry',
}: LeadCaptureFormProps) {
  const [formState, setFormState] = useState<DemoRequestInput>({
    fullName: '',
    businessName: '',
    workEmail: '',
    phoneNumber: '',
    monthlyCallVolume: '500_to_2500',
    selectedPlan: initialPlan,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submittedRecord, setSubmittedRecord] = useState<DemoRequestInput | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateDemoRequest(formState);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setSubmittedRecord({
      ...formState,
      phoneNumber: formatIndianPhoneDisplay(formState.phoneNumber),
    });
  }

  if (submittedRecord) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-[#121C18] p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
          <div>
            <h3 className="font-display text-lg font-semibold text-[#F3F6FA]">
              Early-access details captured
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
              Thank you, <span className="font-medium text-white">{submittedRecord.fullName}</span>.
              We validated the onboarding brief for{' '}
              <span className="font-medium text-white">{submittedRecord.businessName}</span> (
              <span className="font-mono text-emerald-300 tabular-nums">
                {submittedRecord.phoneNumber}
              </span>
              ){submittedRecord.selectedPlan ? ` on the ${submittedRecord.selectedPlan} tier` : ''}.
            </p>
            <p className="mt-3 text-xs text-[#94A3B8]">
              Preview validation completed locally. Live tenant provisioning and Firebase
              onboarding will connect in the next development stage.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmittedRecord(null);
                setFormState({
                  fullName: '',
                  businessName: '',
                  workEmail: '',
                  phoneNumber: '',
                  monthlyCallVolume: '500_to_2500',
                  selectedPlan: initialPlan,
                });
              }}
              className="mt-5 inline-flex min-h-[40px] items-center rounded-lg border border-white/15 bg-[#090C10] px-4 py-2 text-xs font-medium text-[#E2E8F0] transition-colors hover:bg-white/5 cursor-pointer"
            >
              {onSuccessResetLabel}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formState.selectedPlan && (
        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#090C10] px-4 py-2.5 text-xs">
          <span className="text-[#94A3B8]">Selected Plan Preview</span>
          <span className="font-mono font-medium text-emerald-400">{formState.selectedPlan}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cf-full-name" className="block text-xs font-medium text-[#CBD5E1]">
            Full Name
          </label>
          <input
            id="cf-full-name"
            type="text"
            value={formState.fullName}
            onChange={(e) => setFormState((prev) => ({ ...prev, fullName: e.target.value }))}
            placeholder="Ananya Deshmukh"
            className="mt-1.5 block w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3.5 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
          />
          {errors.fullName && (
            <p className="mt-1.5 text-xs text-rose-400">{errors.fullName}</p>
          )}
        </div>

        <div>
          <label htmlFor="cf-business-name" className="block text-xs font-medium text-[#CBD5E1]">
            Business / Clinic Name
          </label>
          <input
            id="cf-business-name"
            type="text"
            value={formState.businessName}
            onChange={(e) => setFormState((prev) => ({ ...prev, businessName: e.target.value }))}
            placeholder="Aarav Dental Studio"
            className="mt-1.5 block w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3.5 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
          />
          {errors.businessName && (
            <p className="mt-1.5 text-xs text-rose-400">{errors.businessName}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cf-work-email" className="block text-xs font-medium text-[#CBD5E1]">
            Work Email
          </label>
          <input
            id="cf-work-email"
            type="email"
            value={formState.workEmail}
            onChange={(e) => setFormState((prev) => ({ ...prev, workEmail: e.target.value }))}
            placeholder="ops@aaravdental.in"
            className="mt-1.5 block w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3.5 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
          />
          {errors.workEmail && (
            <p className="mt-1.5 text-xs text-rose-400">{errors.workEmail}</p>
          )}
        </div>

        <div>
          <label htmlFor="cf-phone" className="block text-xs font-medium text-[#CBD5E1]">
            Indian Mobile (+91)
          </label>
          <input
            id="cf-phone"
            type="tel"
            value={formState.phoneNumber}
            onChange={(e) => setFormState((prev) => ({ ...prev, phoneNumber: e.target.value }))}
            placeholder="+91 98204 11492"
            className="mt-1.5 block w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3.5 py-2 font-mono text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
          />
          {errors.phoneNumber && (
            <p className="mt-1.5 text-xs text-rose-400">{errors.phoneNumber}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="cf-call-volume" className="block text-xs font-medium text-[#CBD5E1]">
          Monthly Incoming Call Volume
        </label>
        <select
          id="cf-call-volume"
          value={formState.monthlyCallVolume}
          onChange={(e) =>
            setFormState((prev) => ({
              ...prev,
              monthlyCallVolume: e.target.value as DemoRequestInput['monthlyCallVolume'],
            }))
          }
          className="mt-1.5 block w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3.5 py-2 text-sm text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
        >
          <option value="under_500">Under 500 calls / month</option>
          <option value="500_to_2500">500 – 2,500 calls / month</option>
          <option value="2500_to_10000">2,500 – 10,000 calls / month</option>
          <option value="above_10000">10,000+ calls / month</option>
        </select>
      </div>

      <button
        type="submit"
        className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#041B15] transition-colors duration-150 hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 cursor-pointer"
      >
        Request Early Access
      </button>
    </form>
  );
}

export function LeadCaptureSection() {
  return (
    <section id="early-access" className="border-b border-white/10 bg-[#0B0F15] py-20 lg:py-24">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-wide text-emerald-400">
              Early Access Onboarding
            </p>
            <h2
              className="mt-3 font-display text-3xl font-bold tracking-tight text-[#F3F6FA]"
              style={{ textWrap: 'balance' }}
            >
              Prepare your business number and WhatsApp templates.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#94A3B8]">
              Share your business contact details and monthly call volume. We will notify you as
              dedicated multi-tenant workspace onboarding opens for your telephony provider.
            </p>

            <dl className="mt-8 divide-y divide-white/10 border-y border-white/10 text-xs">
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#94A3B8]">Supported Region</dt>
                <dd className="font-medium text-[#E2E8F0]">India (+91 · IST)</dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#94A3B8]">Telephony Integration</dt>
                <dd className="font-medium text-[#E2E8F0]">Exotel · Knowlarity · Ozonetel</dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#94A3B8]">WhatsApp Channel</dt>
                <dd className="font-medium text-[#E2E8F0]">Meta Cloud API &amp; BSPs</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 sm:p-8 lg:col-span-7">
            <LeadCaptureForm />
          </div>
        </div>
      </div>
    </section>
  );
}
