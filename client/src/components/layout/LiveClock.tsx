import { useEffect, useState } from 'react';

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
});

export default function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <time dateTime={now.toISOString()} className="hidden md:flex flex-col items-end leading-tight">
      <span className="text-white text-sm font-semibold tabular-nums">{timeFormatter.format(now)}</span>
      <span className="text-muted text-[11px]">{dateFormatter.format(now)}</span>
    </time>
  );
}
