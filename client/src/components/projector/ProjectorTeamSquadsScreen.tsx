import { Crown } from 'lucide-react';
import SccLogo from '@/components/auction/SccLogo';
import Avatar from '@/components/ui/Avatar';
import { PointsValue } from '@/components/ui/GoldCoin';
import type { AuctionSnapshot } from '@/types';

interface ProjectorTeamSquadsScreenProps {
  state: AuctionSnapshot;
}

/**
 * Full-screen 16:9 projector view displaying all 8 teams and their current signed
 * players on a single screen without scrolling.
 * Transparent root: the shared <ProjectorBackground /> stadium backdrop shows through.
 */
export default function ProjectorTeamSquadsScreen({ state }: ProjectorTeamSquadsScreenProps) {
  const { teams, settings } = state;

  return (
    <div
      data-testid="projector-team-squads-screen"
      className="relative w-full h-full text-white flex flex-col overflow-hidden select-none"
    >
      {/* Top Broadcast Header */}
      <header className="flex items-center justify-between px-8 h-20 bg-bg-secondary/90 border-b border-gold/25 flex-shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <SccLogo logoUrl={settings.logoUrl} size="sm" />
          <div className="min-w-0">
            <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-[0.12em] text-gradient-gold uppercase leading-none truncate">
              SCC PREMIER LEAGUE – TEAM SQUADS
            </h1>
            <p className="text-xs text-muted uppercase tracking-[0.25em] mt-1">
              OFFICIAL FRANCHISE ROSTERS &amp; SIGNED PLAYERS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="px-4 py-1.5 rounded-full bg-gold/15 border border-gold/40 text-gold font-display text-sm font-bold tracking-[0.18em] uppercase">
            {teams.length} FRANCHISES
          </span>
        </div>
      </header>

      {/* 8-Team Single-Screen Grid (4x2 on 16:9) */}
      <main className="flex-1 min-h-0 p-5 overflow-hidden">
        <div className="w-full h-full grid grid-cols-4 grid-rows-2 gap-4">
          {teams.slice(0, 8).map((team) => {
            const signed = team.signedPlayers ?? [];
            const iconPlayer = signed.find((p) => p.playerType === 'ICON') ?? null;
            const auctionPurchases = signed.filter((p) => p.playerType === 'AUCTION_PURCHASE');

            return (
              <section
                key={team._id}
                className="relative rounded-2xl bg-bg-card/95 border border-white/10 overflow-hidden flex flex-col min-h-0 shadow-[0_8px_30px_rgba(0,0,0,0.4)]"
              >
                {/* Team accent bar */}
                <div
                  className="h-1.5 w-full flex-shrink-0"
                  style={{ backgroundColor: team.primaryColor }}
                />

                {/* Team header */}
                <div className="px-3.5 py-2.5 bg-bg-secondary/75 border-b border-white/10 flex items-center justify-between gap-2 flex-shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={team.logoUrl}
                      name={team.name}
                      size="sm"
                      shape="rounded"
                      color={team.primaryColor}
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-base xl:text-lg font-bold text-white leading-tight truncate">
                        {team.name}
                      </h2>
                      <div className="flex items-center gap-2 text-[11px] text-muted">
                        <span className="font-semibold text-gold tabular-nums">
                          Players: {team.playersCount}/{team.maxSquadSize}
                        </span>
                        <span>·</span>
                        <PointsValue
                          amount={team.remainingPurse}
                          className="text-white/85 font-semibold"
                          coinClassName="w-3 h-3"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Compact Squad List */}
                <div className="flex-1 min-h-0 p-2.5 flex flex-col gap-2 overflow-hidden">
                  {/* Icon Player Highlight */}
                  {iconPlayer && (
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-gold/15 border border-gold/40 flex-shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar src={iconPlayer.imageUrl} name={iconPlayer.name} size="sm" />
                        <span className="text-xs xl:text-sm font-bold text-white truncate">
                          {iconPlayer.name}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold text-background flex-shrink-0">
                        <Crown className="w-2.5 h-2.5" />
                        ICON
                      </span>
                    </div>
                  )}

                  {/* Auction-Purchased Players (2-column compact grid so up to 10 fit cleanly) */}
                  {auctionPurchases.length > 0 ? (
                    <div className="grid grid-cols-2 gap-1.5 content-start overflow-hidden">
                      {auctionPurchases.map((player) => (
                        <div
                          key={player._id}
                          className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-bg-secondary/80 border border-white/5 min-w-0"
                        >
                          {player.imageUrl ? (
                            <img
                              src={player.imageUrl}
                              alt={player.name}
                              className="w-6 h-6 rounded-full object-cover flex-shrink-0 border border-white/15 bg-background"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-[10px] font-bold text-gold flex-shrink-0">
                              {player.name.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <span className="text-[11px] xl:text-xs font-medium text-white truncate">
                            {player.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-white/10 bg-bg-secondary/30 px-3 py-2 text-center">
                      <p className="text-xs text-muted uppercase tracking-wider font-medium">
                        Waiting for signings
                      </p>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
