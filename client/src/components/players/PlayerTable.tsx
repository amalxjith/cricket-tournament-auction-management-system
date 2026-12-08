import { Crown, Eye, Pencil, Phone, Trash2 } from 'lucide-react';
import type { Player } from '@/types';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import { PointsValue } from '@/components/ui/GoldCoin';
import Skeleton from '@/components/ui/Skeleton';
import PlayerStatusBadge from './PlayerStatusBadge';

interface PlayerTableProps {
  players: Player[];
  auctionStarted?: boolean;
  onViewDetails?: (player: Player) => void;
  onEdit?: (player: Player) => void;
  onDelete?: (player: Player) => void;
  onMakeIcon?: (player: Player) => void;
}

const HEADERS = [
  'Serial Number',
  'Player Photo',
  'Player Name',
  'Player Role',
  'Place',
  'Current Playing Team',
  'Auction Status',
  'Actions',
];

export default function PlayerTable({
  players,
  auctionStarted = false,
  onViewDetails,
  onEdit,
  onDelete,
  onMakeIcon,
}: PlayerTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/5 bg-white/[0.02]">
            {HEADERS.map((col, idx) => (
              <th
                key={col}
                scope="col"
                className={`px-4 py-3 text-[11px] font-semibold text-muted uppercase tracking-wider whitespace-nowrap ${
                  idx === HEADERS.length - 1 ? 'text-right' : 'text-left'
                }`}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {players.map((player) => {
            const canDelete = !player.isIconPlayer && player.status !== 'sold' && !player.team;
            const canAssignIcon = !auctionStarted && player.status !== 'sold';
            return (
              <tr
                key={player._id}
                className="border-b border-white/5 last:border-0 hover:bg-white/[0.03] transition-colors"
              >
                {/* 1. Serial Number */}
                <td className="px-4 py-3 font-display font-bold text-gold tabular-nums whitespace-nowrap">
                  #{String(player.serialNumber).padStart(3, '0')}
                </td>

                {/* 2. Player Photo */}
                <td className="px-4 py-3">
                  {player.imageUrl ? (
                    <button
                      type="button"
                      onClick={() => onViewDetails?.(player)}
                      title="View player details & photo"
                      className="group relative w-11 h-11 rounded-lg bg-background border border-white/10 overflow-hidden flex items-center justify-center hover:border-gold/50 transition-colors"
                    >
                      <img
                        src={player.imageUrl}
                        alt={player.name}
                        loading="lazy"
                        className="max-w-full max-h-full object-contain"
                      />
                      <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Eye className="w-3.5 h-3.5 text-gold" />
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onViewDetails?.(player)}
                      title="View player details"
                      className="rounded-full focus:outline-none focus:ring-2 focus:ring-gold/50"
                    >
                      <Avatar src={null} name={player.name} size="sm" />
                    </button>
                  )}
                </td>

                {/* 3. Player Name */}
                <td className="px-4 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onViewDetails?.(player)}
                    className="text-left group"
                  >
                    <p className="text-white font-medium group-hover:text-gold transition-colors">
                      {player.name}
                    </p>
                    {(player.battingStyle || player.bowlingStyle) && (
                      <p className="text-[11px] text-muted">
                        {[player.battingStyle, player.bowlingStyle]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                    {player.contactNumber && (
                      <p className="text-[11px] text-gold/80 inline-flex items-center gap-1 mt-0.5 tabular-nums">
                        <Phone className="w-2.5 h-2.5" />
                        {player.contactNumber}
                      </p>
                    )}
                  </button>
                </td>

                {/* 4. Player Role */}
                <td className="px-4 py-3 whitespace-nowrap">
                  <Badge variant="gold">{player.playerRole}</Badge>
                </td>

                {/* 5. Place */}
                <td className="px-4 py-3 text-muted whitespace-nowrap">
                  {player.place || '—'}
                </td>

                {/* 6. Current Playing Team */}
                <td className="px-4 py-3 text-white/90 whitespace-nowrap">
                  {player.currentPlayingTeam || '—'}
                </td>

                {/* 7. Auction Status */}
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <PlayerStatusBadge
                      status={player.status}
                      isIconPlayer={player.isIconPlayer}
                    />
                    {player.isIconPlayer && player.assignedTeam && (
                      <span className="text-xs text-gold font-medium">
                        {player.assignedTeam.shortName}
                      </span>
                    )}
                    {!player.isIconPlayer && player.status === 'sold' && player.soldPrice !== null && (
                      <span className="text-xs text-muted tabular-nums inline-flex items-center gap-1">
                        <PointsValue amount={player.soldPrice} coinClassName="w-3 h-3" />
                        {player.team && <> · {player.team.shortName}</>}
                      </span>
                    )}
                  </div>
                </td>

                {/* 8. Actions */}
                <td className="px-4 py-3 whitespace-nowrap text-right">
                  <div className="inline-flex items-center gap-1">
                    {onMakeIcon && (
                      <button
                        type="button"
                        onClick={() => canAssignIcon && onMakeIcon(player)}
                        disabled={!canAssignIcon}
                        title={
                          auctionStarted
                            ? 'Icon assignments are locked after auction starts'
                            : player.status === 'sold'
                            ? 'Sold players cannot be assigned as Icon Players'
                            : player.isIconPlayer
                            ? 'Change or remove Icon Player team'
                            : 'Make Icon Player'
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium border border-gold/30 text-gold hover:bg-gold/15 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent mr-1"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        {player.isIconPlayer ? 'Icon Team' : 'Make Icon Player'}
                      </button>
                    )}
                    {onViewDetails && (
                      <button
                        type="button"
                        onClick={() => onViewDetails(player)}
                        title="View player details & statistics"
                        aria-label={`View details for ${player.name}`}
                        className="p-1.5 rounded-lg text-muted hover:text-gold hover:bg-white/5 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    )}
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(player)}
                        title="Edit player"
                        aria-label={`Edit ${player.name}`}
                        className="p-1.5 rounded-lg text-muted hover:text-white hover:bg-white/5 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => canDelete && onDelete(player)}
                        disabled={!canDelete}
                        title={
                          player.isIconPlayer
                            ? 'Icon players cannot be deleted'
                            : canDelete
                            ? 'Delete player'
                            : 'Sold players cannot be deleted'
                        }
                        aria-label={`Delete ${player.name}`}
                        className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-muted"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function PlayerTableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="overflow-x-auto" aria-busy="true" aria-label="Loading players">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/5 bg-white/[0.02]">
            {HEADERS.map((col, idx) => (
              <th
                key={col}
                scope="col"
                className={`px-4 py-3 text-[11px] font-semibold text-muted uppercase tracking-wider ${
                  idx === HEADERS.length - 1 ? 'text-right' : 'text-left'
                }`}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, i) => (
            <tr key={i} className="border-b border-white/5 last:border-0">
              <td className="px-4 py-3"><Skeleton className="h-4 w-10" /></td>
              <td className="px-4 py-3"><Skeleton className="w-10 h-10 rounded-lg" /></td>
              <td className="px-4 py-3"><Skeleton className="h-4 w-32" /></td>
              <td className="px-4 py-3"><Skeleton className="h-5 w-20 rounded-full" /></td>
              <td className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
              <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
              <td className="px-4 py-3"><Skeleton className="h-5 w-16 rounded-full" /></td>
              <td className="px-4 py-3"><Skeleton className="h-4 w-16 ml-auto" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
