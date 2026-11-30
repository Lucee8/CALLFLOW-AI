export type CallDirection = 'inbound' | 'outbound';

export type CallOutcomeStatus =
  | 'missed'
  | 'answered'
  | 'voicemail'
  | 'busy'
  | 'after_hours';

export type WhatsAppDispatchStatus =
  | 'pending'
  | 'queued'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed'
  | 'skipped_cooldown'
  | 'skipped_opt_out';

export type TemplateCategory = 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';

export type TemplateApprovalStatus = 'draft' | 'pending_meta_review' | 'approved' | 'rejected';

export interface TemplateVariable {
  key: string;
  label: string;
  sampleValue: string;
  source: 'caller_name' | 'caller_number' | 'business_name' | 'agent_name' | 'custom';
}

export interface WhatsAppTemplate {
  id: string;
  businessId: string;
  name: string;
  language: 'en' | 'en_IN' | 'hi';
  category: TemplateCategory;
  approvalStatus: TemplateApprovalStatus;
  headerText?: string;
  bodyText: string;
  footerText?: string;
  ctaButtonLabel?: string;
  ctaButtonUrl?: string;
  variables: TemplateVariable[];
  updatedAt: string;
}

export interface AutomationRule {
  id: string;
  businessId: string;
  name: string;
  isEnabled: boolean;
  triggerOutcomes: CallOutcomeStatus[];
  phoneConfigIds: string[]; // Empty array means applies to all business numbers
  templateId: string;
  delaySeconds: number;
  cooldownMinutes: number; // Prevents duplicate WhatsApp messages to repeat callers
  onlyOutsideBusinessHours: boolean;
  updatedAt: string;
}

export interface CallRecord {
  id: string;
  businessId: string;
  phoneConfigId: string;
  callerNumberE164: string;
  callerName?: string;
  assignedAgentName?: string;
  direction: CallDirection;
  outcome: CallOutcomeStatus;
  durationSeconds: number;
  startedAt: string;
  endedAt: string;
  matchedRuleId?: string;
  whatsappDispatchStatus: WhatsAppDispatchStatus;
  whatsappMessageId?: string;
}
