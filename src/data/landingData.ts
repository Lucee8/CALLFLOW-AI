export interface OperationalMetric {
  value: string;
  label: string;
  detail: string;
}

export interface WorkflowScenario {
  id: 'missed' | 'answered' | 'after_hours';
  tabLabel: string;
  businessName: string;
  city: string;
  callerNumber: string;
  virtualNumber: string;
  callTimestampIst: string;
  callDuration: string;
  outcomeLabel: string;
  ruleName: string;
  cooldownStatus: string;
  templateName: string;
  variables: Array<{ key: string; value: string }>;
  messageHeader: string;
  messageBody: string;
  messageFooter: string;
  ctaLabel: string;
}

export interface HowItWorksStep {
  index: string;
  title: string;
  description: string;
  detail: string;
}

export interface IndustryCase {
  id: string;
  sector: string;
  city: string;
  headline: string;
  metricValue: string;
  metricContext: string;
  summary: string;
  imageSrc: string;
  imageAlt: string;
}

export interface FeatureHighlight {
  index: string;
  title: string;
  description: string;
  scopeNote: string;
}

export interface PricingPlan {
  id: 'starter' | 'growth' | 'scale';
  name: string;
  audience: string;
  monthlyInr: number;
  annualMonthlyInr: number;
  highlighted?: boolean;
  specs: Array<{ label: string; value: string }>;
  included: string[];
  ctaLabel: string;
}

export const HERO_IMAGE_PATH = '/src/assets/images/hero_callflow_desk_1796019837558.jpg';

export const OPERATIONAL_METRICS: OperationalMetric[] = [
  {
    value: '< 3s',
    label: 'Post-Call Trigger Window',
    detail: 'Webhook-driven dispatch after call hang-up',
  },
  {
    value: '100%',
    label: 'Tenant Data Isolation',
    detail: 'Dedicated businessId boundaries across Firestore',
  },
  {
    value: '24 / 7',
    label: 'IST Business-Hour Rules',
    detail: 'Separate templates for clinic hours and after-hours',
  },
  {
    value: '18% GST',
    label: 'Compliant INR Billing',
    detail: 'Tax-ready monthly invoices for Indian businesses',
  },
];

