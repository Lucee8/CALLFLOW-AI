import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

interface LoadingSkeletonProps {
  variant?: 'dashboard' | 'table' | 'cards';
}

export function LoadingSkeleton({ variant = 'table' }: LoadingSkeletonProps) {
  if (variant === 'dashboard') {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading workspace overview">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-xl border border-white/10 bg-[#10151D] p-5"
            >
              <div className="h-3 w-24 rounded bg-white/10" />
              <div className="mt-4 h-7 w-20 rounded bg-white/10" />
              <div className="mt-3 h-3 w-36 rounded bg-white/5" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-72 rounded-xl border border-white/10 bg-[#10151D] p-6 lg:col-span-8">
            <div className="h-4 w-48 rounded bg-white/10" />
            <div className="mt-6 h-48 rounded bg-white/5" />
          </div>
          <div className="h-72 rounded-xl border border-white/10 bg-[#10151D] p-6 lg:col-span-4">
            <div className="h-4 w-36 rounded bg-white/10" />
            <div className="mt-6 space-y-3">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="h-9 rounded bg-white/5" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'cards') {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <div key={idx} className="rounded-xl border border-white/10 bg-[#10151D] p-5">
            <div className="h-4 w-40 rounded bg-white/10" />
            <div className="mt-3 h-3 w-24 rounded bg-white/5" />
            <div className="mt-5 space-y-2">
              <div className="h-3 w-full rounded bg-white/5" />
              <div className="h-3 w-5/6 rounded bg-white/5" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#10151D]" aria-busy="true">
      <div className="border-b border-white/10 px-5 py-3.5">
        <div className="h-4 w-44 rounded bg-white/10" />
      </div>
      <div className="divide-y divide-white/10">
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="h-3.5 w-36 rounded bg-white/10" />
            <div className="h-3.5 w-28 rounded bg-white/5" />
            <div className="h-3.5 w-24 rounded bg-white/5" />
            <div className="h-3.5 w-20 rounded bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface EmptyStateCardProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyStateCard({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateCardProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#10151D] px-6 py-14 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#090C10] text-[#94A3B8]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-display text-base font-semibold text-[#F3F6FA]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#94A3B8]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 inline-flex min-h-[40px] items-center rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

interface ErrorStateCardProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorStateCard({
  title = 'Unable to load tenant records',
  description = 'A simulated read error occurred in the demo preview state. Retry to restore the local workspace view.',
  onRetry,
}: ErrorStateCardProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-rose-500/30 bg-[#171115] px-6 py-14 text-center"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-rose-500/30 bg-[#090C10] text-rose-400">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-display text-base font-semibold text-[#F3F6FA]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#CBD5E1]">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#090C10] px-4 py-2 text-xs font-medium text-[#F3F6FA] transition-colors hover:bg-white/5 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry View</span>
        </button>
      )}
    </div>
  );
}
