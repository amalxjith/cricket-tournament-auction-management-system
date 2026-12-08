import { cn } from '@/utils/cn';

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface FilterTabsProps<T extends string> {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}

export default function FilterTabs<T extends string>({ options, value, onChange, label }: FilterTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-bg-secondary border border-white/5"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors duration-200',
              active ? 'bg-gold text-background' : 'text-muted hover:text-white hover:bg-white/5'
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  'text-xs px-1.5 py-px rounded tabular-nums',
                  active ? 'bg-background/20' : 'bg-white/5'
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
