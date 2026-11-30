import type { Timestamp } from 'firebase/firestore';
import type {
  AutomationRule,
  CallOutcomeStatus,
  CallRecord,
  WhatsAppTemplate,
} from './automation';
import type {
  ContactRecord,
  DailyAnalyticsPoint,
  HourlyTrafficPoint,
  InvoiceRecord,
  PhoneNumberRecord,
} from './dashboard';
import type {
  BusinessMember,
  BusinessProfile,
  BusinessSubscription,
  UserRole,
} from './tenant';

export type TenantRole = Extract<UserRole, 'owner' | 'admin' | 'manager' | 'agent'>;

export type FirestoreDateValue = Timestamp | string;

export type WhatsAppOptInSource =
  | 'whatsapp_inbound_keyword'
  | 'ivr_dtmf_consent'
  | 'web_form_otp'
  | 'signed_consent_upload';

/**
 * Global user profile document stored at `users/{uid}`.
 * Contains zero password fields and zero self-editable privilege claims.
 */
export interface UserDocument {
  uid: string;
  email: string;
  displayName: string;
  defaultBusinessId?: string;
  createdAt: FirestoreDateValue;
  updatedAt: FirestoreDateValue;
}

/**
 * Authorized business index stored at `users/{uid}/memberships/{businessId}`.
 * Synchronized atomically with `businesses/{businessId}/members/{uid}`.
 */
export interface UserBusinessMembershipDocument {
  businessId: string;
  businessName: string;
  uid: string;
  role: TenantRole;
  status: BusinessMember['status'];
  createdAt: FirestoreDateValue;
  updatedAt: FirestoreDateValue;
}

/**
 * Tenant root document stored at `businesses/{businessId}`.
 */
export interface BusinessDocument extends Omit<BusinessProfile, 'createdAt' | 'updatedAt'> {
  ownerUid: string;
  accountStatus: 'active' | 'suspended';
  createdAt: FirestoreDateValue;
  updatedAt: FirestoreDateValue;
}

/**
 * Canonical RBAC membership document stored at `businesses/{businessId}/members/{uid}`.
 */
export interface BusinessMembershipDocument
  extends Omit<BusinessMember, 'role' | 'invitedAt' | 'joinedAt'> {
  role: TenantRole;
  invitedByUid: string;
  inviteId?: string;
  invitedAt: FirestoreDateValue;
  joinedAt?: FirestoreDateValue;
  updatedAt: FirestoreDateValue;
}

/**
 * Tenant-scoped member invitation stored at `businesses/{businessId}/invitations/{inviteId}`.
 * Allows admins/owners to invite users before or after account registration.
 */
export interface BusinessInvitationDocument {
  id: string;
  businessId: string;
  businessName: string;
  email: string;
  fullName: string;
  role: Exclude<TenantRole, 'owner'>;
  status: 'pending' | 'accepted' | 'revoked';
  invitedByUid: string;
  acceptedByUid?: string;
  createdAt: FirestoreDateValue;
  acceptedAt?: FirestoreDateValue;
  updatedAt: FirestoreDateValue;
}

/**
 * Tenant-scoped phone number configuration stored at `businesses/{businessId}/phoneNumbers/{phoneId}`.
 * Provisioning fields (`providerNumberId`, `webhookEndpointId`, `webhookConfigVerified`,
 * `connectionState`, `callsLast30Days`, `lastWebhookEventAt`) are backend-managed.
 */
export interface PhoneNumberDocument
  extends Omit<
    PhoneNumberRecord,
    'createdAt' | 'webhookEndpointId' | 'connectionState' | 'callsLast30Days'
  > {
  providerNumberId?: string;
  webhookEndpointId?: string;
  webhookConfigVerified?: boolean;
  connectionState: 'not_connected' | 'webhook_configured';
  callsLast30Days?: number;
  createdAt: FirestoreDateValue;
  updatedAt: FirestoreDateValue;
}

/**
 * Tenant-scoped WhatsApp template stored at `businesses/{businessId}/templates/{templateId}`.
 * Only trusted backend services may transition `approvalStatus` to `approved` or `rejected`.
 */
export interface WhatsAppTemplateDocument extends Omit<WhatsAppTemplate, 'updatedAt'> {
  createdByUid: string;
  createdAt: FirestoreDateValue;
  updatedAt: FirestoreDateValue;
}

/**
 * Tenant-scoped automation rule stored at `businesses/{businessId}/automations/{ruleId}`.
 */
