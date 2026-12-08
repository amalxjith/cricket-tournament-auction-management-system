import { BarChart3, MapPin, Phone, Shield, User } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Badge from '@/components/ui/Badge';
import { PointsValue } from '@/components/ui/GoldCoin';
import PlayerStatusBadge from './PlayerStatusBadge';
import type { Player } from '@/types';

interface PlayerDetailModalProps {
  player: Player | null;
  onClose: () => void;
}

function StatTile({ label, value }: { label: string; value: string | number | null | undefined }) {
  const display =
    value !== null && value !== undefined && String(value).trim() !== ''
      ? String(value)
      : '—';

  return (
    <div className="rounded-xl bg-bg-secondary/80 border border-white/5 px-4 py-3 flex flex-col justify-between">
      <span className="text-[11px] uppercase tracking-wider text-muted">{label}</span>
      <span className="font-display text-2xl font-bold text-white tabular-nums mt-1">
        {display}
      </span>
    </div>
  );
}

/**
 * Full player details view:
 * - Preserves original player photo aspect ratio (object-contain)
 * - Displays all profile fields (Serial Number, Player Role, Batting/Bowling Styles, Place, Current Playing Team)
 * - Displays separate Player Statistics in clean statistical cards
 */
export default function PlayerDetailModal({ player, onClose }: PlayerDetailModalProps) {
  const stats = player?.statistics;
  const hasAnyStat = Boolean(
    stats &&
      Object.values(stats).some((v) => v !== null && v !== undefined && String(v).trim() !== '')
  );

  return (
    <Modal
      open={Boolean(player)}
      onClose={onClose}
      title={player ? `#${String(player.serialNumber).padStart(3, '0')} ${player.name}` : ''}
      subtitle={player ? `${player.playerRole}` : undefined}
      size="xl"
    >
      {player && (
        <div className="space-y-6">
          {/* Profile header + photo */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl bg-background border border-white/10 p-3 flex items-center justify-center min-h-[240px]">
              {player.imageUrl ? (
                <img
                  src={player.imageUrl}
                  alt={player.name}
                  className="max-w-full max-h-64 object-contain rounded-lg"
                />
              ) : (
                <div className="text-center text-muted space-y-2 py-6">
                  <User className="w-10 h-10 mx-auto text-muted/40" />
                  <p className="text-xs">No player photo uploaded</p>
                </div>
              )}
            </div>

            <div className="md:col-span-2 flex flex-col justify-between space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="gold">{player.playerRole}</Badge>
                <PlayerStatusBadge status={player.status} isIconPlayer={player.isIconPlayer} />
                {player.isIconPlayer && player.assignedTeam && (
                  <Badge variant="gold">Icon Player · {player.assignedTeam.name}</Badge>
                )}
                {!player.isIconPlayer && player.status === 'sold' && player.team && (
                  <Badge variant="success">
                    <span className="inline-flex items-center gap-1.5">
                      <span>Sold to {player.team.name}</span>
                      {player.soldPrice !== null && (
                        <>
                          <span>·</span>
                          <PointsValue amount={player.soldPrice} coinClassName="w-3 h-3" />
                        </>
                      )}
                    </span>
                  </Badge>
                )}
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-bg-secondary/60 border border-white/5 p-4">
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-muted">Serial Number</dt>
                  <dd className="font-display text-lg font-bold text-gold tabular-nums mt-0.5">
                    #{String(player.serialNumber).padStart(3, '0')}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-muted">Player Role</dt>
                  <dd className="text-white font-medium mt-0.5">{player.playerRole}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-muted">Batting Style</dt>
                  <dd className="text-white font-medium mt-0.5">{player.battingStyle || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-muted">Bowling Style</dt>
                  <dd className="text-white font-medium mt-0.5">{player.bowlingStyle || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-muted flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-gold/70" />
                    Place
                  </dt>
                  <dd className="text-white font-medium mt-0.5">{player.place || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-muted flex items-center gap-1">
                    <Shield className="w-3 h-3 text-gold/70" />
                    Current Playing Team
                  </dt>
                  <dd className="text-white font-medium mt-0.5">
                    {player.currentPlayingTeam || '—'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] uppercase tracking-wider text-muted flex items-center gap-1">
                    <Phone className="w-3 h-3 text-gold/70" />
                    Contact Number
                  </dt>
                  <dd className="text-white font-medium tabular-nums mt-0.5">
                    {player.contactNumber || '—'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Separate Player Statistics Cards */}
          <section className="rounded-xl bg-background/60 border border-gold/15 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gold/10 border border-gold/25 flex items-center justify-center">
                  <BarChart3 className="w-4 h-4 text-gold" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white tracking-wide">
                    Player Statistics
                  </h3>
                  <p className="text-xs text-muted">
                    Career performance statistics (independent of auction status)
                  </p>
                </div>
              </div>
              {!hasAnyStat && <Badge variant="muted">No stats recorded</Badge>}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatTile label="Matches played" value={stats?.matchesPlayed} />
              <StatTile label="Total runs" value={stats?.totalRuns} />
              <StatTile label="Highest score" value={stats?.highestScore} />
              <StatTile label="Batting average" value={stats?.battingAverage} />
              <StatTile label="Batting strike rate" value={stats?.battingStrikeRate} />
              <StatTile label="Total wickets" value={stats?.totalWickets} />
              <StatTile label="Best bowling figures" value={stats?.bestBowlingFigures} />
              <StatTile label="Bowling economy" value={stats?.bowlingEconomy} />
            </div>
          </section>
        </div>
      )}
    </Modal>
  );
}
