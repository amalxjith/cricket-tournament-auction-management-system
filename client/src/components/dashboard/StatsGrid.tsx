import {
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Gavel,
  Shield,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import type { DashboardStats } from '@/types';
import StatCard, { StatCardSkeleton } from '@/components/ui/StatCard';
import SectionHeader from '@/components/ui/SectionHeader';
import { PointsValue } from '@/components/ui/GoldCoin';
import { formatPoints, percentage } from '@/utils/format';

interface StatsGridProps {
  stats: DashboardStats | null;
  loading: boolean;
}

const pct = (part: number, total: number) =>
  `${percentage(part, total).toFixed(0)}% of auctionable pool`;

export default function StatsGrid({ stats, loading }: StatsGridProps) {
  return (
    <div className="space-y-6">
      <section>
        <SectionHeader title="Player pool" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {loading || !stats ? (
            Array.from({ length: 6 }, (_, i) => <StatCardSkeleton key={i} />)
          ) : (
            <>
              <StatCard
                label="Total Players"
                value={stats.totalPlayers}
                icon={Users}
                hint="All registered players"
              />
              <StatCard
                label="Icon Players"
                value={stats.iconPlayers}
                icon={Crown}
                hint="Assigned to teams (excluded)"
              />
              <StatCard
                label="Auctionable Pool"
                value={stats.auctionablePlayers}
                icon={Gavel}
                hint="Available for bidding"
              />
              <StatCard
                label="Players Sold"
                value={stats.playersSold}
                icon={CheckCircle2}
                tone="success"
                hint={pct(stats.playersSold, stats.auctionablePlayers)}
              />
              <StatCard
                label="Players Unsold"
                value={stats.playersUnsold}
                icon={XCircle}
                tone="danger"
                hint={pct(stats.playersUnsold, stats.auctionablePlayers)}
              />
              <StatCard
                label="Players Pending"
                value={stats.playersPending}
                icon={Clock}
                tone="muted"
                hint={pct(stats.playersPending, stats.auctionablePlayers)}
              />
            </>
          )}
        </div>
      </section>

      <section>
        <SectionHeader title="Teams & purse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {loading || !stats ? (
            Array.from({ length: 3 }, (_, i) => <StatCardSkeleton key={i} />)
          ) : (
            <>
              <StatCard
                label="Total Teams"
                value={stats.totalTeams}
                icon={Shield}
                hint={`Combined purse ${formatPoints(stats.totalPurse)} Points`}
              />
              <StatCard
                label="Total Points Spent"
                value={<PointsValue amount={stats.totalSpent} coinClassName="w-5 h-5" />}
                icon={Coins}
                tone="success"
                hint={`${percentage(stats.totalSpent, stats.totalPurse).toFixed(0)}% of combined points`}
              />
              <StatCard
                label="Remaining Total Points"
                value={<PointsValue amount={stats.remainingPurse} coinClassName="w-5 h-5" />}
                icon={Wallet}
                hint="Available across all teams"
              />
            </>
          )}
        </div>
      </section>
    </div>
  );
}
