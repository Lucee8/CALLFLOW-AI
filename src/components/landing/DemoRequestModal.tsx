import { useEffect } from 'react';
import { X } from 'lucide-react';
import { LeadCaptureForm } from './LeadCaptureSection';

interface DemoRequestModalProps {
  isOpen: boolean;
  selectedPlan?: string;
  onClose: () => void;
}

export function DemoRequestModal({
  isOpen,
  selectedPlan,
  onClose,
}: DemoRequestModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-white/15 bg-[#10151D] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2
              id="demo-modal-title"
              className="font-display text-xl font-semibold text-[#F3F6FA]"
            >
              Request CALLFLOW Early Access
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Reserve onboarding for your Indian business number and WhatsApp Business Account.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5">
          <LeadCaptureForm
            key={selectedPlan ?? 'default'}
            initialPlan={selectedPlan}
            onSuccessResetLabel="Done"
          />
        </div>
      </div>
    </div>
  );
}
