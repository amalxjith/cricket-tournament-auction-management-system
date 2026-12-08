import { useId } from 'react';
import { cn } from '@/utils/cn';
import { formatPoints } from '@/utils/format';

interface GoldCoinProps {
  className?: string;
}

/** Custom metallic gold coin SVG used across admin and projector UIs in place of currency symbols. */
export function GoldCoin({ className }: GoldCoinProps) {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn('inline-block flex-shrink-0 w-4 h-4', className)}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F5B942" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10.5" fill={`url(#${gradId})`} stroke="#FEF3C7" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="7.2" fill="none" stroke="#78350F" strokeOpacity="0.45" strokeWidth="1.1" />
      <path
        d="M12 7.4L13.3 10.6L16.6 12L13.3 13.4L12 16.6L10.7 13.4L7.4 12L10.7 10.6Z"
        fill="#78350F"
        fillOpacity="0.55"
      />
    </svg>
  );
}

interface PointsValueProps {
  amount: number;
  className?: string;
  coinClassName?: string;
  showLabel?: boolean;
}

/** Renders a gold coin icon followed by integer points (e.g. [coin] 30,000). */
export function PointsValue({
  amount,
  className,
  coinClassName,
  showLabel = false,
}: PointsValueProps) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 tabular-nums', className)}>
      <GoldCoin className={coinClassName} />
      <span>{formatPoints(amount)}</span>
      {showLabel && <span className="text-[0.75em] font-semibold opacity-80">Points</span>}
    </span>
  );
}
