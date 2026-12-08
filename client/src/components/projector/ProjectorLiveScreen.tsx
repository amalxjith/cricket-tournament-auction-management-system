import { MapPin, Shield, User } from 'lucide-react';
import SccLogo from '@/components/auction/SccLogo';
import Avatar from '@/components/ui/Avatar';
import { PointsValue } from '@/components/ui/GoldCoin';
import ProjectorSoldOverlay from './ProjectorSoldOverlay';
import ProjectorUnsoldOverlay from './ProjectorUnsoldOverlay';
import { cn } from '@/utils/cn';
import type { AuctionSnapshot } from '@/types';

interface ProjectorLiveScreenProps {
  state: AuctionSnapshot;
}

/**
 * Full-screen 1920x1080 read-only live projector broadcast screen.
 * Designed to fit cleanly without scrollbars. Transparent root so the shared
 * stadium backdrop shows between panels; panels holding photos/text stay opaque.
 */
export default function ProjectorLiveScreen({ state }: ProjectorLiveScreenProps) {
  const { currentPlayer, highestBidder, lastAnnouncement, settings, teams, status, phase, presentation } =
    state;
  const showSold = presentation?.state === 'SOLD_ANNOUNCEMENT' && lastAnnouncement?.type === 'sold';
  const showUnsold =
    presentation?.state === 'UNSOLD_ANNOUNCEMENT' && lastAnnouncement?.type === 'unsold';

  return (
    <div
      data-testid="projector-live-screen"
      className="relative w-full h-full text-white flex flex-col overflow-hidden select-none"
    >
      {/* Top Broadcast Header */}
      <header className="flex items-center justify-between px-8 h-20 bg-bg-secondary/95 border-b border-gold/25 flex-shrink-0">
        <div className="flex items-center gap-4">
          <SccLogo logoUrl={settings.logoUrl} size="sm" />
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[0.12em] text-gradient-gold uppercase leading-none">
              {settings.tournamentName || 'SCC PREMIER LEAGUE'}
            </h1>
            <p className="text-xs text-muted uppercase tracking-[0.25em] mt-1">
              LIVE PLAYER AUCTION
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {status === 'paused' ? (
            <span className="px-5 py-1.5 rounded-full bg-gold/20 border border-gold text-gold font-display text-lg font-bold tracking-[0.2em] uppercase">
              AUCTION PAUSED
            </span>
          ) : status === 'completed' ? (
            <span className="px-5 py-1.5 rounded-full bg-white/10 border border-white/25 text-white font-display text-lg font-bold tracking-[0.2em] uppercase">
              AUCTION COMPLETED
            </span>
          ) : (
            <span className="inline-flex items-center gap-2.5 px-5 py-1.5 rounded-full bg-success/15 border border-success/40 text-success font-display text-lg font-bold tracking-[0.2em] uppercase">
              <span className="w-2.5 h-2.5 rounded-full bg-success animate-ping" />
              LIVE
            </span>
          )}
        </div>
      </header>

      {/* Main Broadcast Stage */}
      <main className="flex-1 min-h-0 flex items-center justify-center px-8 py-5 overflow-hidden">
        {showSold && lastAnnouncement ? (
          <ProjectorSoldOverlay announcement={lastAnnouncement} />
        ) : showUnsold && lastAnnouncement ? (
          <ProjectorUnsoldOverlay announcement={lastAnnouncement} />
        ) : status === 'completed' ? (
          <div className="text-center space-y-4 animate-fade-in px-12 py-10 rounded-3xl bg-[#080D18]/60">
            <SccLogo logoUrl={settings.logoUrl} size="lg" className="mx-auto" />
            <h2 className="font-display text-6xl font-bold text-gradient-gold tracking-wider uppercase">
              AUCTION CONCLUDED
            </h2>
            <p className="text-muted text-xl">
              {state.stats.playersSold} Players Sold · Total Points Spent{' '}
              <span className="text-gold font-semibold">
                <PointsValue amount={state.stats.totalSpent} coinClassName="w-5 h-5" />
              </span>
            </p>
          </div>
        ) : !currentPlayer ? (
          <div className="text-center space-y-5 animate-fade-in px-12 py-10 rounded-3xl bg-[#080D18]/60">
            <SccLogo logoUrl={settings.logoUrl} size="lg" className="mx-auto" />
            <h2 className="font-display text-5xl font-bold text-white tracking-[0.14em] uppercase">
              NEXT PLAYER COMING UP
            </h2>
            <p className="text-muted text-xl tracking-widest uppercase">
              {state.stats.playersPending} Players Pending · {state.stats.playersSold} Sold
            </p>
          </div>
        ) : (
          <div className="w-full h-full max-w-[1800px] grid grid-cols-12 gap-8 items-stretch">
            {/* Left: Player Profile Image (original template preserved) */}
            <div className="col-span-4 rounded-3xl bg-bg-card border border-gold/30 p-4 flex items-center justify-center overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.45)]">
              {currentPlayer.imageUrl ? (
                <img
                  src={currentPlayer.imageUrl}
                  alt={currentPlayer.name}
                  className="max-w-full max-h-full object-contain rounded-2xl"
                />
              ) : (
                <div className="text-center text-muted space-y-3">
                  <User className="w-24 h-24 mx-auto text-muted/30" />
                  <p className="text-base">No Player Photo</p>
                </div>
              )}
            </div>

            {/* Right: Player Profile Info + Live Bid Display */}
            <div className="col-span-8 flex flex-col justify-between gap-5 min-h-0">
              {/* Player identity card */}
              <div className="rounded-3xl bg-bg-card border border-white/10 p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3">
                      <span className="px-3.5 py-1 rounded-lg bg-gold/15 border border-gold/40 font-display text-2xl font-bold text-gold tabular-nums">
                        #{String(currentPlayer.serialNumber).padStart(3, '0')}
                      </span>
                      <span className="px-3.5 py-1 rounded-lg bg-white/5 border border-white/15 font-display text-xl font-semibold text-white uppercase tracking-wider">
                        {currentPlayer.playerRole}
                      </span>
                      {phase === 'bidding' && (
                        <span className="px-3.5 py-1 rounded-lg bg-success/15 border border-success/40 font-display text-lg font-bold text-success uppercase tracking-wider">
                          BIDDING OPEN
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-5xl xl:text-6xl font-extrabold text-white tracking-wide mt-3 truncate">
                      {currentPlayer.name}
                    </h2>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <p className="text-xs uppercase tracking-[0.2em] text-muted">Base Points</p>
                    <p className="font-display text-3xl font-bold text-white tabular-nums mt-0.5">
                      <PointsValue amount={state.basePrice} coinClassName="w-6 h-6" />
                    </p>
                  </div>
                </div>

                {/* Details strip */}
                <div className="grid grid-cols-4 gap-4 pt-4 border-t border-white/10">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted">Batting Style</p>
                    <p className="text-lg font-semibold text-white mt-0.5">
                      {currentPlayer.battingStyle || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted">Bowling Style</p>
                    <p className="text-lg font-semibold text-white mt-0.5">
                      {currentPlayer.bowlingStyle || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gold" />
                      Place
                    </p>
                    <p className="text-lg font-semibold text-white mt-0.5 truncate">
                      {currentPlayer.place || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-gold" />
                      Current Team
                    </p>
                    <p className="text-lg font-semibold text-white mt-0.5 truncate">
                      {currentPlayer.currentPlayingTeam || '—'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Current Bid & Highest Bidder Broadcast Panel */}
              <div className="grid grid-cols-12 gap-5 flex-1 min-h-0">
                <div className="col-span-6 rounded-3xl bg-bg-secondary border-2 border-gold/40 p-6 flex flex-col justify-center">
                  <p className="text-sm uppercase tracking-[0.24em] text-muted font-semibold">
                    {state.currentBid > 0 ? 'Current Highest Bid (Points)' : 'Starting Base Points'}
                  </p>
                  <p className="font-display text-6xl xl:text-7xl font-extrabold text-gold tabular-nums leading-none mt-3">
                    <PointsValue
                      amount={state.currentBid > 0 ? state.currentBid : state.basePrice}
                      coinClassName="w-11 h-11"
                    />
                  </p>
                  <p className="text-xs text-muted uppercase tracking-widest mt-3 inline-flex items-center gap-1.5">
                    {state.currentBid > 0 ? (
                      <>
                        Next increment: +
                        <PointsValue
                          amount={
                            state.nextIncrement ??
                            (state.currentBid >= 3_000 ? 500 : state.currentBid >= 2_000 ? 200 : 100)
                          }
                          coinClassName="w-3.5 h-3.5"
                          showLabel
                        />
                      </>
                    ) : (
                      <>
                        Opening Bid:{' '}
                        <PointsValue
                          amount={state.basePrice > 0 ? state.basePrice : 1_000}
                          coinClassName="w-3.5 h-3.5"
                          showLabel
                        />
                      </>
                    )}
                  </p>
                </div>

                <div
                  className={cn(
                    'col-span-6 rounded-3xl bg-bg-secondary border-2 p-6 flex flex-col justify-center transition-colors duration-300',
                    highestBidder ? 'border-success/60' : 'border-white/10'
                  )}
                  style={
                    highestBidder
                      ? { borderColor: highestBidder.primaryColor }
                      : undefined
                  }
                >
                  <p className="text-sm uppercase tracking-[0.24em] text-muted font-semibold">
                    Highest Bidding Team
                  </p>
                  {highestBidder ? (
                    <div className="flex items-center gap-5 mt-3">
                      <Avatar
                        src={highestBidder.logoUrl}
                        name={highestBidder.name}
                        size="lg"
                        shape="rounded"
                        color={highestBidder.primaryColor}
                      />
                      <div className="min-w-0">
                        <p className="font-display text-4xl font-extrabold text-white truncate">
                          {highestBidder.name}
                        </p>
                        <p className="text-sm text-gold font-semibold tracking-widest uppercase mt-0.5 inline-flex items-center gap-2">
                          <span>{highestBidder.shortName} · Points</span>
                          <PointsValue amount={highestBidder.remainingPurse} coinClassName="w-4 h-4" />
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="font-display text-3xl font-semibold text-muted/70 mt-4">
                      Awaiting Opening Bid…
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom 8-Team Purse Strip */}
      <footer className="px-6 py-3 bg-bg-secondary/95 border-t border-white/10 flex-shrink-0">
        <div className="grid grid-cols-8 gap-3">
          {teams.slice(0, 8).map((team) => {
            const isLeading = highestBidder?._id === team._id;
            return (
              <div
                key={team._id}
                className={cn(
                  'rounded-xl px-3 py-2.5 border transition-all duration-300 flex flex-col justify-between',
                  isLeading
                    ? 'bg-gold/15 border-gold shadow-[0_0_24px_rgba(245,185,66,0.28)] scale-[1.02]'
                    : 'bg-bg-card/95 border-white/5'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar
                    src={team.logoUrl}
                    name={team.name}
                    size="sm"
                    shape="rounded"
                    color={team.primaryColor}
                  />
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-white truncate leading-tight">
                      {team.name}
                    </p>
                    <p className="text-[11px] text-muted tabular-nums">
                      Squad {team.playersCount}/{team.maxSquadSize}
                    </p>
                  </div>
                </div>
                <p className="font-display text-lg font-bold text-gold tabular-nums mt-2 leading-none">
                  <PointsValue amount={team.remainingPurse} coinClassName="w-4 h-4" />
                </p>
              </div>
            );
          })}
        </div>
      </footer>
    </div>
  );
}
