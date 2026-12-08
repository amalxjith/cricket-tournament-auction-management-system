import type { ReactNode } from 'react';
import type { Tone } from '@/config/status';

interface BadgeProps {
  children: ReactNode;
  variant?: Tone;
}

const VARIANTS: Record<Tone, string> = {
  gold: 'badge-gold',
  success: 'badge-success',
  danger: 'badge-danger',
  muted: 'badge-muted',
};

export default function Badge({ children, variant = 'muted' }: BadgeProps) {
  return <span className={VARIANTS[variant]}>{children}</span>;
}
