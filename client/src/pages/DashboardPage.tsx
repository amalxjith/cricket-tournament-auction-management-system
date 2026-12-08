import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import SectionHeader from '@/components/ui/SectionHeader';
import ErrorState from '@/components/ui/ErrorState';
import StatsGrid from '@/components/dashboard/StatsGrid';
import TeamGrid from '@/components/teams/TeamGrid';
import PlayerOverview from '@/components/players/PlayerOverview';
import { useAsync } from '@/hooks/useAsync';
import { dashboardService, playerService, teamService } from '@/services';

export default function DashboardPage() {
  const stats = useAsync(dashboardService.getStats);
  const teams = useAsync(teamService.list);
  const players = useAsync(playerService.list);

  const refreshAll = () => {
    stats.reload();
    teams.reload();
    players.reload();
  };

  const isRefreshing = stats.loading || teams.loading || players.loading;

  return (
    <div className="p-4 sm:p-6 space-y-8 animate-fade-in">
      <PageHeader
        title="Overview"
        subtitle="Live snapshot of the player pool, teams and purse"
        actions={
          <button type="button" onClick={refreshAll} disabled={isRefreshing} className="btn-secondary">
            <RefreshCw className={isRefreshing ? 'w-4 h-4 animate-spin' : 'w-4 h-4'} />
            Refresh
          </button>
        }
      />

      {stats.error ? (
        <ErrorState title="Could not load statistics" message={stats.error} onRetry={stats.reload} />
      ) : (
        <StatsGrid stats={stats.data} loading={stats.loading} />
      )}

      <section>
        <SectionHeader
          title="Team overview"
          description="Purse and squad status for every franchise"
          action={
            <Link to="/teams" className="text-sm text-gold hover:text-gold-light inline-flex items-center gap-1">
              View teams <ArrowRight className="w-4 h-4" />
            </Link>
          }
        />
        <TeamGrid teams={teams.data} loading={teams.loading} error={teams.error} onRetry={teams.reload} />
      </section>

      <section>
        <SectionHeader
          title="Player overview"
          description="Search and filter the auction pool"
          action={
            <Link to="/players" className="text-sm text-gold hover:text-gold-light inline-flex items-center gap-1">
              All players <ArrowRight className="w-4 h-4" />
            </Link>
          }
        />
        <PlayerOverview
          players={players.data}
          loading={players.loading}
          error={players.error}
          onRetry={players.reload}
        />
      </section>
    </div>
  );
}
