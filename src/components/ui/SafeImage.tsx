import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FFF0F6] via-[#FFE4EE] to-[#F7E8EF] text-[#9E355C] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="h-6 w-6 opacity-70" strokeWidth={1.6} />
        {fallbackLabel && (
          <span className="mt-1.5 px-3 text-center text-xs font-medium tracking-wide text-[#73324B]">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
