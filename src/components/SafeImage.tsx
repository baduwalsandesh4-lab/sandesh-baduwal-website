import { useState, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { sanitizeHref } from '../lib/validation';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackIcon?: 'image' | 'avatar';
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  fallbackIcon = 'image',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const safeSrc = src ? sanitizeHref(src) : '';
  const hasValidSrc = Boolean(safeSrc && safeSrc !== '#' && !failed);

  if (!hasValidSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-200 via-blue-100/60 to-slate-300 dark:from-[#0d1a33] dark:via-[#102652] dark:to-[#091224] text-slate-600 dark:text-slate-300 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        {fallbackIcon === 'avatar' ? (
          <span className="text-4xl font-bold tracking-tight opacity-80">
            {(fallbackLabel || alt || 'SB').slice(0, 2).toUpperCase()}
          </span>
        ) : (
          <div className="flex flex-col items-center gap-2 px-6 text-center">
            <ImageIcon className="w-7 h-7 opacity-55" />
            {fallbackLabel && (
              <span className="text-xs font-medium tracking-tight opacity-75 line-clamp-2">
                {fallbackLabel}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
