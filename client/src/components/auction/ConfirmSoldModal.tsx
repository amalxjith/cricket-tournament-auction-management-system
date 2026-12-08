import { CheckCircle2, User } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import { PointsValue } from '@/components/ui/GoldCoin';
import type { Player, Team } from '@/types';

interface ConfirmSoldModalProps {
  open: boolean;
  player: Player | null;
  team: Team | null;
  finalBid: number;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Final sale confirmation dialog showing player photo, serial number, winning team,
 * final bid in gold coins, and the team's remaining balance after purchase.
 */
export default function ConfirmSoldModal({
  open,
  player,
  team,
  finalBid,
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmSoldModalProps) {
  if (!player || !team) return null;

  const remainingAfter = Math.max(0, team.remainingPurse - finalBid);

  return (
    <Modal
      open={open}
      onClose={() => !busy && onCancel()}
      title="Confirm Player Sale"
      subtitle="Review the final sale details before committing to the auction record"
      size="md"
    >
      <div className="space-y-5">
        {/* Player summary */}
        <div className="flex items-center gap-4 p-4 rounded-xl bg-bg-secondary/80 border border-white/10">
          <div className="w-16 h-20 rounded-xl bg-background border border-gold/30 flex items-center justify-center overflow-hidden flex-shrink-0">
            {player.imageUrl ? (
              <img
                src={player.imageUrl}
                alt={player.name}
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <User className="w-7 h-7 text-muted/40" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-gold text-base tabular-nums">
                #{String(player.serialNumber).padStart(3, '0')}
              </span>
              <Badge variant="gold">{player.playerRole}</Badge>
            </div>
            <h3 className="font-display text-2xl font-bold text-white truncate mt-0.5">
              {player.name}
            </h3>
            {player.place && <p className="text-xs text-muted">{player.place}</p>}
          </div>
        </div>

        {/* Winning team & points summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            className="p-4 rounded-xl bg-bg-secondary border-2 flex items-center gap-3"
            style={{ borderColor: team.primaryColor || '#F5B942' }}
          >
            <Avatar
              src={team.logoUrl}
              name={team.name}
              size="md"
              shape="rounded"
              color={team.primaryColor}
            />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-muted">Winning Team</p>
              <p className="font-display text-lg font-bold text-white truncate">{team.name}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-bg-secondary border border-gold/35 flex flex-col justify-center">
            <p className="text-[11px] uppercase tracking-wider text-muted">Final Bid</p>
            <p className="font-display text-2xl font-extrabold text-gold tabular-nums mt-0.5">
              <PointsValue amount={finalBid} coinClassName="w-5 h-5" showLabel />
            </p>
          </div>
        </div>

        {/* Remaining balance after purchase */}
        <div className="px-4 py-3 rounded-xl bg-background/80 border border-white/10 flex items-center justify-between gap-3 text-sm">
          <span className="text-muted">Remaining Team Balance After Purchase</span>
          <span className="font-display text-lg font-bold text-white tabular-nums">
            <PointsValue amount={remainingAfter} coinClassName="w-4 h-4" showLabel />
          </span>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
          <button type="button" onClick={onCancel} disabled={busy} className="btn-ghost">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-success text-background font-bold text-sm hover:bg-green-400 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-4 h-4" />
            {busy ? 'Confirming Sale…' : 'Confirm Sale'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

