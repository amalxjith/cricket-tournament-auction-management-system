import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { Tone } from '@/config/status';
import { cn } from '@/utils/cn';
import Skeleton from './Skeleton';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  hint?: string;
}

const TONES: Record<Tone, string> = {
  gold: 'bg-gold/10 border-gold/20 text-gold',
  success: 'bg-success/10 border-success/20 text-success',
  danger: 'bg-danger/10 border-danger/20 text-danger',
  muted: 'bg-white/5 border-white/10 text-muted',
};

export default function StatCard({ label, value, icon: Icon, tone = 'gold', hint }: StatCardProps) {
  return (
    <div className="card-sm flex items-start gap-4 hover:border-white/10 transition-colors duration-200">
      <div className={cn('w-11 h-11 rounded-lg border flex items-center justify-center flex-shrink-0', TONES[tone])}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-muted text-xs font-medium uppercase tracking-wider truncate">{label}</p>
        <div className="text-white text-2xl font-bold font-display tabular-nums leading-tight mt-0.5 truncate">
          {value}
        </div>
        {hint && <p className="text-muted text-xs mt-0.5 truncate">{hint}</p>}
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="card-sm flex items-start gap-4">
      <Skeleton className="w-11 h-11 rounded-lg" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-6 w-16" />
      </div>
    </div>
  );
}
