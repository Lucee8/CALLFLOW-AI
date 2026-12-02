import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  MapPin,
  Pencil,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  createBusinessWorkspace,
  formatFirestoreUserMessage,
  generateBusinessId,
} from '../../services/firestore/businessService';
import type { BusinessHoursWindow } from '../../types/tenant';

interface OnboardingWizardPageProps {
  allowCancelToDashboard?: boolean;
  onCancelToDashboard?: () => void;
  onWorkspaceCreated: () => void;
  onBackToLanding: () => void;
}

type WizardStep = 1 | 2 | 3 | 4;

const BUSINESS_CATEGORIES = [
  'Healthcare & Clinics',
  'Dental & Diagnostics',
  'Real Estate & Property',
  'Automotive & Service Centers',
  'Education & Coaching',
  'Salons, Fitness & Wellness',
  'Financial, Tax & Legal Services',
  'Hospitality & Travel',
  'Home Services & Repairs',
  'Retail & E-Commerce',
  'Other',
];

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

const TIMEZONE_OPTIONS = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+05:30)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST, UTC+04:00)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT, UTC+08:00)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'America/New_York', label: 'America/New_York (ET)' },
  { value: 'UTC', label: 'UTC' },
];

const DAYS_OF_WEEK: Array<{ dayOfWeek: BusinessHoursWindow['dayOfWeek']; short: string; label: string }> = [
  { dayOfWeek: 1, short: 'Mon', label: 'Monday' },
  { dayOfWeek: 2, short: 'Tue', label: 'Tuesday' },
  { dayOfWeek: 3, short: 'Wed', label: 'Wednesday' },
  { dayOfWeek: 4, short: 'Thu', label: 'Thursday' },
  { dayOfWeek: 5, short: 'Fri', label: 'Friday' },
  { dayOfWeek: 6, short: 'Sat', label: 'Saturday' },
  { dayOfWeek: 0, short: 'Sun', label: 'Sunday' },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

function normalizePhoneToE164(raw: string, country: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  if (country.trim().toLowerCase() === 'india') {
    const digits = cleaned.replace(/^0+/, '');
    if (/^[6-9]\d{9}$/.test(digits)) {
      return `+91${digits}`;
    }
    if (/^91[6-9]\d{9}$/.test(digits)) {
      return `+${digits}`;
    }
  }
  return cleaned;
}

export function OnboardingWizardPage({
  allowCancelToDashboard = false,
  onCancelToDashboard,
  onWorkspaceCreated,
  onBackToLanding,
}: OnboardingWizardPageProps) {
  const { user, logout } = useAuth();
  const { registerCreatedWorkspace } = useWorkspace();

  const [step, setStep] = useState<WizardStep>(1);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Prevents duplicate workspace submissions from double clicks or retries
  const submitLockRef = useRef(false);
  const sessionBusinessIdRef = useRef<string | null>(null);

  // Step 1: Business Information
  const [businessName, setBusinessName] = useState('');
  const [categorySelect, setCategorySelect] = useState(BUSINESS_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [businessEmail, setBusinessEmail] = useState(user?.email ?? '');
  const [businessPhone, setBusinessPhone] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');

  // Step 2: Location
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [pinCode, setPinCode] = useState('');
  const [country, setCountry] = useState('India');

  // Step 3: Business Configuration
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [workingDays, setWorkingDays] = useState<Set<BusinessHoursWindow['dayOfWeek']>>(
    () => new Set([1, 2, 3, 4, 5, 6])
  );
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('19:00');

  const resolvedIndustry =
    categorySelect === 'Other' ? customCategory.trim() : categorySelect;

  const normalizedPhone = useMemo(
    () => normalizePhoneToE164(businessPhone, country),
    [businessPhone, country]
  );

  const builtBusinessHours = useMemo<BusinessHoursWindow[]>(() => {
    return DAYS_OF_WEEK.map(({ dayOfWeek }) => {
      const isOpen = workingDays.has(dayOfWeek);
      return {
        dayOfWeek,
        isOpen,
        openTime: isOpen ? openTime : '00:00',
        closeTime: isOpen ? closeTime : '00:00',
      };
    });
  }, [workingDays, openTime, closeTime]);

  function toggleWorkingDay(day: BusinessHoursWindow['dayOfWeek']) {
    setWorkingDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) {
        next.delete(day);
      } else {
        next.add(day);
      }
      return next;
    });
  }

  function validateStep(targetStep: WizardStep): string | null {
    if (targetStep === 1) {
      if (businessName.trim().length < 2) {
        return 'Business name is required (at least 2 characters).';
      }
      if (resolvedIndustry.length < 2) {
        return 'Select or enter your business category.';
      }
      if (businessEmail.trim() && !EMAIL_PATTERN.test(businessEmail.trim())) {
        return 'Enter a valid business email address.';
      }
      if (normalizedPhone.length < 8 || normalizedPhone.length > 20 || !/^\+?\d{8,18}$/.test(normalizedPhone)) {
        return 'Enter a valid business phone number (e.g. +91 9820012345 or 10-digit Indian mobile/landline).';
      }
      if (websiteUrl.trim()) {
        try {
          const parsed = new URL(
            /^https?:\/\//i.test(websiteUrl.trim())
              ? websiteUrl.trim()
              : `https://${websiteUrl.trim()}`
          );
          if (!parsed.hostname.includes('.')) {
            return 'Enter a valid website domain (e.g. https://yourclinic.in).';
          }
        } catch {
          return 'Enter a valid website URL (e.g. https://yourclinic.in).';
        }
      }
      return null;
    }

    if (targetStep === 2) {
      if (city.trim().length < 2) {
        return 'City is required (at least 2 characters).';
      }
      if (stateName.trim().length < 2) {
        return 'State is required.';
      }
      if (country.trim().toLowerCase() === 'india' && pinCode.trim() && !/^\d{6}$/.test(pinCode.trim())) {
        return 'Indian PIN code must be 6 digits.';
      }
      if (country.trim().length < 2) {
        return 'Country is required.';
      }
      return null;
    }

    if (targetStep === 3) {
      if (timezone.trim().length < 2) {
        return 'Select a valid timezone.';
      }
      if (workingDays.size === 0) {
        return 'Select at least one working day for your business.';
      }
      if (!TIME_PATTERN.test(openTime) || !TIME_PATTERN.test(closeTime)) {
        return 'Opening and closing times must use valid 24-hour HH:MM format.';
      }
      if (openTime >= closeTime) {
        return 'Closing time must be later than opening time.';
      }
      return null;
    }

    return null;
  }

  function handleNextStep() {
    setErrorMessage('');
    const validationError = validateStep(step);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    setStep((prev) => (prev < 4 ? ((prev + 1) as WizardStep) : prev));
  }

  function handlePrevStep() {
    setErrorMessage('');
    setStep((prev) => (prev > 1 ? ((prev - 1) as WizardStep) : prev));
  }

  async function handleCreateWorkspace() {
    if (submitLockRef.current || submitting) return;

    const step1Err = validateStep(1);
    const step2Err = validateStep(2);
    const step3Err = validateStep(3);
    const firstError = step1Err || step2Err || step3Err;
    if (firstError) {
      setErrorMessage(firstError);
      return;
    }

    if (!user || !user.emailVerified) {
      setErrorMessage('Verified Firebase account required before creating a workspace.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setErrorMessage('');

    const formattedWebsite = websiteUrl.trim()
      ? /^https?:\/\//i.test(websiteUrl.trim())
        ? websiteUrl.trim()
        : `https://${websiteUrl.trim()}`
      : undefined;

    if (!sessionBusinessIdRef.current) {
      sessionBusinessIdRef.current = generateBusinessId(businessName.trim());
    }
    const businessId = sessionBusinessIdRef.current;

    try {
      await createBusinessWorkspace({
        businessId,
        ownerUid: user.uid,
        ownerEmail: user.email || businessEmail.trim(),
        ownerName: user.displayName || businessName.trim(),
        name: businessName.trim(),
        industry: resolvedIndustry,
        businessEmail: businessEmail.trim() || undefined,
        address: address.trim() || undefined,
        city: city.trim(),
        state: stateName.trim(),
        pinCode: pinCode.trim() || undefined,
        country: country.trim() || 'India',
        timezone: timezone.trim() || 'Asia/Kolkata',
        websiteUrl: formattedWebsite,
        supportPhoneE164: normalizedPhone,
        businessHours: builtBusinessHours,
      });

      await registerCreatedWorkspace(businessId);
      onWorkspaceCreated();
    } catch (err) {
      // Regenerate a clean ID only if the failure was NOT a network timeout/partial retry,
      // actually keep the ID if conflict wasn't already-exists; reset if permission/validation failed
      setErrorMessage(formatFirestoreUserMessage(err));
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  const stepMeta: Array<{ id: WizardStep; title: string }> = [
    { id: 1, title: 'Business Info' },
    { id: 2, title: 'Location' },
    { id: 3, title: 'Configuration' },
    { id: 4, title: 'Review' },
  ];

  const selectedDayNames = DAYS_OF_WEEK.filter((d) => workingDays.has(d.dayOfWeek))
    .map((d) => d.short)
    .join(', ');

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#090C10] px-4 py-8 text-[#F3F6FA] sm:px-6">
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToLanding}
          className="font-display text-lg font-bold tracking-tight text-[#F3F6FA] cursor-pointer"
        >
          CALLFLOW
        </button>

        <div className="flex items-center gap-4 text-xs">
          {allowCancelToDashboard && onCancelToDashboard && (
            <button
              type="button"
              onClick={onCancelToDashboard}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-[#CBD5E1] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Dashboard</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-[#94A3B8] hover:text-rose-300 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main Wizard Card */}
      <main className="mx-auto my-8 w-full max-w-2xl">
        <div className="rounded-xl border border-white/10 bg-[#10151D] p-6 sm:p-8">
          <div className="border-b border-white/10 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-emerald-400">
                Business Onboarding · Verified Account
              </p>
              <p className="font-mono text-xs text-[#94A3B8]">
                Step {step} of 4
              </p>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
              Create your CALLFLOW business workspace
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
              Set up your isolated business tenant before entering the operational dashboard.
            </p>

            {/* Step Indicator */}
            <div
              aria-label="Onboarding steps"
              className="mt-5 grid grid-cols-4 gap-2"
            >
              {stepMeta.map((item) => {
                const isCurrent = step === item.id;
                const isDone = step > item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                      isCurrent
                        ? 'border-emerald-500/60 bg-emerald-500/10'
                        : isDone
                          ? 'border-emerald-500/30 bg-[#090C10]'
                          : 'border-white/10 bg-[#090C10]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          isCurrent || isDone ? 'text-emerald-400' : 'text-[#64748B]'
                        }`}
                      >
                        0{item.id}
                      </span>
                      {isDone && (
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      )}
                    </div>
                    <p
                      className={`mt-1 truncate text-xs font-medium ${
                        isCurrent ? 'text-[#F3F6FA]' : isDone ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                      }`}
                    >
                      {item.title}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-[#1B1115] p-3.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {/* STEP 1: Business Information */}
          {step === 1 && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E2E8F0]">
                <Building2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Step 1 · Business Information</span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="ob-biz-name" className="block text-xs font-medium text-[#CBD5E1]">
                    Business Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="ob-biz-name"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Aarav Dental & Implant Clinic"
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="ob-category" className="block text-xs font-medium text-[#CBD5E1]">
                    Business Category <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="ob-category"
                    value={categorySelect}
                    onChange={(e) => setCategorySelect(e.target.value)}
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                  >
                    {BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {categorySelect === 'Other' ? (
                  <div>
                    <label htmlFor="ob-custom-cat" className="block text-xs font-medium text-[#CBD5E1]">
                      Specify Category <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="ob-custom-cat"
                      type="text"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      placeholder="e.g. Veterinary Clinic"
                      className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="ob-biz-email" className="block text-xs font-medium text-[#CBD5E1]">
                      Business Email
                    </label>
                    <input
                      id="ob-biz-email"
                      type="email"
                      value={businessEmail}
                      onChange={(e) => setBusinessEmail(e.target.value)}
                      placeholder="contact@yourbusiness.in"
                      className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                )}

                {categorySelect === 'Other' && (
                  <div className="sm:col-span-2">
                    <label htmlFor="ob-biz-email-other" className="block text-xs font-medium text-[#CBD5E1]">
                      Business Email
                    </label>
                    <input
                      id="ob-biz-email-other"
                      type="email"
                      value={businessEmail}
                      onChange={(e) => setBusinessEmail(e.target.value)}
                      placeholder="contact@yourbusiness.in"
                      className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="ob-biz-phone" className="block text-xs font-medium text-[#CBD5E1]">
                    Business Phone Number <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="ob-biz-phone"
                    type="tel"
                    value={businessPhone}
                    onChange={(e) => setBusinessPhone(e.target.value)}
                    placeholder="+91 9820012345"
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 font-mono text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="ob-website" className="block text-xs font-medium text-[#CBD5E1]">
                    Website <span className="text-[#64748B]">(optional)</span>
                  </label>
                  <input
                    id="ob-website"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://aaravdental.in"
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Location */}
          {step === 2 && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E2E8F0]">
                <MapPin className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Step 2 · Business Location</span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="ob-address" className="block text-xs font-medium text-[#CBD5E1]">
                    Street Address
                  </label>
                  <input
                    id="ob-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Suite 402, FC Road, Shivajinagar"
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="ob-city" className="block text-xs font-medium text-[#CBD5E1]">
                    City <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="ob-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Pune"
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="ob-state" className="block text-xs font-medium text-[#CBD5E1]">
                    State <span className="text-rose-400">*</span>
                  </label>
                  {country.trim().toLowerCase() === 'india' ? (
                    <select
                      id="ob-state"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id="ob-state"
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="State / Province"
                      className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                    />
                  )}
                </div>

                <div>
                  <label htmlFor="ob-pin" className="block text-xs font-medium text-[#CBD5E1]">
                    PIN Code
                  </label>
                  <input
                    id="ob-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="411004"
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 font-mono text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="ob-country" className="block text-xs font-medium text-[#CBD5E1]">
                    Country <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="ob-country"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="India"
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Business Configuration */}
          {step === 3 && (
            <div className="mt-6 space-y-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E2E8F0]">
                <Clock className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Step 3 · Operating Schedule &amp; Timezone</span>
              </div>

              <div>
                <label htmlFor="ob-timezone" className="block text-xs font-medium text-[#CBD5E1]">
                  Workspace Timezone <span className="text-rose-400">*</span>
                </label>
                <select
                  id="ob-timezone"
                  value={
                    TIMEZONE_OPTIONS.some((t) => t.value === timezone) ? timezone : 'CUSTOM'
                  }
                  onChange={(e) => {
                    if (e.target.value !== 'CUSTOM') {
                      setTimezone(e.target.value);
                    }
                  }}
                  className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 text-sm text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                  {!TIMEZONE_OPTIONS.some((t) => t.value === timezone) && (
                    <option value="CUSTOM">{timezone}</option>
                  )}
                </select>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Used to evaluate business-hours vs. after-hours automation windows.
                </p>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#CBD5E1]">
                  Working Days <span className="text-rose-400">*</span>
                </span>
                <div className="mt-2 grid grid-cols-7 gap-1.5">
                  {DAYS_OF_WEEK.map(({ dayOfWeek, short }) => {
                    const active = workingDays.has(dayOfWeek);
                    return (
                      <button
                        key={dayOfWeek}
                        type="button"
                        onClick={() => toggleWorkingDay(dayOfWeek)}
                        aria-pressed={active}
                        className={`min-h-[40px] rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-emerald-500/60 bg-emerald-500 text-[#041B15] font-semibold'
                            : 'border-white/10 bg-[#090C10] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ob-open-time" className="block text-xs font-medium text-[#CBD5E1]">
                    Opening Time <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="ob-open-time"
                    type="time"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 font-mono text-sm text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ob-close-time" className="block text-xs font-medium text-[#CBD5E1]">
                    Closing Time <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="ob-close-time"
                    type="time"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-2 font-mono text-sm text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Review and Confirmation */}
          {step === 4 && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E2E8F0]">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Step 4 · Review &amp; Create Workspace</span>
              </div>

              {/* Section 1 Summary */}
              <div className="rounded-lg border border-white/10 bg-[#090C10] p-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <h2 className="text-xs font-semibold text-[#F3F6FA]">Business Information</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage('');
                      setStep(1);
                    }}
                    disabled={submitting}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-y-2 gap-x-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-[#64748B]">Business Name</dt>
                    <dd className="mt-0.5 font-medium text-[#F3F6FA]">{businessName.trim()}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Category</dt>
                    <dd className="mt-0.5 text-[#E2E8F0]">{resolvedIndustry}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Business Email</dt>
                    <dd className="mt-0.5 text-[#E2E8F0]">{businessEmail.trim() || 'Not specified'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Business Phone</dt>
                    <dd className="mt-0.5 font-mono text-[#E2E8F0]">{normalizedPhone}</dd>
                  </div>
                  {websiteUrl.trim() && (
                    <div className="sm:col-span-2">
                      <dt className="text-[#64748B]">Website</dt>
                      <dd className="mt-0.5 text-[#E2E8F0]">{websiteUrl.trim()}</dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* Section 2 Summary */}
              <div className="rounded-lg border border-white/10 bg-[#090C10] p-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <h2 className="text-xs font-semibold text-[#F3F6FA]">Location</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage('');
                      setStep(2);
                    }}
                    disabled={submitting}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-y-2 gap-x-4 text-xs sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <dt className="text-[#64748B]">Address</dt>
                    <dd className="mt-0.5 text-[#E2E8F0]">{address.trim() || 'Not specified'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">City &amp; State</dt>
                    <dd className="mt-0.5 text-[#E2E8F0]">
                      {city.trim()}, {stateName.trim()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">PIN Code &amp; Country</dt>
                    <dd className="mt-0.5 font-mono text-[#E2E8F0]">
                      {pinCode.trim() ? `${pinCode.trim()} · ` : ''}
                      {country.trim() || 'India'}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Section 3 Summary */}
              <div className="rounded-lg border border-white/10 bg-[#090C10] p-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <h2 className="text-xs font-semibold text-[#F3F6FA]">Business Configuration</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage('');
                      setStep(3);
                    }}
                    disabled={submitting}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-y-2 gap-x-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-[#64748B]">Timezone</dt>
                    <dd className="mt-0.5 font-mono text-[#E2E8F0]">{timezone}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Working Hours</dt>
                    <dd className="mt-0.5 font-mono text-[#E2E8F0]">
                      {openTime} – {closeTime}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[#64748B]">Working Days</dt>
                    <dd className="mt-0.5 text-[#E2E8F0]">{selectedDayNames}</dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          {/* Footer Navigation Controls */}
          <div className="mt-7 flex items-center justify-between gap-3 border-t border-white/10 pt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={handlePrevStep}
                disabled={submitting}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#090C10] px-4 py-2 text-xs font-medium text-[#E2E8F0] transition-colors hover:border-white/30 hover:text-white disabled:opacity-60 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous</span>
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-emerald-500 px-5 py-2 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCreateWorkspace}
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{submitting ? 'Creating Workspace...' : 'Create Business Workspace'}</span>
              </button>
            )}
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1200px] text-center text-xs text-[#64748B]">
        Isolated Tenant Provisioning · Project{' '}
        <span className="font-mono text-[#94A3B8]">callflow-2f5ca</span>
      </footer>
    </div>
  );
}
