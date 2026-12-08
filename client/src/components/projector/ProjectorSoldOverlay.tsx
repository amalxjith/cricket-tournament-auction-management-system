import Avatar from '@/components/ui/Avatar';
import { PointsValue } from '@/components/ui/GoldCoin';
import type { AuctionAnnouncement } from '@/types';

interface ProjectorSoldOverlayProps {
  announcement: AuctionAnnouncement;
  /** Disables entrance/ping animations for static 1920x1080 PNG export. */
  staticMode?: boolean;
}

/**
 * Dramatic full-stage SOLD broadcast announcement.
 * Displays the generated signing poster when ready, alongside winning team branding & sale price.
 */
export default function ProjectorSoldOverlay({
  announcement,
  staticMode = false,
}: ProjectorSoldOverlayProps) {
  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center px-8 py-4 ${
        staticMode ? '[&_*]:!animate-none [&_*]:!transition-none' : 'animate-fade-in'
      }`}
    >
      {announcement.posterUrl ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-4">
          <div className="flex items-center gap-3 px-6 py-1.5 rounded-full bg-success/15 border border-success/40">
            <span className="w-2.5 h-2.5 rounded-full bg-success animate-ping" />
            <span className="font-display text-xl font-bold tracking-[0.25em] text-success uppercase">
              OFFICIAL SIGNING — SOLD
            </span>
          </div>
          <div className="relative flex-1 min-h-0 w-full max-w-6xl flex items-center justify-center">
            <img
              src={announcement.posterUrl}
              alt={`${announcement.playerName} sold to ${announcement.teamName}`}
              className="max-w-full max-h-full object-contain rounded-2xl border-2 border-gold/40 shadow-[0_0_60px_rgba(245,185,66,0.22)] animate-slide-up"
            />
          </div>
        </div>
      ) : (
        <div className="w-full max-w-5xl rounded-3xl bg-bg-card/95 border-2 border-gold/40 p-8 shadow-[0_0_80px_rgba(245,185,66,0.2)] grid grid-cols-12 gap-8 items-center animate-slide-up">
          <div className="col-span-5 rounded-2xl bg-background border border-gold/30 p-3 flex items-center justify-center h-[420px]">
            {announcement.playerImageUrl ? (
              <img
                src={announcement.playerImageUrl}
                alt={announcement.playerName}
                className="max-w-full max-h-full object-contain rounded-xl"
              />
            ) : (
              <Avatar name={announcement.playerName} size="lg" eager={staticMode} />
            )}
          </div>

          <div className="col-span-7 space-y-6">
            <div className="inline-flex items-center gap-3 px-5 py-2 rounded-xl bg-success/20 border-2 border-success">
              <span className="font-display text-4xl font-extrabold tracking-[0.25em] text-success">
                SOLD!
              </span>
            </div>

            <div>
              <p className="font-display text-2xl font-bold text-gold tracking-wider">
                #{String(announcement.serialNumber).padStart(3, '0')} · {announcement.playerRole}
              </p>
              <h2 className="font-display text-6xl font-bold text-white leading-tight mt-1">
                {announcement.playerName}
              </h2>
            </div>

            <div
              className="flex items-center gap-5 p-5 rounded-2xl bg-bg-secondary border-2"
              style={{ borderColor: announcement.teamColor || '#F5B942' }}
            >
              <Avatar
                src={announcement.teamLogoUrl}
                name={announcement.teamName || 'Team'}
                size="lg"
                shape="rounded"
                color={announcement.teamColor || '#F5B942'}
                eager={staticMode}
              />
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted">Winning Franchise</p>
                <p className="font-display text-4xl font-bold text-white">
                  {announcement.teamName}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-background/80 border border-gold/30">
              <p className="text-xs uppercase tracking-[0.2em] text-muted">Final Auction Points</p>
              <p className="font-display text-6xl font-extrabold text-gold tabular-nums mt-1">
                <PointsValue
                  amount={announcement.finalPrice ?? 0}
                  coinClassName="w-10 h-10"
                  showLabel
                />
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
