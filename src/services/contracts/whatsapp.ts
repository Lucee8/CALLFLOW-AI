import type { WhatsAppDispatchStatus } from '../../types/automation';
import type { WhatsAppProviderId } from '../../types/tenant';

export interface WhatsAppTemplateDispatchRequest {
  businessId: string;
  recipientE164: string;
  templateName: string;
  languageCode: 'en' | 'en_IN' | 'hi';
  bodyParameters: string[];
  ctaUrlSuffix?: string;
  idempotencyKey: string;
}

export interface WhatsAppDispatchResult {
  provider: WhatsAppProviderId;
  providerMessageId: string;
  status: Extract<WhatsAppDispatchStatus, 'queued' | 'sent' | 'failed'>;
  dispatchedAtIso: string;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * Provider-agnostic adapter contract for WhatsApp Business API delivery
 * (Meta Cloud API, Gupshup, Interakt, AiSensy). Executed strictly server-side
 * inside Firebase Cloud Functions using tenant-scoped credentials.
 */
export interface WhatsAppProviderAdapter {
  readonly providerId: WhatsAppProviderId;
  sendTemplateMessage(request: WhatsAppTemplateDispatchRequest): Promise<WhatsAppDispatchResult>;
}
