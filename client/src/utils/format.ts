const pointsFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/** Formats integer auction points (e.g. "30,000", "24,500", "500"). */
export function formatPoints(amount: number): string {
  const value = Number.isFinite(amount) ? Math.round(amount) : 0;
  return pointsFormatter.format(value);
}

/** Alias kept for existing callers — returns integer points without any currency symbol. */
export function formatCurrency(amount: number): string {
  return formatPoints(amount);
}

/** Alias kept for existing callers — returns integer points without L/Cr or currency symbols. */
export function formatCompactCurrency(amount: number): string {
  return formatPoints(amount);
}

/** Percentage clamped to 0–100; returns 0 when total is 0. */
export function percentage(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, (part / total) * 100));
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}
