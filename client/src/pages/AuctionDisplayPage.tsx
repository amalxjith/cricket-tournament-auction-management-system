import { useAuctionState } from '@/hooks/useAuctionState';
import ProjectorBackground from '@/components/projector/ProjectorBackground';
import ProjectorLoadingScreen from '@/components/projector/ProjectorLoadingScreen';
import ProjectorLiveScreen from '@/components/projector/ProjectorLiveScreen';
import ProjectorTeamSquadsScreen from '@/components/projector/ProjectorTeamSquadsScreen';
import ProjectorThankYouScreen from '@/components/projector/ProjectorThankYouScreen';

/**
 * Dedicated full-screen 16:9 projector route (/auction/display).
 * Strictly read-only — no admin sidebar, buttons, or configuration controls.
 * Renders the backend-driven presentation state (LOADING, LIVE_AUCTION,
 * SOLD_ANNOUNCEMENT, UNSOLD_ANNOUNCEMENT, THANK_YOU) over the configurable
 * stadium backdrop.
 */
export default function AuctionDisplayPage() {
  const { state, loading } = useAuctionState('display');

  const tournamentName = state?.settings.tournamentName ?? 'SCC PREMIER LEAGUE';
  const logoUrl = state?.settings.logoUrl ?? null;
  const backgroundUrl = state?.settings.projectorBackgroundUrl ?? null;

  const presentationState =
    loading || !state
      ? 'LOADING'
      : state.presentation?.state ?? (state.status === 'idle' ? 'LOADING' : 'LIVE_AUCTION');

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#080D18]">
      <ProjectorBackground imageUrl={backgroundUrl} />

      <div className="relative z-10 w-full h-full">
        {presentationState === 'LOADING' ? (
          <ProjectorLoadingScreen tournamentName={tournamentName} logoUrl={logoUrl} />
        ) : presentationState === 'TEAM_SQUADS' ? (
          <ProjectorTeamSquadsScreen state={state!} />
        ) : presentationState === 'THANK_YOU' ? (
          <ProjectorThankYouScreen tournamentName={tournamentName} logoUrl={logoUrl} />
        ) : (
          <ProjectorLiveScreen state={state!} />
        )}
      </div>
    </div>
  );
}
