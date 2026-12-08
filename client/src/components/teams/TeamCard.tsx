import type { ReactNode } from 'react';
import { Crown, Eye, Pencil } from 'lucide-react';
import type { Team } from '@/types';
import Avatar from '@/components/ui/Avatar';
import { PointsValue } from '@/components/ui/GoldCoin';
import ProgressBar from '@/components/ui/ProgressBar';
import Skeleton from '@/components/ui/Skeleton';
import { percentage } from '@/utils/format';

interface TeamCardProps {
  team: Team;
  onEdit?: (team: Team) => void;
  onInspect?: (team: Team) => void;
}

function Metric({ label, value, highlight }: { label: string; value: ReactNode; highlight?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted uppercase tracking-wider">{label}</dt>
      <dd className={highlight ? 'text-gold font-bold tabular-nums' : 'text-white font-semibold tabular-nums'}>
        {value}
      </dd>
    </div>
  );
}

export default function TeamCard({ team, onEdit, onInspect }: TeamCardProps) {
  const utilization = percentage(team.spent, team.initialPurse);

  return (
    <article className="card-sm relative overflow-hidden hover:border-gold/25 hover:-translate-y-0.5 transition-all duration-200 animate-slide-up flex flex-col">
      <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: team.primaryColor }} aria-hidden="true" />

      <header className="flex items-center gap-3">
        <Avatar src={team.logoUrl} name={team.name} size="lg" shape="rounded" color={team.primaryColor} />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-bold text-white leading-tight truncate">{team.name}</h3>
          <p className="text-xs text-muted font-medium tracking-widest">{team.shortName}</p>
        </div>
        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(team)}
            aria-label={`Edit ${team.name}`}
            title="Edit team & budget"
            className="p-1.5 rounded-lg text-muted hover:text-gold hover:bg-white/5 transition-colors flex-shrink-0"
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}
      </header>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-3 mt-5">
        <Metric
          label="Initial Points"
          value={<PointsValue amount={team.initialPurse} coinClassName="w-3.5 h-3.5" />}
        />
        <Metric
          label="Remaining Points"
          value={<PointsValue amount={team.remainingPurse} coinClassName="w-3.5 h-3.5" />}
          highlight
        />
        <Metric label="Squad" value={`${team.playersCount} / ${team.maxSquadSize}`} />
        <Metric label="Available Slots" value={`${team.availableSlots}`} />
      </dl>

      {team.iconPlayer && (
        <div className="mt-3 px-2.5 py-1.5 rounded-lg bg-gold/10 border border-gold/25 flex items-center gap-2 text-xs">
          <Crown className="w-3.5 h-3.5 text-gold flex-shrink-0" />
          <span className="text-muted">Icon:</span>
          <span className="text-white font-medium truncate">{team.iconPlayer.name}</span>
        </div>
      )}

      <div className="mt-5">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-muted">Points utilization</span>
          <span className="text-white font-semibold tabular-nums">{utilization.toFixed(0)}%</span>
        </div>
        <ProgressBar value={utilization} label={`${team.name} points utilization`} />
      </div>

      {onInspect && (
        <div className="mt-4 pt-3 border-t border-white/5">
          <button
            type="button"
            onClick={() => onInspect(team)}
            className="w-full inline-flex items-center justify-center gap-2 text-xs font-medium text-muted hover:text-gold transition-colors py-1"
          >
            <Eye className="w-3.5 h-3.5" />
            View Squad &amp; Spending History
          </button>
        </div>
      )}
    </article>
  );
}

export function TeamCardSkeleton() {
  return (
    <div className="card-sm">
      <div className="flex items-center gap-3">
        <Skeleton className="w-14 h-14 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 mt-5">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
      <Skeleton className="h-2 w-full mt-6 rounded-full" />
    </div>
  );
}
