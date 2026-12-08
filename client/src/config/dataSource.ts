export type DataSource = 'api' | 'preview';

/**
 * Where the admin UI reads data from.
 * - "api" (default): real backend endpoints.
 * - "preview": temporary sample data in src/preview – never persisted, UI preview only.
 */
export const DATA_SOURCE: DataSource =
  import.meta.env.VITE_DATA_SOURCE === 'preview' ? 'preview' : 'api';

export const IS_PREVIEW = DATA_SOURCE === 'preview';

export const APP_NAME = import.meta.env.VITE_APP_NAME ?? 'Cricket Auction';
