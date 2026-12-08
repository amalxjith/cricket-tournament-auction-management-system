import SccLogo from '@/components/auction/SccLogo';

interface ProjectorLoadingScreenProps {
  tournamentName: string;
  logoUrl?: string | null;
}

/**
 * Mandatory full-screen 16:9 initial loading presentation displayed on /auction/display
 * before the admin starts the auction, or whenever the admin selects "Show Loading Screen".
 * Transparent root: the shared <ProjectorBackground /> stadium backdrop shows through.
 */
export default function ProjectorLoadingScreen({
  tournamentName,
  logoUrl,
}: ProjectorLoadingScreenProps) {
  return (
    <div
      data-testid="projector-loading-screen"
      className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden select-none"
    >
      {/* Subtle animated stadium spotlight aura (transparent edges keep the backdrop visible) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(245, 185, 66, 0.12) 0%, rgba(8, 13, 24, 0.35) 45%, transparent 80%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full bg-gold/10 blur-3xl animate-pulse"
      />

      {/* Top and bottom broadcast accent bars */}
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gold-gradient" />
      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gold-gradient opacity-60" />

      {/* Center presentation */}
      <div className="relative z-10 flex flex-col items-center text-center px-8 space-y-8 animate-fade-in">
        <div className="p-4 rounded-3xl bg-[#080D18]/70 border border-gold/25 shadow-[0_0_60px_rgba(245,185,66,0.16)]">
          <SccLogo logoUrl={logoUrl} size="xl" />
        </div>

        <div className="space-y-3">
          <h1 className="font-display text-6xl xl:text-7xl font-bold tracking-[0.14em] text-gradient-gold uppercase">
            {tournamentName || 'SCC PREMIER LEAGUE'}
          </h1>
          <div className="w-48 h-0.5 mx-auto bg-gold-gradient rounded-full opacity-75" />
        </div>

        <div className="space-y-4 pt-2">
          <p className="font-display text-3xl xl:text-4xl font-semibold tracking-[0.28em] text-white uppercase animate-pulse">
            AUCTION LOADING...
          </p>

          {/* Elegant animated loading bar */}
          <div className="w-80 h-1.5 mx-auto rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-gold-gradient animate-[loadingBar_2.2s_ease-in-out_infinite]" />
          </div>

          <p className="text-muted text-lg xl:text-xl tracking-[0.22em] uppercase font-medium pt-1">
            THE AUCTION IS ABOUT TO BEGIN
          </p>
        </div>
      </div>

      <style>{`
        @keyframes loadingBar {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(100%); }
          100% { transform: translateX(220%); }
        }
      `}</style>
    </div>
  );
}
