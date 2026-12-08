import SccLogo from '@/components/auction/SccLogo';
import Skeleton from '@/components/ui/Skeleton';
import { APP_NAME } from '@/config/dataSource';
import { useAsync } from '@/hooks/useAsync';
import { settingsService } from '@/services';

export default function TournamentBrand() {
  const { data, loading } = useAsync(settingsService.get);

  if (loading) {
    return (
      <div className="flex items-center gap-3">
        <Skeleton className="w-9 h-9 rounded-lg" />
        <Skeleton className="hidden sm:block h-4 w-40" />
      </div>
    );
  }

  // Falls back to the app name if settings can't be loaded; the page itself surfaces API errors.
  const name = data?.tournamentName ?? APP_NAME;

  return (
    <div className="flex items-center gap-3 min-w-0">
      <SccLogo logoUrl={data?.logoUrl} size="sm" className="w-9 h-9 flex-shrink-0" />
      <div className="hidden sm:block min-w-0">
        <p className="font-display font-bold text-white text-lg leading-tight truncate">{name}</p>
        <p className="text-[11px] text-muted uppercase tracking-widest">Player Auction</p>
      </div>
    </div>
  );
}
