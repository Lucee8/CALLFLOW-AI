export type UserRole = 'owner' | 'admin' | 'manager' | 'agent' | 'super_admin';

export type SubscriptionTier = 'starter' | 'growth' | 'scale' | 'enterprise';

export type BillingCycle = 'monthly' | 'annual';

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';

export type TelephonyProviderId = 'exotel' | 'knowlarity' | 'ozonetel' | 'twilio' | 'custom_webhook';

export type WhatsAppProviderId = 'meta_cloud' | 'gupshup' | 'interakt' | 'aisensy';

export interface BusinessHoursWindow {
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  isOpen: boolean;
  openTime: string; // HH:mm in IST (Asia/Kolkata)
  closeTime: string; // HH:mm in IST (Asia/Kolkata)
}

export interface BusinessProfile {
  id: string;
  name: string;
  legalName?: string;
  gstin?: string;
  industry: string;
  businessEmail?: string;
  address?: string;
  city: string;
  state: string;
  pinCode?: string;
  country?: string;
  timezone: string;
  websiteUrl?: string;
  supportPhoneE164: string;
  businessHours: BusinessHoursWindow[];
  createdAt: string;
  updatedAt: string;
}

export interface BusinessMember {
  uid: string;
  businessId: string;
  email: string;
  fullName: string;
  phoneE164?: string;
  role: Exclude<UserRole, 'super_admin'>;
  status: 'invited' | 'active' | 'suspended';
  invitedAt: string;
  joinedAt?: string;
}

export interface PhoneConfig {
  id: string;
  businessId: string;
  label: string;
  virtualNumberE164: string;
  provider: TelephonyProviderId;
  webhookEndpointId: string;
  isActive: boolean;
  createdAt: string;
}

export interface WhatsAppChannelConfig {
  id: string;
  businessId: string;
  provider: WhatsAppProviderId;
  displayPhoneE164: string;
  wabaId?: string;
  isVerified: boolean;
  updatedAt: string;
}

export interface BusinessSubscription {
  businessId: string;
  tier: SubscriptionTier;
  cycle: BillingCycle;
  status: SubscriptionStatus;
  monthlyMessageQuota: number;
  messagesUsedThisCycle: number;
  includedVirtualNumbers: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
}

export interface BusinessAccount {
  profile: BusinessProfile;
  subscription: BusinessSubscription;
  onboardingCompleted: boolean;
}
