import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Download, History, Phone, User, Users, X } from 'lucide-react';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import { PointsValue } from '@/components/ui/GoldCoin';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import Skeleton from '@/components/ui/Skeleton';
import { getErrorMessage } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { teamService } from '@/services';
import { cn } from '@/utils/cn';
import {
  SIGNING_CARD_HEIGHT,
  SIGNING_CARD_WIDTH,
  buildTeamSquadFilename,
  exportSigningStageToPngBlob,
  saveSigningCardPng,
} from '@/utils/signingCardExport';
import type { SquadPlayer, Team, TeamDetail } from '@/types';

interface TeamDetailModalProps {
  team: Team | null;
  onClose: () => void;
}

function PlayerSquadTile({
  player,
  exportMode = false,
}: {
  player: SquadPlayer;
  exportMode?: boolean;
}) {
  const isIcon = player.playerType === 'ICON' || Boolean(player.isIconPlayer);

  return (
    <article
      data-testid="squad-player-tile"
      className={cn(
        'rounded-2xl p-3 flex flex-col items-center text-center transition-all relative overflow-hidden',
        isIcon
          ? 'bg-gold/[0.10] border-2 border-gold shadow-[0_0_24px_rgba(245,185,66,0.2)]'
          : 'bg-bg-secondary/90 border border-white/10'
      )}
    >
      {/* Top badge */}
      <div className="w-full flex items-center justify-between gap-1 mb-2">
        <span className="font-display text-xs font-bold text-gold tabular-nums">
          #{String(player.serialNumber).padStart(3, '0')}
        </span>
        {isIcon ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold text-background uppercase tracking-wider">
            <Crown className="w-2.5 h-2.5" />
            ICON PLAYER
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-success/15 text-success border border-success/30 uppercase tracking-wider">
            AUCTION
          </span>
        )}
      </div>

      {/* Prominent player photo */}
      <div
        className={cn(
          'w-full rounded-xl bg-background border border-white/10 overflow-hidden flex items-center justify-center mb-2.5',
          exportMode ? 'h-48' : 'h-32 xl:h-36'
        )}
      >
        {player.imageUrl ? (
          <img
            src={player.imageUrl}
            alt={player.name}
            loading="eager"
            className="max-w-full max-h-full object-contain"
          />
        ) : (
          <User className="w-10 h-10 text-muted/35" />
        )}
      </div>

      {/* Player name, role & contact */}
      <h4 className="font-display text-base font-bold text-white leading-tight truncate w-full">
        {player.name}
      </h4>
      <p className="text-xs text-gold font-medium mt-0.5">{player.playerRole}</p>

      <p className="mt-1.5 inline-flex items-center justify-center gap-1 text-xs text-white/85 tabular-nums max-w-full truncate">
        <Phone className="w-3 h-3 text-gold/80 flex-shrink-0" aria-hidden="true" />
        <span className="truncate">{player.contactNumber || '—'}</span>
      </p>

      {!isIcon && player.soldPrice !== null && (
        <div className="mt-1.5 pt-1.5 border-t border-white/5 w-full flex items-center justify-center">
          <PointsValue
            amount={player.soldPrice}
            className="text-xs font-semibold text-success"
            coinClassName="w-3 h-3"
          />
        </div>
      )}
    </article>
  );
}