export interface AutomationRuleDocument extends Omit<AutomationRule, 'updatedAt'> {
  createdByUid: string;
  createdAt: FirestoreDateValue;
  updatedAt: FirestoreDateValue;
}

/**
 * Server-ingested call record stored at `businesses/{businessId}/calls/{callId}`.
 */
export interface CallRecordDocument extends CallRecord {
  ingestedAt: FirestoreDateValue;
}

/**
 * Server-verified WhatsApp consent evidence stored at `businesses/{businessId}/optInRecords/{optInId}`.
 * Written exclusively by trusted backend webhooks/functions after verifiable consent capture.
 */
export interface WhatsAppOptInRecordDocument {
  id: string;
  businessId: string;
  phoneE164: string;
  source: WhatsAppOptInSource;
  status: 'verified' | 'revoked';
  evidenceReference: string;
  capturedAt: FirestoreDateValue;
  verifiedAt: FirestoreDateValue;
}

/**
 * Tenant-scoped customer contact stored at `businesses/{businessId}/contacts/{contactId}`.
 * Call-history fields (`totalCalls`, `lastCallAt`, `lastOutcome`) are optional until calls occur.
 * Opt-in `true` requires a verifiable `optInRecordId` referencing `optInRecords/{optInId}`.
 */
export interface ContactDocument
  extends Omit<ContactRecord, 'totalCalls' | 'lastCallAt' | 'lastOutcome'> {
  totalCalls?: number;
  lastCallAt?: string;
  lastOutcome?: CallOutcomeStatus;
  optInRecordId?: string;
  optInSource?: WhatsAppOptInSource;
  optInVerifiedAt?: FirestoreDateValue;
  createdAt: FirestoreDateValue;
  updatedAt: FirestoreDateValue;
}

/**
 * Server-aggregated daily analytics summary stored at `businesses/{businessId}/analytics/{isoDate}`.
 */
export interface AnalyticsPeriodDocument extends DailyAnalyticsPoint {
  businessId: string;
  hourlyBreakdown?: HourlyTrafficPoint[];
  updatedAt: FirestoreDateValue;
}

/**
 * Server-managed subscription record stored at `businesses/{businessId}/subscriptions/{subscriptionId}`.
 */
export interface SubscriptionDocument extends BusinessSubscription {
  id: string;
  updatedAt: FirestoreDateValue;
}

/**
 * Server-managed GST invoice record stored at `businesses/{businessId}/invoices/{invoiceId}`.
 */
export interface InvoiceDocument extends InvoiceRecord {
  businessId: string;
  createdAt: FirestoreDateValue;
}

export interface RolePermissionCapabilities {
  manageBusinessProfile: boolean;
  manageMembersAndRoles: boolean;
  viewTeamPii: boolean;
  managePhoneNumbers: boolean;
  manageTemplatesAndAutomations: boolean;
  manageContacts: boolean;
  deleteContacts: boolean;
  viewCallsAndAnalytics: boolean;
  viewBillingAndInvoices: boolean;
}

export const TENANT_ROLE_PERMISSIONS: Record<TenantRole, RolePermissionCapabilities> = {
  owner: {
    manageBusinessProfile: true,
    manageMembersAndRoles: true,
    viewTeamPii: true,
    managePhoneNumbers: true,
    manageTemplatesAndAutomations: true,
    manageContacts: true,
    deleteContacts: true,
    viewCallsAndAnalytics: true,
    viewBillingAndInvoices: true,
  },
  admin: {
    manageBusinessProfile: true,
    manageMembersAndRoles: true,
    viewTeamPii: true,
    managePhoneNumbers: true,
    manageTemplatesAndAutomations: true,
    manageContacts: true,
    deleteContacts: true,
    viewCallsAndAnalytics: true,
    viewBillingAndInvoices: true,
  },
  manager: {
    manageBusinessProfile: false,
    manageMembersAndRoles: false,
    viewTeamPii: false,
    managePhoneNumbers: false,
    manageTemplatesAndAutomations: true,
    manageContacts: true,
    deleteContacts: true,
    viewCallsAndAnalytics: true,
    viewBillingAndInvoices: false,
  },
  agent: {
    manageBusinessProfile: false,
    manageMembersAndRoles: false,
    viewTeamPii: false,
    managePhoneNumbers: false,
    manageTemplatesAndAutomations: false,
    manageContacts: true,
    deleteContacts: false,
    viewCallsAndAnalytics: true,
    viewBillingAndInvoices: false,
  },
};
