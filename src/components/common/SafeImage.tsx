import { useState } from 'react';
import { PhoneCall } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#131922] via-[#10151D] to-[#0B0F15] p-6 text-center ${className}`}
      >
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#161D27] text-emerald-400">
          <PhoneCall className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-[#E2E8F0]">
          {fallbackTitle ?? 'CALLFLOW Workspace'}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
