import { useState } from 'react';
import { Shield } from 'lucide-react';
import { cn } from '@/utils/cn';

interface SccLogoProps {
  logoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-10 h-10',
  md: 'w-16 h-16',
  lg: 'w-28 h-28',
  xl: 'w-44 h-44',
};

export const DEFAULT_SCC_LOGO_URL = '/assets/scc-logo.png';

/**
 * Displays the official SCC Premier League logo when supplied at
 * `settings.logoUrl` or `/assets/scc-logo.png` (`client/public/assets/scc-logo.png`).
 * Falls back to a clearly marked placeholder crest until the asset is added.
 */
export default function SccLogo({ logoUrl, size = 'lg', className }: SccLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = logoUrl || DEFAULT_SCC_LOGO_URL;
  if (!imgFailed) {
    return (
      <img
        src={src}
        alt="SCC Premier League Logo"
        onError={() => setImgFailed(true)}
        className={cn(SIZE_MAP[size], 'object-contain select-none', className)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label="SCC Premier League Logo Placeholder"
      className={cn(
        SIZE_MAP[size],
        'rounded-3xl bg-bg-card/90 border-2 border-dashed border-gold/60 flex flex-col items-center justify-center text-center p-2 shadow-[0_0_40px_rgba(245,185,66,0.18)]',
        className
      )}
    >
      <Shield
        className={cn(
          'text-gold',
          size === 'xl' ? 'w-14 h-14' : size === 'lg' ? 'w-10 h-10' : 'w-5 h-5'
        )}
      />
      {(size === 'lg' || size === 'xl') && (
        <>
          <span className="font-display font-bold text-gold tracking-widest text-sm mt-1">
            SCC LOGO
          </span>
          <span className="text-[10px] text-muted uppercase tracking-wider leading-tight">
            Place scc-logo.png
          </span>
        </>
      )}
    </div>
  );
}
