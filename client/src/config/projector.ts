/**
 * Projector background configuration.
 *
 * Resolution order (first one that loads wins):
 *   1. Admin setting  `settings.projectorBackgroundUrl`   (Settings page)
 *   2. Project config `VITE_PROJECTOR_BACKGROUND_URL`      (client/.env)
 *   3. Bundled default `/assets/backgrounds/stadium-default.jpg`
 *   4. Pure CSS stadium-floodlight fallback (no image)
 *
 * All values must be LOCAL same-origin paths so the projector works fully offline.
 */
export const DEFAULT_PROJECTOR_BACKGROUND_URL = '/assets/backgrounds/stadium-default.jpg';

/** Opacity of the stadium photograph itself (15–20%). */
export const PROJECTOR_BG_IMAGE_OPACITY = 0.18;

/** Opacity of the dark navy overlay layered above the photograph (75–80%). */
export const PROJECTOR_BG_OVERLAY_OPACITY = 0.78;

/** Accepts only local, same-origin paths (rejects http(s)://, //host, data:, javascript:). */
export function isLocalAssetPath(value: string | null | undefined): value is string {
  if (!value) return false;
  const v = value.trim();
  return v.startsWith('/') && !v.startsWith('//') && !v.includes('..');
}

export function getProjectorBackgroundCandidates(settingUrl?: string | null): string[] {
  const envUrl =
    typeof import.meta !== 'undefined' ? import.meta.env?.VITE_PROJECTOR_BACKGROUND_URL : undefined;
  const candidates = [
    settingUrl,
    envUrl,
    DEFAULT_PROJECTOR_BACKGROUND_URL,
  ].filter(isLocalAssetPath);
  return Array.from(new Set(candidates.map((c) => c.trim())));
}
