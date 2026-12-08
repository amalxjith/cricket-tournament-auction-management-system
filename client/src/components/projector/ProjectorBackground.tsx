import { useEffect, useMemo, useState } from 'react';
import {
  PROJECTOR_BG_IMAGE_OPACITY,
  PROJECTOR_BG_OVERLAY_OPACITY,
  getProjectorBackgroundCandidates,
} from '@/config/projector';

interface ProjectorBackgroundProps {
  /** Admin-configured background (settings.projectorBackgroundUrl). */
  imageUrl?: string | null;
}

/**
 * Full-screen 16:9 stadium backdrop shared by every projector screen.
 *
 * Layers (bottom → top), all `pointer-events-none` and behind content (`-z` stack):
 *   1. Solid navy base (#080D18)
 *   2. Stadium photograph – the ONLY layer with reduced opacity
 *   3. Dark navy overlay for readability
 *   4. Soft gold floodlight aura + edge vignette
 *
 * The content container is never faded. If every configured image fails to load,
 * a pure-CSS floodlight backdrop is shown instead (works fully offline).
 */
export default function ProjectorBackground({ imageUrl }: ProjectorBackgroundProps) {
  const candidates = useMemo(() => getProjectorBackgroundCandidates(imageUrl), [imageUrl]);
  const [index, setIndex] = useState(0);

  // Restart the fallback chain whenever the configured background changes
  useEffect(() => setIndex(0), [candidates]);

  const src = candidates[index];

  return (
    <div
      aria-hidden="true"
      data-testid="projector-background"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#080D18]"
    >
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          decoding="async"
          draggable={false}
          onError={() => setIndex((i) => i + 1)}
          className="absolute inset-0 w-full h-full object-cover object-center select-none"
          style={{ opacity: PROJECTOR_BG_IMAGE_OPACITY }}
        />
      ) : (
        // CSS-only fallback: stadium floodlight glows + pitch-green horizon
        <div
          data-testid="projector-background-fallback"
          className="absolute inset-0"
          style={{
            opacity: PROJECTOR_BG_IMAGE_OPACITY * 2,
            background: [
              'radial-gradient(ellipse 18% 22% at 12% 10%, rgba(255,255,255,0.55), transparent 70%)',
              'radial-gradient(ellipse 18% 22% at 88% 10%, rgba(255,255,255,0.55), transparent 70%)',
              'radial-gradient(ellipse 12% 16% at 38% 22%, rgba(255,255,255,0.35), transparent 70%)',
              'radial-gradient(ellipse 12% 16% at 62% 22%, rgba(255,255,255,0.35), transparent 70%)',
              'radial-gradient(ellipse 70% 38% at 50% 78%, rgba(34,139,34,0.55), transparent 75%)',
            ].join(','),
          }}
        />
      )}

      {/* Dark navy overlay (content readability) */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, rgba(8,13,24,${PROJECTOR_BG_OVERLAY_OPACITY}) 0%, rgba(8,13,24,${Math.max(
            PROJECTOR_BG_OVERLAY_OPACITY - 0.18,
            0
          )}) 45%, rgba(8,13,24,${PROJECTOR_BG_OVERLAY_OPACITY}) 100%)`,
        }}
      />

      {/* Gold floodlight aura + vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 45% at 50% 38%, rgba(245,185,66,0.08) 0%, transparent 70%), radial-gradient(ellipse 120% 100% at 50% 50%, transparent 55%, rgba(4,7,14,0.65) 100%)',
        }}
      />
    </div>
  );
}
