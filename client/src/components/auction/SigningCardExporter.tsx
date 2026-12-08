import { useRef, useState } from 'react';
import { Download, FolderOpen } from 'lucide-react';
import SccLogo from '@/components/auction/SccLogo';
import ProjectorBackground from '@/components/projector/ProjectorBackground';
import ProjectorSoldOverlay from '@/components/projector/ProjectorSoldOverlay';
import {
  SIGNING_CARD_HEIGHT,
  SIGNING_CARD_WIDTH,
  buildSigningCardFilename,
  exportSigningStageToPngBlob,
  saveSigningCardPng,
  type DirectoryPickerWindow,
} from '@/utils/signingCardExport';
import type { AuctionAnnouncement } from '@/types';

interface SigningCardExporterProps {
  announcement: AuctionAnnouncement;
  tournamentName: string;
  logoUrl?: string | null;
  backgroundUrl?: string | null;
}

/**
 * Exports the exact 1920x1080 projector SOLD announcement card as a PNG image.
 * Renders the existing ProjectorBackground + header + ProjectorSoldOverlay off-screen
 * during export so the exported PNG is independent of the admin or projector viewport.
 */
export default function SigningCardExporter({
  announcement,
  tournamentName,
  logoUrl,
  backgroundUrl,
}: SigningCardExporterProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [renderingStage, setRenderingStage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outputDir, setOutputDir] = useState<FileSystemDirectoryHandle | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const supportsDirectoryPicker =
    typeof window !== 'undefined' &&
    typeof (window as DirectoryPickerWindow).showDirectoryPicker === 'function';

  const handleChooseFolder = async () => {
    const picker = (window as DirectoryPickerWindow).showDirectoryPicker;
    if (!picker) return;
    setFeedback(null);
    try {
      const handle = await picker({
        id: 'scc-signing-cards',
        mode: 'readwrite',
        startIn: 'downloads',
      });
      setOutputDir(handle);
      setFeedback({
        type: 'success',
        message: `Output folder set to "${handle.name}".`,
      });
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : 'Could not select output folder.',
        });
      }
    }
  };

  const handleDownload = async () => {
    setBusy(true);
    setFeedback(null);
    setRenderingStage(true);

    // Wait one tick so the off-screen 1920x1080 stage mounts in the DOM
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    try {
      const stageEl = stageRef.current;
      if (!stageEl) {
        throw new Error('Export stage failed to initialize.');
      }
      const blob = await exportSigningStageToPngBlob(stageEl);
      const filename = buildSigningCardFilename(announcement);
      const result = await saveSigningCardPng(blob, filename, outputDir);
      setFeedback({
        type: 'success',
        message:
          result.method === 'directory'
            ? `Saved ${result.filename} to "${result.folderName}".`
            : `Downloaded ${result.filename} (1920×1080 PNG).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to export signing card.',
      });
    } finally {
      setRenderingStage(false);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5 pt-2">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={busy}
          className="btn-primary"
        >
          <Download className="w-4 h-4" />
          {busy ? 'Generating 1920×1080 PNG…' : 'Download Signing Card'}
        </button>

        {supportsDirectoryPicker && (
          <button
            type="button"
            onClick={() => void handleChooseFolder()}
            disabled={busy}
            className="btn-secondary"
          >
            <FolderOpen className="w-4 h-4" />
            {outputDir ? `Folder: ${outputDir.name}` : 'Select Output Folder'}
          </button>
        )}
      </div>

      {feedback && (
        <p
          role="status"
          className={
            feedback.type === 'success'
              ? 'text-xs text-success font-medium'
              : 'text-xs text-danger font-medium'
          }
        >
          {feedback.message}
        </p>
      )}

      {/* Off-screen exact 1920x1080 projector SOLD card stage (mounted only during export) */}
      {renderingStage && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-10000px',
            top: 0,
            width: `${SIGNING_CARD_WIDTH}px`,
            height: `${SIGNING_CARD_HEIGHT}px`,
            pointerEvents: 'none',
            overflow: 'hidden',
            zIndex: -1,
          }}
        >
          <div
            ref={stageRef}
            style={{ width: `${SIGNING_CARD_WIDTH}px`, height: `${SIGNING_CARD_HEIGHT}px` }}
            className="relative bg-[#080D18] text-white flex flex-col overflow-hidden select-none"
          >
            <ProjectorBackground imageUrl={backgroundUrl} />

            <div className="relative z-10 w-full h-full flex flex-col">
              <header className="flex items-center justify-between px-8 h-20 bg-bg-secondary/95 border-b border-gold/25 flex-shrink-0">
                <div className="flex items-center gap-4">
                  <SccLogo logoUrl={logoUrl} size="sm" />
                  <div>
                    <h1 className="font-display text-3xl font-bold tracking-[0.12em] text-gradient-gold uppercase leading-none">
                      {tournamentName || 'SCC PREMIER LEAGUE'}
                    </h1>
                    <p className="text-xs text-muted uppercase tracking-[0.25em] mt-1">
                      LIVE PLAYER AUCTION
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-2.5 px-5 py-1.5 rounded-full bg-success/15 border border-success/40 text-success font-display text-lg font-bold tracking-[0.2em] uppercase">
                  <span className="w-2.5 h-2.5 rounded-full bg-success" />
                  LIVE
                </span>
              </header>

              <main className="flex-1 min-h-0 flex items-center justify-center px-8 py-5 overflow-hidden">
                <ProjectorSoldOverlay announcement={announcement} staticMode />
              </main>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
