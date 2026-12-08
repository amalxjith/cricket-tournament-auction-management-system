import { WifiOff } from 'lucide-react';
import Skeleton from '@/components/ui/Skeleton';
import { AUCTION_STATUS_META } from '@/config/status';
import { useAsync } from '@/hooks/useAsync';
import { auctionService } from '@/services';
import { cn } from '@/utils/cn';

const DOT_TONES = {
  gold: 'bg-gold',
  success: 'bg-success',
  danger: 'bg-danger',
  muted: 'bg-muted',
};

export default function AuctionStatusPill() {
  const { data, loading, error } = useAsync(auctionService.getStatus);

  if (loading) return <Skeleton className="h-8 w-28 rounded-full" />;

  if (error || !data) {
    return (
      <span
        title={error ?? undefined}
        className="inline-flex items-center gap-2 h-8 px-3 rounded-full border border-white/10 text-xs text-muted"
      >
        <WifiOff className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Status unavailable</span>
      </span>
    );
  }

  const meta = AUCTION_STATUS_META[data.status];

  return (
    <span
      className="inline-flex items-center gap-2 h-8 px-3 rounded-full border border-white/10 bg-white/[0.03] text-xs font-semibold"
      aria-label={`Auction status: ${meta.label}`}
    >
      <span className="relative flex w-2 h-2">
        {meta.live && (
          <span className={cn('absolute inset-0 rounded-full animate-ping opacity-75', DOT_TONES[meta.tone])} />
        )}
        <span className={cn('relative w-2 h-2 rounded-full', DOT_TONES[meta.tone])} />
      </span>
      <span className="text-muted hidden sm:inline">Auction:</span>
      <span className="text-white">{meta.label}</span>
    </span>
  );
}
