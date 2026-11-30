import type {
  AutomationRule,
  CallOutcomeStatus,
  CallRecord,
  WhatsAppTemplate,
} from './automation';
import type {
  BillingCycle,
  BusinessMember,
  BusinessProfile,
  BusinessSubscription,
  PhoneConfig,
  SubscriptionTier,
  TelephonyProviderId,
} from './tenant';

export type DashboardPageId =
  | 'overview'
  | 'calls'
  | 'templates'
  | 'automations'
  | 'phone_numbers'
  | 'contacts'
  | 'analytics'
  | 'team'
  | 'settings'
  | 'billing';

export type WorkspaceUiState = 'populated' | 'loading' | 'empty' | 'error';

export interface ContactRecord {
  id: string;
  businessId: string;
  fullName: string;
  phoneE164: string;
  email?: string;
  city: string;
  segment: string;
  whatsappOptIn: boolean;
  totalCalls: number;
  lastCallAt: string;
  lastOutcome: CallOutcomeStatus;
  notes: string;
}

export interface PhoneNumberRecord extends PhoneConfig {
  connectionState: 'not_connected' | 'webhook_configured';
  assignedDesk: string;
  callsLast30Days: number;
  lastWebhookEventAt?: string;
}

export interface DailyAnalyticsPoint {
  dateLabel: string;
  isoDate: string;
  totalCalls: number;
  missedCalls: number;
  answeredCalls: number;
  afterHoursCalls: number;
  whatsappSent: number;
  whatsappDelivered: number;
  whatsappRead: number;
  cooldownSkipped: number;
}

export interface HourlyTrafficPoint {
  hourLabel: string;
  calls: number;
  automatedReplies: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  billingPeriod: string;
  issuedDate: string;
  planName: string;
  subtotalInr: number;
  gstInr: number;
  totalInr: number;
  status: 'paid' | 'pending';
  gstBreakdownType: 'CGST + SGST (9% + 9%)' | 'IGST (18%)';
}

export interface DashboardPreferences {
  defaultCooldownMinutes: number;
  autoOptOutKeyword: string;
  dailyDigestEmail: boolean;
  missedCallAlertEmail: boolean;
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD';
  telephonyProviderDraft: TelephonyProviderId;
}

export interface DashboardDemoStore {
  businessProfile: BusinessProfile;
  subscription: BusinessSubscription;
  preferences: DashboardPreferences;
  phoneNumbers: PhoneNumberRecord[];
  templates: WhatsAppTemplate[];
  automations: AutomationRule[];
  calls: CallRecord[];
  contacts: ContactRecord[];
  teamMembers: BusinessMember[];
  analyticsDaily: DailyAnalyticsPoint[];
  analyticsHourly: HourlyTrafficPoint[];
  invoices: InvoiceRecord[];
}

export interface PlanCatalogItem {
  tier: SubscriptionTier;
  name: string;
  audience: string;
  monthlyInr: number;
  annualMonthlyInr: number;
  monthlyMessageQuota: number;
  includedVirtualNumbers: number;
  seatLimitLabel: string;
  cycleSample?: BillingCycle;
}