function SquadSixFiveGrid({
  players,
  exportMode = false,
}: {
  players: SquadPlayer[];
  exportMode?: boolean;
}) {
  const row1 = players.slice(0, 6);
  const row2 = players.slice(6, 11);

  return (
    <div className="space-y-3.5">
      {/* Row 1: 6 tiles */}
      <div
        data-testid="squad-row-1"
        className={cn(
          'gap-3.5',
          exportMode ? 'grid grid-cols-6' : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
        )}
      >
        {row1.map((player) => (
          <PlayerSquadTile key={player._id} player={player} exportMode={exportMode} />
        ))}
      </div>

      {/* Row 2: up to 5 tiles, centered beneath Row 1 with identical tile width */}
      {row2.length > 0 && (
        <div data-testid="squad-row-2" className="flex flex-wrap justify-center gap-3.5">
          {row2.map((player) => (
            <div
              key={player._id}
              className={cn(
                exportMode
                  ? 'w-[calc((100%-5*0.875rem)/6)]'
                  : 'w-[calc(50%-0.4375rem)] sm:w-[calc(33.333%-0.6rem)] lg:w-[calc((100%-5*0.875rem)/6)]'
              )}
            >
              <PlayerSquadTile player={player} exportMode={exportMode} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TeamDetailModal({ team, onClose }: TeamDetailModalProps) {
  const [detail, setDetail] = useState<TeamDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'squad' | 'history'>('squad');
  const [exporting, setExporting] = useState(false);
  const [renderExportStage, setRenderExportStage] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const exportStageRef = useRef<HTMLDivElement | null>(null);

  const fetchDetail = useCallback((id: string, silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    teamService
      .getById(id)
      .then((data) => setDetail(data))
      .catch((err) => {
        if (!silent) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!team) {
      setDetail(null);
      setExportFeedback(null);
      return;
    }
    setTab('squad');
    setExportFeedback(null);
    fetchDetail(team._id);

    // Automatically refresh squad & purse after sale, undo, or auction reset
    const socket = getSocket();
    const onTeamUpdated = () => fetchDetail(team._id, true);
    socket.on('auction:team-updated', onTeamUpdated);
    socket.on('auction:player-sold', onTeamUpdated);
    socket.on('auction:reset', onTeamUpdated);
    socket.on('auction:state', onTeamUpdated);
    return () => {
      socket.off('auction:team-updated', onTeamUpdated);
      socket.off('auction:player-sold', onTeamUpdated);
      socket.off('auction:reset', onTeamUpdated);
      socket.off('auction:state', onTeamUpdated);
    };
  }, [team, fetchDetail]);

  useEffect(() => {
    if (!team) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [team, onClose]);

  const active = detail ?? team;

  // Deduplicate and guarantee Icon Player is always first in Row 1
  const squadList = useMemo<SquadPlayer[]>(() => {
    const raw: SquadPlayer[] =
      detail?.squadPlayers ??
      (active?.iconPlayer ? [{ ...active.iconPlayer, playerType: 'ICON' as const }] : []);
    const seen = new Set<string>();
    const deduped: SquadPlayer[] = [];
    for (const p of raw) {
      if (seen.has(p._id)) continue;
      seen.add(p._id);
      deduped.push(p);
    }
    return deduped.sort((a, b) => {
      const aIcon = a.playerType === 'ICON' || Boolean(a.isIconPlayer) ? 0 : 1;
      const bIcon = b.playerType === 'ICON' || Boolean(b.isIconPlayer) ? 0 : 1;
      return aIcon - bIcon;
    });
  }, [detail?.squadPlayers, active?.iconPlayer]);

  const handleDownloadSquad = async () => {
    if (!active || exporting) return;
    setExporting(true);
    setExportFeedback(null);
    setRenderExportStage(true);

    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    try {
      const stageEl = exportStageRef.current;
      if (!stageEl) throw new Error('Squad export stage failed to initialize.');
      const blob = await exportSigningStageToPngBlob(stageEl);
      const filename = buildTeamSquadFilename(active.name);
      await saveSigningCardPng(blob, filename);
      setExportFeedback({
        type: 'success',
        message: `Downloaded ${filename} (1920×1080 PNG).`,
      });
    } catch (err) {
      setExportFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to export squad image.',
      });
    } finally {
      setRenderExportStage(false);
      setExporting(false);
    }
  };

  if (!team || !active) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${active.name} Team Squad`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-fade-in"
      />

      {/* ~90% Desktop Width Stadium-Premium Modal */}
      <div
        data-testid="team-squad-modal"
        className="relative z-10 w-[94vw] lg:w-[90vw] max-w-[1680px] max-h-[94vh] bg-bg-card border-2 border-gold/30 rounded-3xl shadow-[0_0_70px_rgba(0,0,0,0.7)] flex flex-col overflow-hidden animate-slide-up"
      >
        <div
          className="h-1.5 w-full flex-shrink-0"
          style={{ backgroundColor: active.primaryColor }}
          aria-hidden="true"
        />

        {/* Modal Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-bg-secondary/90 flex-shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar
              src={active.logoUrl}
              name={active.name}
              size="lg"
              shape="rounded"
              color={active.primaryColor}
              eager
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-wide truncate">
                  {active.name}
                </h2>
                <Badge variant="gold">TEAM SQUAD</Badge>
                <span className="px-3 py-0.5 rounded-full bg-gold/15 border border-gold/40 font-display text-sm font-bold text-gold tabular-nums">
                  {squadList.length}/{active.maxSquadSize} PLAYERS
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted mt-1">
                <span className="inline-flex items-center gap-1.5">
                  Remaining Points:{' '}
                  <PointsValue
                    amount={active.remainingPurse}
                    className="text-gold font-bold"
                    coinClassName="w-3.5 h-3.5"
                  />
                </span>
                <span>Purchased: {active.purchasedPlayersCount}</span>
                <span>Available Slots: {active.availableSlots}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="inline-flex gap-1 p-1 rounded-lg bg-background/80 border border-white/10">
              <button
                type="button"
                onClick={() => setTab('squad')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors',
                  tab === 'squad' ? 'bg-gold text-background' : 'text-muted hover:text-white'
                )}
              >
                <Users className="w-3.5 h-3.5" />
                Squad ({squadList.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('history')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors',
                  tab === 'history' ? 'bg-gold text-background' : 'text-muted hover:text-white'
                )}
              >
                <History className="w-3.5 h-3.5" />
                History ({detail?.spendingHistory.length ?? 0})
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleDownloadSquad()}
              disabled={exporting || loading || squadList.length === 0}
              className="btn-primary"
            >
              <Download className="w-4 h-4" />
              {exporting ? 'Exporting…' : 'Download Squad'}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-xl text-muted hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {exportFeedback && (
          <div
            role="status"
            className={cn(
              'px-6 py-2 text-xs font-medium border-b flex-shrink-0',
              exportFeedback.type === 'success'
                ? 'bg-success/10 border-success/30 text-success'
                : 'bg-danger/10 border-danger/30 text-danger'
            )}
          >
            {exportFeedback.message}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 min-h-0">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-56 rounded-2xl" />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => fetchDetail(active._id)} />
          ) : tab === 'squad' ? (
            squadList.length > 0 ? (
              <SquadSixFiveGrid players={squadList} />
            ) : (
              <EmptyState
                icon={Users}
                title="No players in squad yet"
                description="Assign an Icon Player or acquire players during the live auction to build this squad."
              />
            )
          ) : detail && detail.spendingHistory.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/5 bg-white/[0.02] text-left text-[11px] uppercase tracking-wider text-muted">
                    <th className="px-4 py-2.5">Player</th>
                    <th className="px-4 py-2.5">Spent</th>
                    <th className="px-4 py-2.5">Cumulative</th>
                    <th className="px-4 py-2.5">Remaining</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {detail.spendingHistory.map((item) => (
                    <tr key={item.playerId} className="bg-bg-secondary/30">
                      <td className="px-4 py-2.5">
                        <p className="text-white font-medium">
                          #{String(item.serialNumber).padStart(3, '0')} {item.playerName}
                        </p>
                        <p className="text-xs text-muted">{item.playerRole}</p>
                      </td>
                      <td className="px-4 py-2.5 text-danger font-semibold tabular-nums">
                        -<PointsValue amount={item.amount} coinClassName="w-3.5 h-3.5" />
                      </td>
                      <td className="px-4 py-2.5 text-muted tabular-nums">
                        <PointsValue amount={item.cumulativeSpent} coinClassName="w-3.5 h-3.5" />
                      </td>
                      <td className="px-4 py-2.5 text-gold font-semibold tabular-nums">
                        <PointsValue amount={item.remainingAfter} coinClassName="w-3.5 h-3.5" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={History}
              title="No spending history yet"
              description="Every winning bid for this team will be logged here with running points totals."
            />
          )}
        </div>
      </div>

      {/* Off-screen 1920x1080 Squad Export Stage (ONLY squad modal content, no dashboard/backdrop) */}
      {renderExportStage && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-10000px',
            top: 0,
            width: `${SIGNING_CARD_WIDTH}px`,
            height: `${SIGNING_CARD_HEIGHT}px`,
            pointerEvents: 'none',
            overflow: 'hidden',
            zIndex: -1,
          }}
        >
          <div
            ref={exportStageRef}
            style={{ width: `${SIGNING_CARD_WIDTH}px`, height: `${SIGNING_CARD_HEIGHT}px` }}
            className="bg-bg-card text-white flex flex-col overflow-hidden border-2 border-gold/30"
          >
            <div
              className="h-2 w-full flex-shrink-0"
              style={{ backgroundColor: active.primaryColor }}
            />

            <header className="flex items-center justify-between gap-6 px-10 py-6 border-b border-white/10 bg-bg-secondary flex-shrink-0">
              <div className="flex items-center gap-5 min-w-0">
                <Avatar
                  src={active.logoUrl}
                  name={active.name}
                  size="lg"
                  shape="rounded"
                  color={active.primaryColor}
                  eager
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <h2 className="font-display text-4xl font-extrabold text-white tracking-wide truncate">
                      {active.name}
                    </h2>
                    <Badge variant="gold">TEAM SQUAD</Badge>
                    <span className="px-4 py-1 rounded-full bg-gold/15 border border-gold/40 font-display text-base font-bold text-gold tabular-nums">
                      {squadList.length}/{active.maxSquadSize} PLAYERS
                    </span>
                  </div>
                  <p className="text-sm text-muted mt-1 inline-flex items-center gap-4">
                    <span>SCC PREMIER LEAGUE · ADMIN SQUAD ROSTER (PRIVATE)</span>
                    <span className="inline-flex items-center gap-1.5 text-gold font-semibold">
                      Remaining: <PointsValue amount={active.remainingPurse} coinClassName="w-4 h-4" showLabel />
                    </span>
                  </p>
                </div>
              </div>
            </header>

            <div className="flex-1 min-h-0 px-10 py-7 flex flex-col justify-center bg-[#0B1322]">
              <SquadSixFiveGrid players={squadList} exportMode />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
