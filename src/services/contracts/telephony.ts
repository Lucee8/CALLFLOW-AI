import type { CallDirection, CallOutcomeStatus } from '../../types/automation';
import type { TelephonyProviderId } from '../../types/tenant';

export interface NormalizedCallWebhookEvent {
  externalCallId: string;
  provider: TelephonyProviderId;
  virtualNumberE164: string;
  callerNumberE164: string;
  direction: CallDirection;
  outcome: CallOutcomeStatus;
  durationSeconds: number;
  startedAtIso: string;
  endedAtIso: string;
  recordingUrl?: string;
}

/**
 * Provider-agnostic adapter contract for Indian cloud telephony providers
 * (Exotel, Knowlarity, Ozonetel, Twilio). Implementations live server-side
 * inside Firebase Cloud Functions.
 */
export interface TelephonyProviderAdapter {
  readonly providerId: TelephonyProviderId;
  verifyWebhookSignature(rawBody: string, headers: Record<string, string>): boolean;
  normalizeWebhookPayload(payload: unknown): NormalizedCallWebhookEvent;
}