export const WORKFLOW_SCENARIOS: WorkflowScenario[] = [
  {
    id: 'missed',
    tabLabel: 'Missed Call',
    businessName: 'Aarav Dental Studio',
    city: 'Kothrud, Pune',
    callerNumber: '+91 98204 11492',
    virtualNumber: '+91 20 6721 4800',
    callTimestampIst: '1:18 PM IST',
    callDuration: '00:00 (Unanswered)',
    outcomeLabel: 'Missed Call · Front Desk Busy',
    ruleName: 'Missed Call Instant Callback & Slot Link',
    cooldownStatus: 'Cooldown Clear (Last sent > 24h ago)',
    templateName: 'missed_call_slot_booking_en_in',
    variables: [
      { key: '{{1}}', value: 'Aarav Dental Studio' },
      { key: '{{2}}', value: 'https://cal.example.in/aarav-pune' },
      { key: '{{3}}', value: 'Paud Road, Kothrud' },
    ],
    messageHeader: 'Sorry we missed your call',
    messageBody:
      'Namaste from Aarav Dental Studio. Our reception desk is assisting another patient right now. You can pick a consultation slot directly or reply here and our coordinator will call you back within 15 minutes.',
    messageFooter: 'Paud Road, Kothrud · Reply STOP to opt out',
    ctaLabel: 'Book Consultation Slot',
  },
  {
    id: 'answered',
    tabLabel: 'Completed Enquiry',
    businessName: 'Kaveri Motors',
    city: 'Indiranagar, Bengaluru',
    callerNumber: '+91 99001 44810',
    virtualNumber: '+91 80 4192 3300',
    callTimestampIst: '4:42 PM IST',
    callDuration: '02:14 (Answered)',
    outcomeLabel: 'Answered · Sales Desk',
    ruleName: 'Post-Enquiry Brochure & Location Follow-Up',
    cooldownStatus: 'Cooldown Clear (First call today)',
    templateName: 'showroom_post_call_summary_en_in',
    variables: [
      { key: '{{1}}', value: 'Rohan Sharma (Advisor)' },
      { key: '{{2}}', value: '100 Feet Road, Indiranagar' },
      { key: '{{3}}', value: 'https://docs.example.in/kaveri-quote' },
    ],
    messageHeader: 'Thanks for speaking with Kaveri Motors',
    messageBody:
      'Thank you for calling our Indiranagar showroom. Rohan Sharma has shared the on-road price sheet and test-drive route map below. Reply with your preferred day to lock a doorstep test drive.',
    messageFooter: '100 Feet Road, Indiranagar · Automated follow-up',
    ctaLabel: 'View On-Road Price Sheet',
  },
  {
    id: 'after_hours',
    tabLabel: 'After-Hours Call',
    businessName: 'Meridian Diagnostics',
    city: 'DLF Phase 4, Gurugram',
    callerNumber: '+91 98112 73019',
    virtualNumber: '+91 124 489 1120',
    callTimestampIst: '9:46 PM IST',
    callDuration: '00:00 (Outside 8 AM–8 PM IST)',
    outcomeLabel: 'After-Hours · Automated Guardrail',
    ruleName: 'Night Home-Collection Booking Prompt',
    cooldownStatus: 'IST Schedule Rule Matched',
    templateName: 'after_hours_home_collection_en_in',
    variables: [
      { key: '{{1}}', value: '7:00 AM IST' },
      { key: '{{2}}', value: 'Meridian Diagnostics' },
      { key: '{{3}}', value: 'https://lab.example.in/home-visit' },
    ],
    messageHeader: 'Evening desk closed · Morning slots open',
    messageBody:
      'You called Meridian Diagnostics after 8:00 PM IST. Our phlebotomy team resumes morning home sample collections at 7:00 AM IST. Reserve an early slot below and receive a confirmation callback by 7:15 AM.',
    messageFooter: 'DLF Phase 4, Gurugram · NABL Accredited',
    ctaLabel: 'Schedule 7:00 AM Home Visit',
  },
];

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    index: '01.',
    title: 'Connect your business phone line',
    description:
      'Link your existing Indian cloud telephony number from Exotel, Knowlarity, or Ozonetel using a dedicated tenant webhook.',
    detail: 'No SIM hardware or manual agent forwarding required.',
  },
  {
    index: '02.',
    title: 'Map call outcomes to WhatsApp templates',
    description:
      'Assign separate Meta-approved templates for missed calls, answered enquiries, busy lines, and outside-business-hours calls.',
    detail: 'Configure repeat-caller cooldown windows so customers never get spammed.',
  },
  {
    index: '03.',
    title: 'Deliver instant context right after hang-up',
    description:
      'Within seconds of call termination, CALLFLOW populates your dynamic variables and dispatches the message from your verified business WhatsApp number.',
    detail: 'Every call record and delivery receipt stays logged inside your workspace.',
  },
];

export const INDUSTRY_CASES: IndustryCase[] = [
  {
    id: 'healthcare-clinics',
    sector: 'Healthcare & Dental Clinics',
    city: 'Pune & Mumbai',
    headline: 'Recover missed patient enquiries during peak OPD hours',
    metricValue: '+38% Callback Recovery in 60 Days',
    metricContext: 'Measured across multi-chair dental & diagnostic front desks receiving 120+ daily calls',
    summary:
      'When receptionists are checking in walk-in patients, missed callers automatically receive the clinic Google Maps pin, consultation fee schedule, and self-booking link on WhatsApp.',
    imageSrc: '/src/assets/images/industry_clinic_desk_1796019838364.jpg',
    imageAlt: 'Receptionist answering a patient phone call at a modern Indian dental clinic desk',
  },
  {
    id: 'real-estate-auto',
    sector: 'Real Estate & Auto Showrooms',
    city: 'Bengaluru & Gurugram',
    headline: 'Put brochures, floor plans, and advisor contacts in the buyer’s WhatsApp',
    metricValue: '2.4 min Average Quote Turnaround',
    metricContext: 'Down from 45 minutes of manual WhatsApp forwarding by showroom sales advisors',
    summary:
      'Immediately after an inbound sales call ends, CALLFLOW sends the project brochure PDF, GST-inclusive price sheet, and showroom location without waiting for the advisor to save the number.',
    imageSrc: '/src/assets/images/industry_property_lounge_1796019838049.jpg',
    imageAlt: 'Advisor reviewing property floor plans with clients inside a contemporary Indian showroom lounge',
  },
];

