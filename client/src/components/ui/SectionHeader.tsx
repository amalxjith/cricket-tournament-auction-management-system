import type { ReactNode } from 'react';

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export default function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <div>
        <h2 className="section-title flex items-center gap-2">
          <span className="w-1 h-5 rounded-full bg-gold" aria-hidden="true" />
          {title}
        </h2>
        {description && <p className="text-muted text-sm mt-0.5">{description}</p>}
      </div>
      {action}
    </div>
  );
}
