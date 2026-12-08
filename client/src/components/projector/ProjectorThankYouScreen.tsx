import { HeartHandshake } from 'lucide-react';
import SccLogo from '@/components/auction/SccLogo';

interface ProjectorThankYouScreenProps {
  tournamentName: string;
  logoUrl?: string | null;
}

/**
 * Closing full-screen 16:9 thank-you presentation, shown when the admin selects
 * "Show Thank You Page". Purely presentational \u2013 no auction data is changed.
 * Transparent root: the shared <ProjectorBackground /> stadium backdrop shows through.
 */
export default function ProjectorThankYouScreen({
  tournamentName,
  logoUrl,
}: ProjectorThankYouScreenProps) {
  return (
    <div
      data-testid="projector-thank-you-screen"
      className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden select-none"
    >
      {/* Floodlight beams */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: [
            'conic-gradient(from 200deg at 8% -6%, transparent 0deg, rgba(245,185,66,0.10) 18deg, transparent 36deg)',
            'conic-gradient(from 124deg at 92% -6%, transparent 0deg, rgba(245,185,66,0.10) 18deg, transparent 36deg)',
            'radial-gradient(circle at 50% 40%, rgba(245,185,66,0.14) 0%, rgba(8,13,24,0.35) 45%, transparent 80%)',
          ].join(','),
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[1000px] h-[440px] rounded-full bg-gold/10 blur-3xl animate-pulse"
      />

      {/* Rising gold sparkles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            className="absolute bottom-[-12px] rounded-full bg-gold-light"
            style={{
              left: `${(i * 53) % 100}%`,
              width: `${3 + (i % 3) * 2}px`,
              height: `${3 + (i % 3) * 2}px`,
              opacity: 0.35 + (i % 4) * 0.12,
              animation: `tyRise ${9 + (i % 5) * 2}s linear ${(i * 0.7) % 8}s infinite`,
              boxShadow: '0 0 10px rgba(249,207,113,0.8)',
            }}
          />
        ))}
      </div>

      {/* Broadcast accent bars */}
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gold-gradient" />
      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gold-gradient opacity-60" />

      {/* Center presentation */}
      <div className="relative z-10 flex flex-col items-center text-center px-10 max-w-[1500px] space-y-7 animate-fade-in">
        <div className="p-4 rounded-3xl bg-[#080D18]/70 border border-gold/30 shadow-[0_0_70px_rgba(245,185,66,0.2)]">
          <SccLogo logoUrl={logoUrl} size="xl" />
        </div>

        <p className="font-display text-2xl xl:text-3xl font-semibold tracking-[0.32em] text-gold uppercase">
          {tournamentName || 'SCC PREMIER LEAGUE'}
        </p>

        <h1 className="font-display text-8xl xl:text-9xl font-extrabold tracking-[0.12em] text-gradient-gold uppercase leading-none drop-shadow-[0_4px_30px_rgba(245,185,66,0.25)]">
          THANK YOU!
        </h1>

        <div className="flex items-center gap-4">
          <span className="h-0.5 w-28 bg-gradient-to-r from-transparent to-gold rounded-full" />
          <HeartHandshake className="w-9 h-9 text-gold" aria-hidden="true" />
          <span className="h-0.5 w-28 bg-gradient-to-l from-transparent to-gold rounded-full" />
        </div>

        <p className="text-white text-3xl xl:text-4xl font-medium leading-snug max-w-[1250px] [text-shadow:0_2px_12px_rgba(0,0,0,0.6)]">
          Thank you to all teams, players, sponsors and supporters for making this event special.
        </p>

        <div className="pt-4">
          <div className="inline-flex items-center px-10 py-3.5 rounded-2xl bg-[#080D18]/80 border-2 border-gold/50 shadow-[0_0_40px_rgba(245,185,66,0.18)]">
            <span className="font-display text-4xl xl:text-5xl font-bold tracking-[0.24em] text-white uppercase">
              SUNRIDGES CRICKET CLUB
            </span>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes tyRise {
          0% { transform: translateY(0) scale(1); }
          85% { opacity: 0.6; }
          100% { transform: translateY(-112vh) scale(0.6); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          [data-testid="projector-thank-you-screen"] * { animation: none !important; }
        }
      `}</style>
    </div>
  );
}