export const FEATURE_HIGHLIGHTS: FeatureHighlight[] = [
  {
    index: '01.',
    title: 'Call-Outcome Rule Engine',
    description:
      'Trigger distinct workflows for missed, answered, busy, or after-hours calls based on call duration and virtual number line.',
    scopeNote: 'Automation Settings Module',
  },
  {
    index: '02.',
    title: 'Meta Template Variable Studio',
    description:
      'Compose English, Hinglish, or Hindi WhatsApp templates with dynamic placeholders for caller context, advisor names, and payment or map links.',
    scopeNote: 'WhatsApp Templates Module',
  },
  {
    index: '03.',
    title: 'Repeat-Caller Cooldown Guard',
    description:
      'Prevent duplicate messages when a customer rings twice in ten minutes. Configure per-rule cooldown windows from 15 minutes to 30 days.',
    scopeNote: 'Anti-Spam Protection',
  },
  {
    index: '04.',
    title: 'Strict Multi-Tenant Isolation',
    description:
      'Every business operates inside an isolated tenant boundary in Cloud Firestore—keeping call logs, templates, and phone configs strictly separated.',
    scopeNote: 'Firestore Security Rules',
  },
  {
    index: '05.',
    title: 'Role-Based Team Permissions',
    description:
      'Invite branch managers, front-desk agents, and auditors with scoped Owner, Admin, Agent, and Viewer access levels.',
    scopeNote: 'Team Management Module',
  },
  {
    index: '06.',
    title: 'Unified Call & Delivery Ledger',
    description:
      'Inspect every inbound call timestamp in IST alongside its matched automation rule and WhatsApp delivery status in one searchable log.',
    scopeNote: 'Call History Module',
  },
];

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    audience: 'For single-location clinics & offices',
    monthlyInr: 1499,
    annualMonthlyInr: 1199,
    specs: [
      { label: 'Virtual Numbers', value: '1 line' },
      { label: 'Automated Messages / mo', value: '1,500' },
      { label: 'Team Members', value: '3 seats' },
      { label: 'WhatsApp Templates', value: '5 active' },
    ],
    included: [
      'Missed & answered call triggers',
      'IST business-hour schedule rules',
      '24-hour repeat-caller cooldown',
      '30-day call & delivery history',
    ],
    ctaLabel: 'Request Starter Access',
  },
  {
    id: 'growth',
    name: 'Growth',
    audience: 'For growing sales & service teams',
    monthlyInr: 3999,
    annualMonthlyInr: 3199,
    highlighted: true,
    specs: [
      { label: 'Virtual Numbers', value: '5 lines' },
      { label: 'Automated Messages / mo', value: '6,000' },
      { label: 'Team Members', value: '12 seats' },
      { label: 'WhatsApp Templates', value: '25 active' },
    ],
    included: [
      'Per-line template & rule routing',
      'Custom cooldown & duration filters',
      'Role-based Admin & Agent permissions',
      '180-day searchable call & CSV export',
    ],
    ctaLabel: 'Request Growth Access',
  },
  {
    id: 'scale',
    name: 'Scale',
    audience: 'For multi-branch Indian operations',
    monthlyInr: 8999,
    annualMonthlyInr: 7199,
    specs: [
      { label: 'Virtual Numbers', value: '20 lines' },
      { label: 'Automated Messages / mo', value: '20,000' },
      { label: 'Team Members', value: 'Unlimited' },
      { label: 'WhatsApp Templates', value: 'Unlimited' },
    ],
    included: [
      'Dedicated telephony webhook adapter',
      'Multi-branch team access scoping',
      '365-day audit-ready call ledger',
      'Priority onboarding & WABA setup',
    ],
    ctaLabel: 'Request Scale Access',
  },
];
