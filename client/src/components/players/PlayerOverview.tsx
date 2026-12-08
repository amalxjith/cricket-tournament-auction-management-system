import { useMemo, useState } from 'react';
import { SearchX, Users } from 'lucide-react';
import {
  PLAYER_ROLES,
  type Player,
  type PlayerFilter,
  type RoleFilter,
} from '@/types';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import FilterTabs, { type FilterOption } from '@/components/ui/FilterTabs';
import SearchInput from '@/components/ui/SearchInput';
import { PLAYER_FILTERS } from '@/config/status';
import PlayerTable, { PlayerTableSkeleton } from './PlayerTable';
import PlayerDetailModal from './PlayerDetailModal';

interface PlayerOverviewProps {
  players: Player[] | null;
  loading: boolean;
  error: string | null;
  auctionStarted?: boolean;
  onRetry: () => void;
  onEdit?: (player: Player) => void;
  onDelete?: (player: Player) => void;
  onMakeIcon?: (player: Player) => void;
}

function matchesSearch(player: Player, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    player.name.toLowerCase().includes(q) ||
    String(player.serialNumber).includes(q) ||
    player.place.toLowerCase().includes(q) ||
    player.currentPlayingTeam.toLowerCase().includes(q)
  );
}

/** Searchable, Player Role- & Auction Status-filterable player table with Player Details view. */
export default function PlayerOverview({
  players,
  loading,
  error,
  auctionStarted,
  onRetry,
  onEdit,
  onDelete,
  onMakeIcon,
}: PlayerOverviewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PlayerFilter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

  const list = useMemo(() => players ?? [], [players]);

  const filterOptions: FilterOption<PlayerFilter>[] = useMemo(
    () =>
      PLAYER_FILTERS.map((f) => ({
        ...f,
        count:
          f.value === 'all'
            ? list.length
            : list.filter((p) => p.status === f.value).length,
      })),
    [list]
  );

  const visible = useMemo(
    () =>
      list.filter(
        (p) =>
          (statusFilter === 'all' || p.status === statusFilter) &&
          (roleFilter === 'all' || p.playerRole === roleFilter) &&
          matchesSearch(p, search.trim())
      ),
    [list, statusFilter, roleFilter, search]
  );

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setRoleFilter('all');
  };

  const renderBody = () => {
    if (loading) return <PlayerTableSkeleton />;
    if (error) {
      return (
        <div className="p-4">
          <ErrorState title="Could not load players" message={error} onRetry={onRetry} />
        </div>
      );
    }
    if (list.length === 0) {
      return (
        <EmptyState
          icon={Users}
          title="No players registered"
          description="Add players to build your auction roster with profile details, photos, and optional statistics."
        />
      );
    }
    if (visible.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title="No matching players"
          description="Try a different search term, Player Role, or Auction Status filter."
          action={
            <button type="button" onClick={resetFilters} className="btn-secondary">
              Clear filters
            </button>
          }
        />
      );
    }
    return (
      <PlayerTable
        players={visible}
        auctionStarted={auctionStarted}
        onViewDetails={setSelectedPlayer}
        onEdit={onEdit}
        onDelete={onDelete}
        onMakeIcon={onMakeIcon}
      />
    );
  };

  return (
    <>
      <div className="bg-bg-card border border-white/5 rounded-xl overflow-hidden">
        <div className="flex flex-col xl:flex-row xl:items-center gap-3 justify-between p-4 border-b border-white/5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              label="Search players by name, serial number, place, or team"
              placeholder="Search name, serial #, place, team…"
            />
            <select
              aria-label="Filter by Player Role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
              className="input sm:w-48"
            >
              <option value="all" className="bg-bg-secondary">All Player Roles</option>
              {PLAYER_ROLES.map((role) => (
                <option key={role} value={role} className="bg-bg-secondary">
                  {role}
                </option>
              ))}
            </select>
          </div>

          <FilterTabs
            options={filterOptions}
            value={statusFilter}
            onChange={setStatusFilter}
            label="Filter by Auction Status"
          />
        </div>

        {renderBody()}

        {!loading && !error && visible.length > 0 && (
          <div className="px-4 py-3 border-t border-white/5 text-xs text-muted">
            Showing <span className="text-white font-semibold">{visible.length}</span> of{' '}
            {list.length} players
          </div>
        )}
      </div>

      <PlayerDetailModal
        player={selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
      />
    </>
  );
}
