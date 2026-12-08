import Avatar from '@/components/ui/Avatar';
import type { AuctionAnnouncement } from '@/types';

interface ProjectorUnsoldOverlayProps {
  announcement: AuctionAnnouncement;
}

export default function ProjectorUnsoldOverlay({ announcement }: ProjectorUnsoldOverlayProps) {
  return (
    <div className="w-full h-full flex items-center justify-center px-8 py-4 animate-fade-in">
      <div className="w-full max-w-4xl rounded-3xl bg-bg-card/95 border-2 border-danger/40 p-8 shadow-[0_0_60px_rgba(239,68,68,0.16)] grid grid-cols-12 gap-8 items-center animate-slide-up">
        <div className="col-span-5 rounded-2xl bg-background border border-white/10 p-3 flex items-center justify-center h-[380px] grayscale-[40%]">
          {announcement.playerImageUrl ? (
            <img
              src={announcement.playerImageUrl}
              alt={announcement.playerName}
              className="max-w-full max-h-full object-contain rounded-xl"
            />
          ) : (
            <Avatar name={announcement.playerName} size="lg" />
          )}
        </div>

        <div className="col-span-7 space-y-5">
          <div className="inline-flex items-center px-6 py-2 rounded-xl bg-danger/15 border-2 border-danger">
            <span className="font-display text-4xl font-extrabold tracking-[0.25em] text-danger">
              UNSOLD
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

          <p className="text-muted text-lg">
            No winning bid recorded. Awaiting the auctioneer to call the next player.
          </p>
        </div>
      </div>
    </div>
  );
}
