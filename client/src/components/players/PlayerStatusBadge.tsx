import { Crown } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import { PLAYER_STATUS_META } from '@/config/status';
import type { PlayerStatus } from '@/types';

interface PlayerStatusBadgeProps {
  status: PlayerStatus;
  isIconPlayer?: boolean;
}

export default function PlayerStatusBadge({ status, isIconPlayer }: PlayerStatusBadgeProps) {
  if (isIconPlayer) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-gold/20 text-gold border border-gold/40">
        <Crown className="w-3 h-3" />
        ICON
      </span>
    );
  }
  const meta = PLAYER_STATUS_META[status];
  return <Badge variant={meta.tone}>{meta.label}</Badge>;
}
