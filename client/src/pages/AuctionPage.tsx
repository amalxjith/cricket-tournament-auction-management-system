import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Crown,
  Gavel,
  HeartHandshake,
  MapPin,
  Monitor,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Search,
  Shield,
  Square,
  User,
  Users,
  Wallet,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import StatCard, { StatCardSkeleton } from '@/components/ui/StatCard';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import ErrorState from '@/components/ui/ErrorState';
import { GoldCoin, PointsValue } from '@/components/ui/GoldCoin';
import AdminLoginModal from '@/components/auction/AdminLoginModal';
import ConfirmActionModal from '@/components/auction/ConfirmActionModal';
import ConfirmSoldModal from '@/components/auction/ConfirmSoldModal';
import ResetAuctionModal from '@/components/auction/ResetAuctionModal';
import SigningCardExporter from '@/components/auction/SigningCardExporter';
import { useAuctionState } from '@/hooks/useAuctionState';
import { getErrorMessage, isUnauthorizedError } from '@/lib/api';
import { auctionService } from '@/services';
import { formatCurrency } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { AuctionSnapshot, Player, ProjectorDisplayMode } from '@/types';

type PendingConfirm = 'sold' | 'unsold' | 'undo' | 'end' | null;

export default function AuctionPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { state, setState, loading, error, connected, refresh } = useAuctionState('admin');

  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [finalBidInput, setFinalBidInput] = useState<string>('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [pendingPresentation, setPendingPresentation] = useState<ProjectorDisplayMode | null>(null);
  const [pendingSerialAction, setPendingSerialAction] = useState<
    { type: 'search'; serial: string } | { type: 'select'; serialNumber: number } | null
  >(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const [serialQuery, setSerialQuery] = useState('');
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<{
    player: Player;
    resolvedBasePrice: number;
  } | null>(null);

  useEffect(() => {
    const navState = location.state as { resetSuccess?: string } | null;
    if (navState?.resetSuccess) {
      setActionSuccess(navState.resetSuccess);
      setActionError(null);
      setSelectedTeamId('');
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const PRESENTATION_SUCCESS: Record<ProjectorDisplayMode, string> = {
    LOADING: 'Projector switched to Loading Screen. Auction state and records are preserved.',
    TEAM_SQUADS: 'Projector switched to All Teams Signed Players display.',
    THANK_YOU: 'Projector switched to Thank You Page. All auction records are preserved.',
    LIVE_AUCTION: 'Projector returned to Live Auction Display.',
  };

  const handleSetPresentation = async (mode: ProjectorDisplayMode) => {
    setBusyAction(`presentation-${mode}`);
    setActionError(null);
    setActionSuccess(null);
    try {
      const next = await auctionService.setPresentation(mode);
      setState(next);
      setActionSuccess(PRESENTATION_SUCCESS[mode]);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        setPendingPresentation(mode);
      } else {
        setActionError(getErrorMessage(err));
      }
    } finally {
      setBusyAction(null);
    }
  };

  const runAction = async (
    label: string,
    fn: () => Promise<AuctionSnapshot>,
    successMsg?: string
  ) => {
    setBusyAction(label);
    setActionError(null);
    setActionSuccess(null);
    try {
      const next = await fn();
      setState(next);
      if (successMsg) setActionSuccess(successMsg);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  useEffect(() => {
    setFinalBidInput('');
  }, [state?.currentPlayer?._id]);

  const effectiveBasePrice = useMemo(() => {
    if (!state) return 1_000;
    return state.basePrice > 0 ? state.basePrice : 1_000;
  }, [state]);

  const parsedFinalBid = useMemo(() => {
    const trimmed = finalBidInput.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }, [finalBidInput]);

  const selectedTeam = useMemo(
    () => state?.teams.find((t) => t._id === selectedTeamId) ?? null,
    [state, selectedTeamId]
  );

  const isLive = state?.status === 'live';
  const isPaused = state?.status === 'paused';
  const isBidding = isLive && state?.phase === 'bidding';
  const canStartAuction = state?.status === 'idle' || state?.status === 'completed';
  const canSelectPlayer =
    isLive &&
    (state?.phase === 'waiting' ||
      state?.phase === 'sold' ||
      state?.phase === 'unsold' ||
      state?.phase === 'player-selected');
  const canStartBidding = isLive && state?.phase === 'player-selected' && Boolean(state.currentPlayer);
  const canConfirmSold =
    isBidding && Boolean(state?.currentPlayer) && Boolean(selectedTeam) && parsedFinalBid !== null;
  const canMarkUnsold =
    isLive &&
    Boolean(state?.currentPlayer) &&
    (state?.phase === 'bidding' || state?.phase === 'player-selected');

  const performSerialSearch = async (rawSerial: string) => {
    const cleaned = rawSerial.trim().replace(/^#/, '');
    if (!cleaned) {
      setSearchError('Enter a player serial number to search.');
      setSearchResult(null);
      return;
    }
    if (!/^\d+$/.test(cleaned) || Number(cleaned) < 1) {
      setSearchError('Serial number must be a positive whole number (e.g. 12).');
      setSearchResult(null);
      return;
    }
    setSearchBusy(true);
    setSearchError(null);
    setSearchResult(null);
    try {
      const found = await auctionService.searchBySerial(cleaned);
      setSearchResult(found);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        setPendingSerialAction({ type: 'search', serial: cleaned });
      } else {
        setSearchError(getErrorMessage(err));
      }
    } finally {
      setSearchBusy(false);
    }
  };

  const handleSelectSearchedPlayer = async (serialNumber: number) => {
    setBusyAction('select-player');
    setActionError(null);
    setActionSuccess(null);
    try {
      const next = await auctionService.selectPlayer({ serialNumber });
      setState(next);
      setSelectedTeamId('');
      setSearchResult(null);
      setSerialQuery('');
      setSearchError(null);
      setActionSuccess(`#${String(serialNumber).padStart(3, '0')} brought to the auction stage.`);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        setPendingSerialAction({ type: 'select', serialNumber });
      } else {
        setActionError(getErrorMessage(err));
      }
    } finally {
      setBusyAction(null);
    }
  };

  const getTeamBidStats = (team: AuctionSnapshot['teams'][number]) => {
    const hasIcon = Boolean(team.iconPlayerId || team.iconPlayer);
    const maxAuctionSlots = Math.max(0, team.maxSquadSize - (hasIcon ? 1 : 0));
    const remainingSlots = Math.max(0, maxAuctionSlots - team.purchasedPlayersCount);
    const remainingAfter = Math.max(0, remainingSlots - 1);
    const requiredReserve =
      typeof team.requiredReserve === 'number' ? team.requiredReserve : remainingAfter * 1_000;
    const maxAllowedBid =
      typeof team.maxAllowedBid === 'number'
        ? team.maxAllowedBid
        : remainingSlots <= 0
        ? 0
        : Math.max(0, team.remainingPurse - requiredReserve);
    return { maxAuctionSlots, remainingSlots, remainingAfter, requiredReserve, maxAllowedBid };
  };

  const selectedTeamStats = selectedTeam ? getTeamBidStats(selectedTeam) : null;

  const finalBidValidationError = useMemo(() => {
    if (!isBidding || !finalBidInput.trim()) return null;
    if (parsedFinalBid === null) {
      return 'Enter a valid positive whole number of points.';
    }
    if (parsedFinalBid < effectiveBasePrice) {
      return `Final bid cannot be below the base price (${formatCurrency(effectiveBasePrice)} points).`;
    }
    if (selectedTeam && selectedTeamStats) {
      if (selectedTeamStats.remainingSlots <= 0) {
        return `${selectedTeam.name} has no remaining auction slots.`;
      }
      if (parsedFinalBid > selectedTeam.remainingPurse) {
        return `${selectedTeam.name} has insufficient points (Available: ${formatCurrency(selectedTeam.remainingPurse)} points).`;
      }
      if (parsedFinalBid > selectedTeamStats.maxAllowedBid) {
        return `${selectedTeam.name} must reserve ${formatCurrency(selectedTeamStats.requiredReserve)} points for its remaining player slots. Maximum permitted bid: ${formatCurrency(selectedTeamStats.maxAllowedBid)} points.`;
      }
    }
    return null;
  }, [isBidding, finalBidInput, parsedFinalBid, effectiveBasePrice, selectedTeam, selectedTeamStats]);

  const handleRequestConfirmSold = () => {
    setActionError(null);
    if (!selectedTeam || !selectedTeamStats) {
      setActionError('Please select a winning team from the 8 franchises below.');
      return;
    }
    if (parsedFinalBid === null) {
      setActionError('Please enter a valid positive whole number for Final Bid (Points).');
      return;
    }
    if (parsedFinalBid < effectiveBasePrice) {
      setActionError(
        `Final bid cannot be below the player's base price (${formatCurrency(effectiveBasePrice)} points).`
      );
      return;
    }
    if (selectedTeamStats.remainingSlots <= 0) {
      setActionError(`${selectedTeam.name} has no remaining auction slots.`);
      return;
    }
    if (parsedFinalBid > selectedTeam.remainingPurse) {
      setActionError(
        `${selectedTeam.name} has insufficient points (Available: ${formatCurrency(selectedTeam.remainingPurse)} points).`
      );
      return;
    }
    if (parsedFinalBid > selectedTeamStats.maxAllowedBid) {
      setActionError(
        `${selectedTeam.name} must reserve ${formatCurrency(selectedTeamStats.requiredReserve)} points for its remaining player slots. Maximum permitted bid: ${formatCurrency(selectedTeamStats.maxAllowedBid)} points.`
      );
      return;
    }
    setPendingConfirm('sold');
  };

  const handleConfirmModal = async () => {
    const kind = pendingConfirm;
    setPendingConfirm(null);
    if (kind === 'sold') {
      if (!selectedTeam || parsedFinalBid === null) return;
      await runAction(
        'sold',
        () => auctionService.confirmSold({ teamId: selectedTeam._id, finalBid: parsedFinalBid }),
        `SOLD! ${state?.currentPlayer?.name} acquired by ${selectedTeam.name} for ${formatCurrency(parsedFinalBid)} Points.`
      );
      setSelectedTeamId('');
      setFinalBidInput('');
    } else if (kind === 'unsold') {
      await runAction(
        'unsold',
        () => auctionService.markUnsold(),
        `${state?.currentPlayer?.name} marked UNSOLD.`
      );
      setSelectedTeamId('');
      setFinalBidInput('');
    } else if (kind === 'undo') {
      await runAction('undo', () => auctionService.undoLastSale(), 'Last sale undone and purse restored.');
    } else if (kind === 'end') {
      await runAction('end', () => auctionService.end(), 'Auction ended.');
      setSelectedTeamId('');
      setFinalBidInput('');
    }
  };

  const confirmCopy = useMemo(() => {
    if (pendingConfirm === 'sold') {
      return {
        title: 'Confirm Player Sale',
        description: `Sell #${state?.currentPlayer?.serialNumber} ${state?.currentPlayer?.name} to ${state?.highestBidder?.name} for ${formatCurrency(state?.currentBid ?? 0)} Points? This will deduct team points and generate the official signing poster.`,
        confirmLabel: 'Confirm SOLD',
        variant: 'primary' as const,
      };
    }
    if (pendingConfirm === 'unsold') {
      return {
        title: 'Mark Player UNSOLD',
        description: `Mark #${state?.currentPlayer?.serialNumber} ${state?.currentPlayer?.name} as UNSOLD? No team balance will be deducted.`,
        confirmLabel: 'Mark UNSOLD',
        variant: 'danger' as const,
      };
    }
    if (pendingConfirm === 'undo') {
      return {
        title: 'Undo Last Sale',
        description:
          'Revert the most recent completed sale, restore the winning team purse, and return the player to Pending status?',
        confirmLabel: 'Undo Last Sale',
        variant: 'danger' as const,
      };
    }
    return {
      title: 'End Auction',
      description:
        'Mark the auction as completed? You can still view all sales in Auction History.',
      confirmLabel: 'End Auction',
      variant: 'danger' as const,
    };
  }, [pendingConfirm, state]);

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fade-in">
      <PageHeader
        title="Live Auction Control"
        subtitle="Manage player bidding, team selection, and real-time projector broadcast"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border',
                connected
                  ? 'bg-success/10 border-success/30 text-success'
                  : 'bg-danger/10 border-danger/30 text-danger'
              )}
            >
              {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {connected ? 'Socket Connected' : 'Reconnecting…'}
            </span>
            <a
              href="/auction/display"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              <Monitor className="w-4 h-4" />
              Open Projector
            </a>
          </div>
        }
      />

      {error && <ErrorState message={error} onRetry={refresh} />}

      {actionError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm flex items-center justify-between gap-3"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs underline flex-shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-success/10 border border-success/30 text-success text-sm flex items-center justify-between gap-3"
        >
          <span>{actionSuccess}</span>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            className="text-xs underline flex-shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* A. Auction Overview (KPI cards) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {loading || !state ? (
          Array.from({ length: 8 }, (_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Total Players" value={state.stats.totalPlayers} icon={Users} />
            <StatCard label="Icon Players" value={state.stats.iconPlayers} icon={Crown} />
            <StatCard label="Auction Pool" value={state.stats.auctionablePlayers} icon={Gavel} />
            <StatCard label="Pending" value={state.stats.playersPending} icon={Clock} tone="muted" />
            <StatCard label="Sold" value={state.stats.playersSold} icon={CheckCircle2} tone="success" />
            <StatCard label="Unsold" value={state.stats.playersUnsold} icon={XCircle} tone="danger" />
            <StatCard label="Teams" value={state.stats.totalTeams} icon={Shield} />
            <StatCard
              label="Remaining Points"
              value={<PointsValue amount={state.stats.remainingPurse} coinClassName="w-5 h-5" />}
              icon={Wallet}
            />
          </>
        )}
      </section>

      {/* D. Search Player by Serial Number + Top Lifecycle Controls Bar */}
      {state && (
        <section className="card-sm space-y-4">
          {/* Compact & Prominent Serial Number Search */}
          <div className="flex flex-col lg:flex-row lg:items-end gap-3 pb-3.5 border-b border-white/5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void performSerialSearch(serialQuery);
              }}
              className="flex-1 max-w-md space-y-1.5"
            >
              <label
                htmlFor="auction-serial-search"
                className="block text-xs font-semibold uppercase tracking-wider text-gold"
              >
                Search Player by Serial Number
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auction-serial-search"
                    type="text"
                    inputMode="numeric"
                    value={serialQuery}
                    onChange={(e) => {
                      setSerialQuery(e.target.value);
                      if (searchError) setSearchError(null);
                    }}
                    placeholder="Enter player serial number..."
                    className="input pl-9 pr-8"
                  />
                  {serialQuery && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => {
                        setSerialQuery('');
                        setSearchError(null);
                        setSearchResult(null);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={searchBusy || Boolean(busyAction)}
                  className="btn-secondary flex-shrink-0"
                >
                  <Search className="w-4 h-4" />
                  {searchBusy ? 'Searching…' : 'Search'}
                </button>
              </div>
            </form>

            {searchError && (
              <div
                role="alert"
                className="flex-1 px-3.5 py-2 rounded-lg bg-danger/10 border border-danger/30 text-danger text-xs font-medium"
              >
                {searchError}
              </div>
            )}

            {searchResult && (
              <div className="flex-1 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-2.5 rounded-xl bg-bg-secondary border border-gold/40 animate-fade-in">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-14 rounded-lg bg-background border border-white/10 overflow-hidden flex items-center justify-center flex-shrink-0">
                    {searchResult.player.imageUrl ? (
                      <img
                        src={searchResult.player.imageUrl}
                        alt={searchResult.player.name}
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <User className="w-5 h-5 text-muted/50" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-gold text-sm tabular-nums">
                        #{String(searchResult.player.serialNumber).padStart(3, '0')}
                      </span>
                      <Badge variant="gold">{searchResult.player.playerRole}</Badge>
                    </div>
                    <p className="font-display font-bold text-white text-base truncate">
                      {searchResult.player.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                      <span>{searchResult.player.place || 'Place N/A'}</span>
                      <span className="inline-flex items-center gap-1 text-gold font-semibold">
                        Base: <PointsValue amount={searchResult.resolvedBasePrice} coinClassName="w-3 h-3" showLabel />
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSelectSearchedPlayer(searchResult.player.serialNumber)}
                  disabled={!canSelectPlayer || Boolean(busyAction)}
                  title={
                    !isLive
                      ? 'Start or resume the auction first'
                      : isBidding && (state.bidCount ?? 0) > 0
                      ? 'Confirm SOLD or mark UNSOLD before selecting another player'
                      : 'Select Player for Auction'
                  }
                  className="btn-primary flex-shrink-0"
                >
                  Select Player for Auction
                </button>
              </div>
            )}
          </div>

          {/* Lifecycle & Projector Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {canStartAuction && (
              <button
                type="button"
                onClick={() => runAction('start', auctionService.start, 'Auction is now LIVE!')}
                disabled={Boolean(busyAction)}
                className="btn-primary"
              >
                <Play className="w-4 h-4" />
                Start Auction
              </button>
            )}

          <button
            type="button"
            onClick={() => runAction('start-bid', auctionService.startBidding, 'Bidding is now OPEN!')}
            disabled={!canStartBidding || Boolean(busyAction)}
            className="btn-secondary"
          >
            <Gavel className="w-4 h-4" />
            Start Bidding
          </button>

          {isLive && (
            <button
              type="button"
              onClick={() => runAction('pause', auctionService.pause, 'Auction paused.')}
              disabled={Boolean(busyAction)}
              className="btn-secondary"
            >
              <Pause className="w-4 h-4" />
              Pause Auction
            </button>
          )}

          {isPaused && (
            <button
              type="button"
              onClick={() => runAction('resume', auctionService.resume, 'Auction resumed.')}
              disabled={Boolean(busyAction)}
              className="btn-primary"
            >
              <Play className="w-4 h-4" />
              Resume Auction
            </button>
          )}

          <button
            type="button"
            onClick={() => setPendingConfirm('undo')}
            disabled={!state.canUndoLastSale || Boolean(busyAction)}
            className="btn-ghost border border-white/10"
          >
            <RotateCcw className="w-4 h-4" />
            Undo Last Sale
          </button>

          <button
            type="button"
            onClick={() => handleSetPresentation('LOADING')}
            disabled={Boolean(busyAction)}
            aria-pressed={state.presentation?.state === 'LOADING'}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm border transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed',
              state.presentation?.mode === 'LOADING'
                ? 'bg-sky-500/25 border-sky-400 text-white ring-2 ring-sky-400/40'
                : 'bg-sky-500/10 border-sky-400/35 text-sky-300 hover:bg-sky-500/20'
            )}
          >
            <Monitor className="w-4 h-4" />
            Show Loading Screen
          </button>

          <button
            type="button"
            onClick={() => handleSetPresentation('TEAM_SQUADS')}
            disabled={Boolean(busyAction)}
            aria-pressed={state.presentation?.state === 'TEAM_SQUADS'}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm border transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed',
              state.presentation?.mode === 'TEAM_SQUADS'
                ? 'bg-emerald-500/25 border-emerald-400 text-white ring-2 ring-emerald-400/40'
                : 'bg-emerald-500/10 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/20'
            )}
          >
            <Users className="w-4 h-4" />
            Show Team Squads
          </button>

          <button
            type="button"
            onClick={() => handleSetPresentation('THANK_YOU')}
            disabled={Boolean(busyAction)}
            aria-pressed={state.presentation?.state === 'THANK_YOU'}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm border transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed',
              state.presentation?.mode === 'THANK_YOU'
                ? 'bg-gold/25 border-gold text-gold-light ring-2 ring-gold/40'
                : 'bg-gold/10 border-gold/40 text-gold hover:bg-gold/20'
            )}
          >
            <HeartHandshake className="w-4 h-4" />
            Show Thank You Page
          </button>

          {state.presentation?.mode !== 'LIVE_AUCTION' && state.status !== 'idle' && (
            <button
              type="button"
              onClick={() => handleSetPresentation('LIVE_AUCTION')}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm border border-success/40 bg-success/15 text-success hover:bg-success/25 transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Radio className="w-4 h-4" />
              Show Live Auction
            </button>
          )}

          {(isLive || isPaused) && (
            <button
              type="button"
              onClick={() => setPendingConfirm('end')}
              disabled={Boolean(busyAction)}
              className="btn-danger ml-auto"
            >
              <Square className="w-4 h-4" />
              End Auction
            </button>
          )}

          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            disabled={Boolean(busyAction)}
            className={cn(
              'btn-danger border border-red-400/30',
              !(isLive || isPaused) && 'ml-auto'
            )}
          >
            <RotateCcw className="w-4 h-4" />
            Reset Auction
          </button>
          </div>
        </section>
      )}

      {state && state.presentation?.mode !== 'LIVE_AUCTION' && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-bg-card border border-gold/30 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm">
            {state.presentation?.mode === 'THANK_YOU' ? (
              <HeartHandshake className="w-4 h-4 text-gold flex-shrink-0" />
            ) : state.presentation?.mode === 'TEAM_SQUADS' ? (
              <Users className="w-4 h-4 text-emerald-300 flex-shrink-0" />
            ) : (
              <Monitor className="w-4 h-4 text-sky-300 flex-shrink-0" />
            )}
            <span className="text-white font-medium">
              Projector is currently showing:{' '}
              <span className="text-gold font-semibold">
                {state.presentation?.mode === 'THANK_YOU'
                  ? 'Thank You Page'
                  : state.presentation?.mode === 'TEAM_SQUADS'
                  ? 'All Team Squads'
                  : 'Loading Screen'}
              </span>
            </span>
            <span className="text-xs text-muted">
              (All auction state, team points, and history remain preserved.)
            </span>
          </div>
          {state.status !== 'idle' && (
            <button
              type="button"
              onClick={() => handleSetPresentation('LIVE_AUCTION')}
              disabled={Boolean(busyAction)}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <Radio className="w-3.5 h-3.5" />
              Return to Live Auction Display
            </button>
          )}
        </div>
      )}

      {/* B. Current Player Panel + Bidding Controls */}
      {state && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Current Player Card */}
          <section className="xl:col-span-7 card space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/5">
              <h2 className="section-title">Current Player On Stage</h2>
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    state.status === 'live'
                      ? 'success'
                      : state.status === 'paused'
                      ? 'gold'
                      : 'muted'
                  }
                >
                  {state.status.toUpperCase()}
                </Badge>
                <Badge variant="gold">{state.phase.toUpperCase()}</Badge>
              </div>
            </div>

            {state.phase === 'sold' && state.lastAnnouncement?.type === 'sold' ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-success/10 border border-success/30 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-success font-bold">
                      SOLD ANNOUNCEMENT ACTIVE ON PROJECTOR
                    </p>
                    <p className="font-display text-2xl font-bold text-white mt-0.5">
                      #{state.lastAnnouncement.serialNumber} {state.lastAnnouncement.playerName} →{' '}
                      <span className="text-gold">{state.lastAnnouncement.teamName}</span>
                    </p>
                  </div>
                  <p className="font-display text-3xl font-extrabold text-gold tabular-nums">
                    <PointsValue amount={state.lastAnnouncement.finalPrice ?? 0} coinClassName="w-6 h-6" />
                  </p>
                </div>
                {state.lastAnnouncement.posterUrl && (
                  <img
                    src={state.lastAnnouncement.posterUrl}
                    alt="Generated signing poster"
                    className="w-full max-h-72 object-contain rounded-xl border border-gold/25 bg-background"
                  />
                )}
                <SigningCardExporter
                  announcement={state.lastAnnouncement}
                  tournamentName={state.settings.tournamentName}
                  logoUrl={state.settings.logoUrl}
                  backgroundUrl={state.settings.projectorBackgroundUrl}
                />
              </div>
            ) : state.phase === 'unsold' && state.lastAnnouncement?.type === 'unsold' ? (
              <div className="p-5 rounded-xl bg-danger/10 border border-danger/30 space-y-1">
                <p className="text-xs uppercase tracking-widest text-danger font-bold">
                  UNSOLD ANNOUNCEMENT ACTIVE ON PROJECTOR
                </p>
                <p className="font-display text-2xl font-bold text-white">
                  #{state.lastAnnouncement.serialNumber} {state.lastAnnouncement.playerName}
                </p>
                <p className="text-xs text-muted">
                  Search a player by Serial Number above to continue the auction.
                </p>
              </div>
            ) : !state.currentPlayer ? (
              <div className="py-12 text-center text-muted space-y-2">
                <Gavel className="w-10 h-10 mx-auto text-gold/40" />
                <p className="text-white font-medium">
                  {state.status === 'idle'
                    ? 'Auction has not started yet'
                    : 'No player currently on stage'}
                </p>
                <p className="text-xs">
                  {state.status === 'idle'
                    ? 'The projector is showing the SCC Premier League loading screen. Click "Start Auction" to begin.'
                    : 'Search a player by Serial Number above and click "Select Player for Auction".'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-4 rounded-xl bg-background border border-white/10 p-2.5 flex items-center justify-center min-h-[210px]">
                  {state.currentPlayer.imageUrl ? (
                    <img
                      src={state.currentPlayer.imageUrl}
                      alt={state.currentPlayer.name}
                      className="max-h-56 w-full object-contain rounded-lg"
                    />
                  ) : (
                    <User className="w-12 h-12 text-muted/40" />
                  )}
                </div>

                <div className="md:col-span-8 space-y-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xl font-bold text-gold tabular-nums">
                        #{String(state.currentPlayer.serialNumber).padStart(3, '0')}
                      </span>
                      <Badge variant="gold">{state.currentPlayer.playerRole}</Badge>
                    </div>
                    <h3 className="font-display text-3xl font-bold text-white mt-1">
                      {state.currentPlayer.name}
                    </h3>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 text-sm rounded-xl bg-bg-secondary/70 border border-white/5 p-3.5">
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-muted">Batting Style</dt>
                      <dd className="text-white font-medium">{state.currentPlayer.battingStyle || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-muted">Bowling Style</dt>
                      <dd className="text-white font-medium">{state.currentPlayer.bowlingStyle || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-muted flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gold" /> Place
                      </dt>
                      <dd className="text-white font-medium">{state.currentPlayer.place || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-muted flex items-center gap-1">
                        <Shield className="w-3 h-3 text-gold" /> Current Playing Team
                      </dt>
                      <dd className="text-white font-medium">
                        {state.currentPlayer.currentPlayingTeam || '—'}
                      </dd>
                    </div>
                    <div className="col-span-2 pt-2 border-t border-white/5 flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wider text-muted">Base Points</span>
                      <span className="font-display text-xl font-bold text-gold tabular-nums">
                        <PointsValue amount={state.basePrice} coinClassName="w-4 h-4" />
                      </span>
                    </div>
                  </dl>
                </div>
              </div>
            )}
          </section>

          {/* Manual Final Bid Entry Desk */}
          <section className="xl:col-span-5 card flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <h2 className="section-title pb-3 border-b border-white/5">Final Sale Desk</h2>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-bg-secondary border border-gold/25 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-muted">
                    {selectedTeam ? `${selectedTeam.shortName} Balance` : 'Base Price'}
                  </p>
                  <p className="font-display text-2xl font-extrabold text-white tabular-nums mt-1">
                    <PointsValue
                      amount={selectedTeam ? selectedTeam.remainingPurse : effectiveBasePrice}
                      coinClassName="w-5 h-5"
                    />
                  </p>
                </div>

                <div className="rounded-xl bg-bg-secondary border border-white/10 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-muted">
                    {selectedTeam ? 'Max Permitted Bid' : 'Winning Team'}
                  </p>
                  {selectedTeam && selectedTeamStats ? (
                    <p className="font-display text-2xl font-extrabold text-gold tabular-nums mt-1">
                      <PointsValue amount={selectedTeamStats.maxAllowedBid} coinClassName="w-5 h-5" />
                    </p>
                  ) : (
                    <p className="font-display text-lg font-bold text-muted mt-1.5">
                      Select team below
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-background/70 border border-white/5 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">Selected Winning Team</span>
                  <span className="text-white font-semibold">
                    {selectedTeam ? `${selectedTeam.name} (${selectedTeam.shortName})` : 'Click a team below'}
                  </span>
                </div>

                <div>
                  <label htmlFor="final-bid-points" className="label flex items-center gap-1.5">
                    <GoldCoin className="w-4 h-4" />
                    <span>Final Bid (Points)</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 pointer-events-none flex items-center">
                      <GoldCoin className="w-4 h-4" />
                    </span>
                    <input
                      id="final-bid-points"
                      type="number"
                      min={effectiveBasePrice}
                      step={1}
                      inputMode="numeric"
                      disabled={!isBidding || Boolean(busyAction)}
                      placeholder={`Min ${formatCurrency(effectiveBasePrice)} (e.g. 4200)`}
                      value={finalBidInput}
                      onChange={(e) => setFinalBidInput(e.target.value)}
                      className="input pl-9 font-display text-lg font-bold tabular-nums"
                    />
                  </div>
                  {parsedFinalBid !== null && !finalBidValidationError && (
                    <p className="text-xs text-gold mt-1.5 inline-flex items-center gap-1.5">
                      Agreed Final Bid: <PointsValue amount={parsedFinalBid} coinClassName="w-3.5 h-3.5" showLabel />
                    </p>
                  )}
                  {finalBidValidationError && (
                    <p role="alert" className="text-xs text-danger mt-1.5 font-medium">
                      {finalBidValidationError}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={handleRequestConfirmSold}
                disabled={!canConfirmSold || Boolean(finalBidValidationError) || Boolean(busyAction)}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-success text-background font-bold text-sm hover:bg-green-400 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirm SOLD
              </button>
              <button
                type="button"
                onClick={() => setPendingConfirm('unsold')}
                disabled={!canMarkUnsold || Boolean(busyAction)}
                className="btn-danger justify-center py-3"
              >
                <XCircle className="w-4 h-4" />
                Mark UNSOLD
              </button>
            </div>
          </section>
        </div>
      )}

      {/* C. Team Bidding Panel (All 8 Teams) */}
      {state && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="section-title">Select Winning Team (8 Franchises)</h2>
            <p className="text-xs text-muted">
              Click the winning team, enter Final Bid (Points), then click &ldquo;Confirm SOLD&rdquo;
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {state.teams.map((team) => {
              const isHighest = state.highestBidder?._id === team._id;
              const isSelected = selectedTeamId === team._id;
              const { maxAuctionSlots, remainingSlots, maxAllowedBid } = getTeamBidStats(team);
              const squadFull = team.playersCount >= team.maxSquadSize || remainingSlots <= 0;
              const lowPurse = isBidding && team.remainingPurse < effectiveBasePrice;
              const exceedsReserve = isBidding && !squadFull && !lowPurse && maxAllowedBid < effectiveBasePrice;
              const disabled = !isBidding || squadFull || lowPurse || exceedsReserve;

              return (
                <button
                  key={team._id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedTeamId(team._id)}
                  className={cn(
                    'text-left card-sm relative overflow-hidden transition-all duration-200 border',
                    isSelected
                      ? 'border-gold bg-gold/10 ring-2 ring-gold/40'
                      : isHighest
                      ? 'border-success/60 bg-success/[0.06]'
                      : 'border-white/5 hover:border-gold/30',
                    disabled && 'opacity-50 cursor-not-allowed hover:border-white/5'
                  )}
                >
                  <div
                    className="absolute inset-x-0 top-0 h-1"
                    style={{ backgroundColor: team.primaryColor }}
                  />
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={team.logoUrl}
                      name={team.name}
                      size="md"
                      shape="rounded"
                      color={team.primaryColor}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold text-white truncate">{team.name}</p>
                      <p className="text-[11px] text-muted tracking-wider">
                        Purchased {team.purchasedPlayersCount}/{maxAuctionSlots} · {remainingSlots} slots left
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-muted">Remaining Balance</p>
                      <p className="font-display text-base font-bold text-white tabular-nums">
                        <PointsValue amount={team.remainingPurse} coinClassName="w-3.5 h-3.5" />
                      </p>
                    </div>

                    <div className="text-right min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-muted">Maximum Bid</p>
                      {remainingSlots <= 0 ? (
                        <p className="text-xs font-semibold text-danger">No remaining slots</p>
                      ) : (
                        <p className="font-display text-base font-bold text-gold tabular-nums">
                          <PointsValue amount={maxAllowedBid} coinClassName="w-3.5 h-3.5" showLabel />
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted tabular-nums">
                      Squad {team.playersCount}/{team.maxSquadSize}
                    </span>

                    {isHighest ? (
                      <Badge variant="success">Highest Bidder</Badge>
                    ) : isSelected ? (
                      <Badge variant="gold">Selected</Badge>
                    ) : squadFull ? (
                      <Badge variant="danger">No Slots</Badge>
                    ) : lowPurse ? (
                      <Badge variant="danger">Low Points</Badge>
                    ) : exceedsReserve ? (
                      <Badge variant="danger">Reserve Limit</Badge>
                    ) : (
                      <Badge variant="muted">Ready</Badge>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <ConfirmActionModal
        open={Boolean(pendingConfirm && pendingConfirm !== 'sold')}
        title={confirmCopy.title}
        description={confirmCopy.description}
        confirmLabel={confirmCopy.confirmLabel}
        variant={confirmCopy.variant}
        busy={Boolean(busyAction)}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={handleConfirmModal}
      />

      <ConfirmSoldModal
        open={pendingConfirm === 'sold'}
        player={state?.currentPlayer ?? null}
        team={selectedTeam}
        finalBid={parsedFinalBid ?? 0}
        busy={Boolean(busyAction)}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={handleConfirmModal}
      />

      <AdminLoginModal
        open={Boolean(pendingPresentation || pendingSerialAction)}
        onClose={() => {
          setPendingPresentation(null);
          setPendingSerialAction(null);
        }}
        onSuccess={() => {
          const mode = pendingPresentation;
          const serialAct = pendingSerialAction;
          setPendingPresentation(null);
          setPendingSerialAction(null);
          if (mode) void handleSetPresentation(mode);
          if (serialAct?.type === 'search') void performSerialSearch(serialAct.serial);
          if (serialAct?.type === 'select') void handleSelectSearchedPlayer(serialAct.serialNumber);
        }}
      />

      <ResetAuctionModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onResetSuccess={(snapshot) => {
          setResetModalOpen(false);
          setSelectedTeamId('');
          setState(snapshot);
          setActionError(null);
          setActionSuccess('Auction successfully reset. Ready to start again!');
        }}
      />
    </div>
  );
}
