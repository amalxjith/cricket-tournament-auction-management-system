import { Shield } from 'lucide-react';
import type { Team } from '@/types';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import TeamCard, { TeamCardSkeleton } from './TeamCard';

interface TeamGridProps {
  teams: Team[] | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onEdit?: (team: Team) => void;
  onInspect?: (team: Team) => void;
}

const GRID = 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4';
const SKELETON_COUNT = 8;

export default function TeamGrid({
  teams,
  loading,
  error,
  onRetry,
  onEdit,
  onInspect,
}: TeamGridProps) {
  if (loading) {
    return (
      <div className={GRID} aria-busy="true" aria-label="Loading teams">
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <TeamCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) return <ErrorState title="Could not load teams" message={error} onRetry={onRetry} />;

  if (!teams || teams.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={Shield}
          title="No teams yet"
          description="Teams will appear here once they are registered for the tournament."
        />
      </div>
    );
  }

  return (
    <div className={GRID}>
      {teams.map((team) => (
        <TeamCard key={team._id} team={team} onEdit={onEdit} onInspect={onInspect} />
      ))}
    </div>
  );
}
