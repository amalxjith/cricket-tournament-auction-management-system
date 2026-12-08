import { cn } from '@/utils/cn';

interface SkeletonProps {
  className?: string;
}

/** Shimmering placeholder block shown while content loads. */
export default function Skeleton({ className }: SkeletonProps) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-white/[0.06]', className)} />;
}
