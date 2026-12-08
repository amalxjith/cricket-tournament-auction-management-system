import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';

export const STORAGE_ROOT = path.resolve(__dirname, '../../', env.STORAGE_PATH);
export const PLAYERS_STORAGE_DIR = path.join(STORAGE_ROOT, 'players');
export const TEAMS_STORAGE_DIR = path.join(STORAGE_ROOT, 'teams');

/** Ensure local storage directories exist before handling uploads. */
export function ensureStorageDirs(): void {
  fs.mkdirSync(PLAYERS_STORAGE_DIR, { recursive: true });
  fs.mkdirSync(TEAMS_STORAGE_DIR, { recursive: true });
}

/**
 * Save a team logo to storage/teams/ using Sharp without cropping.
 * Keeps aspect ratio intact and caps dimensions at 512x512.
 */
export async function saveTeamLogo(buffer: Buffer): Promise<{ filename: string; imageUrl: string }> {
  ensureStorageDirs();
  const filename = `${uuidv4()}.webp`;
  const outputPath = path.join(TEAMS_STORAGE_DIR, filename);

  await sharp(buffer)
    .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90 })
    .toFile(outputPath);

  return {
    filename,
    imageUrl: `/storage/teams/${filename}`,
  };
}

/** Safely delete a previously uploaded file inside STORAGE_ROOT if it exists. */
export async function deleteStoredFile(imageUrl: string | null | undefined): Promise<void> {
  if (!imageUrl || !imageUrl.startsWith('/storage/')) return;
  const relativePath = imageUrl.replace(/^\/storage\//, '');
  const resolved = path.resolve(STORAGE_ROOT, relativePath);

  // Guard against path traversal outside STORAGE_ROOT
  if (!resolved.startsWith(STORAGE_ROOT)) return;

  try {
    await fs.promises.unlink(resolved);
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw err;
    }
  }
}
