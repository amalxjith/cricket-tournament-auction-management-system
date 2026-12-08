import { toBlob } from 'html-to-image';
import type { AuctionAnnouncement } from '@/types';

export const SIGNING_CARD_WIDTH = 1920;
export const SIGNING_CARD_HEIGHT = 1080;

export function sanitizeFilenameSegment(value: string): string {
  const cleaned = value
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'Unknown';
}

export function buildSigningCardFilename(
  announcement: Pick<AuctionAnnouncement, 'serialNumber' | 'playerName' | 'teamName'>
): string {
  const serial = String(announcement.serialNumber).padStart(3, '0');
  const player = sanitizeFilenameSegment(announcement.playerName);
  const team = sanitizeFilenameSegment(announcement.teamName ?? 'Team');
  return `SCC_Signing_${serial}_${player}_${team}.png`;
}

export function buildTeamSquadFilename(teamName: string): string {
  return `SCC_${sanitizeFilenameSegment(teamName)}_Squad.png`;
}

export async function waitForStageAssets(container: HTMLElement): Promise<void> {
  if ('fonts' in document) {
    await document.fonts.ready.catch(() => {});
  }

  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            if (typeof img.decode === 'function') {
              img.decode().catch(() => {}).finally(resolve);
            } else {
              resolve();
            }
            return;
          }
          const timer = window.setTimeout(resolve, 5000);
          const done = () => {
            window.clearTimeout(timer);
            if (typeof img.decode === 'function') {
              img.decode().catch(() => {}).finally(resolve);
            } else {
              resolve();
            }
          };
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        })
    )
  );

  // Give layout two animation frames to settle after image decoding
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
}

export async function exportSigningStageToPngBlob(stageElement: HTMLElement): Promise<Blob> {
  await waitForStageAssets(stageElement);
  const blob = await toBlob(stageElement, {
    width: SIGNING_CARD_WIDTH,
    height: SIGNING_CARD_HEIGHT,
    pixelRatio: 1,
    cacheBust: true,
    backgroundColor: '#080D18',
  });
  if (!blob) {
    throw new Error('Failed to render PNG image from the SOLD announcement card.');
  }
  return blob;
}

export interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
    startIn?: 'desktop' | 'documents' | 'downloads' | 'pictures';
  }) => Promise<FileSystemDirectoryHandle>;
}

export type SaveSigningCardResult =
  | { method: 'directory'; folderName: string; filename: string }
  | { method: 'download'; filename: string };

export async function saveSigningCardPng(
  blob: Blob,
  filename: string,
  directoryHandle?: FileSystemDirectoryHandle | null
): Promise<SaveSigningCardResult> {
  if (directoryHandle) {
    const permCapable = directoryHandle as FileSystemDirectoryHandle & {
      queryPermission?: (desc: { mode: 'readwrite' }) => Promise<PermissionState>;
      requestPermission?: (desc: { mode: 'readwrite' }) => Promise<PermissionState>;
    };
    if (typeof permCapable.queryPermission === 'function') {
      let perm = await permCapable.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted' && typeof permCapable.requestPermission === 'function') {
        perm = await permCapable.requestPermission({ mode: 'readwrite' });
      }
      if (perm !== 'granted') {
        throw new Error('Write permission was not granted for the selected output folder.');
      }
    }

    const fileHandle = await directoryHandle.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
    return { method: 'directory', folderName: directoryHandle.name, filename };
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
  return { method: 'download', filename };
}
