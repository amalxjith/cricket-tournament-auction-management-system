import { useState } from 'react';
import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format';

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  shape?: 'circle' | 'rounded';
  /** Hex accent used for the initials fallback. */
  color?: string;
  /** Disable lazy loading (e.g. inside off-screen PNG export stages). */
  eager?: boolean;
}

const SIZES = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
};

const GOLD = '#F5B942';

/** Image with an initials fallback when no image exists or it fails to load. */
export default function Avatar({
  src,
  name,
  size = 'md',
  shape = 'circle',
  color = GOLD,
  eager = false,
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const base = cn(SIZES[size], shape === 'circle' ? 'rounded-full' : 'rounded-xl', 'flex-shrink-0 overflow-hidden');

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        loading={eager ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={cn(base, 'object-cover bg-bg-secondary border border-white/10')}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={name}
      className={cn(base, 'flex items-center justify-center font-display font-bold border')}
      style={{ backgroundColor: `${color}1F`, borderColor: `${color}59`, color }}
    >
      {getInitials(name)}
    </div>
  );
}
