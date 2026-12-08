import { Menu } from 'lucide-react';
import TournamentBrand from './TournamentBrand';
import AuctionStatusPill from './AuctionStatusPill';
import LiveClock from './LiveClock';
import AdminProfile from './AdminProfile';

interface TopNavProps {
  onMenuClick: () => void;
}

export default function TopNav({ onMenuClick }: TopNavProps) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 sm:gap-4 h-16 px-4 sm:px-6 bg-background/85 backdrop-blur-md border-b border-white/5">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation"
        className="lg:hidden p-2 -ml-2 rounded-md text-muted hover:text-white hover:bg-white/5"
      >
        <Menu className="w-5 h-5" />
      </button>

      <TournamentBrand />

      <div className="ml-auto flex items-center gap-3 sm:gap-5">
        <AuctionStatusPill />
        <div className="hidden md:block h-8 w-px bg-white/10" aria-hidden="true" />
        <LiveClock />
        <div className="hidden md:block h-8 w-px bg-white/10" aria-hidden="true" />
        <AdminProfile />
      </div>
    </header>
  );
}
