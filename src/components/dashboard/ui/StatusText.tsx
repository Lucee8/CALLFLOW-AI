import {
  AlertCircle,
  Check,
  CheckCheck,
  Clock,
  MinusCircle,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  Voicemail,
} from 'lucide-react';
import type {
  CallOutcomeStatus,
  TemplateApprovalStatus,
  WhatsAppDispatchStatus,
} from '../../../types/automation';

export function CallOutcomeLabel({ outcome }: { outcome: CallOutcomeStatus }) {
  switch (outcome) {
    case 'answered':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <PhoneIncoming className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Answered</span>
        </span>
      );
    case 'missed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
          <PhoneMissed className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Missed</span>
        </span>
      );
    case 'busy':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
          <PhoneOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Busy</span>
        </span>
      );
    case 'after_hours':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1]">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>After-Hours</span>
        </span>
      );
    case 'voicemail':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1]">
          <Voicemail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Voicemail</span>
        </span>
      );
  }
}

export function WhatsAppStatusLabel({ status }: { status: WhatsAppDispatchStatus }) {
  switch (status) {
    case 'read':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <CheckCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Read</span>
        </span>
      );
    case 'delivered':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E2E8F0]">
          <CheckCheck className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
          <span>Delivered</span>
        </span>
      );
    case 'sent':
    case 'queued':
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1]">
          <Check className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
          <span className="capitalize">{status}</span>
        </span>
      );
    case 'skipped_cooldown':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
          <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Cooldown Skipped</span>
        </span>
      );
    case 'skipped_opt_out':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
          <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Opt-Out Skipped</span>
        </span>
      );
    case 'failed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Failed</span>
        </span>
      );
  }
}

export function TemplateStatusLabel({ status }: { status: TemplateApprovalStatus }) {
  switch (status) {
    case 'approved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Approved</span>
        </span>
      );
    case 'pending_meta_review':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Pending Meta Review</span>
        </span>
      );
    case 'draft':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
          <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Draft</span>
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Rejected</span>
        </span>
      );
  }
}
