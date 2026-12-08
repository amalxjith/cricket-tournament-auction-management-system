import { FlaskConical } from 'lucide-react';
import { IS_PREVIEW } from '@/config/dataSource';

/** Persistent notice so preview sample data is never mistaken for real data. */
export default function PreviewBanner() {
  if (!IS_PREVIEW) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-3 px-4 sm:px-6 py-2.5 bg-gold/10 border-b border-gold/25 text-sm"
    >
      <FlaskConical className="w-4 h-4 text-gold flex-shrink-0" />
      <p className="text-gold-light">
        <span className="font-semibold">Preview mode:</span>{' '}
        <span className="text-muted">
          showing temporary sample data — nothing is saved. Set <code className="text-gold">VITE_DATA_SOURCE=api</code>{' '}
          to use the backend.
        </span>
      </p>
    </div>
  );
}
