import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import { STORAGE_ROOT } from './uploadService';
import { logger } from '../config/logger';

export const POSTERS_STORAGE_DIR = path.join(STORAGE_ROOT, 'posters');

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatPoints(amount: number): string {
  return `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(amount))} PTS`;
}

function resolveStorageFile(urlPath: string | null | undefined): string | null {
  if (!urlPath || !urlPath.startsWith('/storage/')) return null;
  const rel = urlPath.replace(/^\/storage\//, '');
  const full = path.resolve(STORAGE_ROOT, rel);
  if (!full.startsWith(STORAGE_ROOT)) return null;
  return fs.existsSync(full) ? full : null;
}

export interface SigningPosterParams {
  tournamentName: string;
  serialNumber: number;
  playerName: string;
  playerRole: string;
  playerImageUrl: string | null;
  teamName: string;
  teamShortName: string;
  teamColor: string;
  teamLogoUrl: string | null;
  finalPrice: number;
}

/**
 * Generates a 1600x900 Stadium Premium signing poster in storage/posters/
 * using the player's existing photo (read-only, never overwriting the original)
 * and the winning team's branding.
 */
export async function generateSigningPoster(params: SigningPosterParams): Promise<string> {
  fs.mkdirSync(POSTERS_STORAGE_DIR, { recursive: true });

  const width = 1600;
  const height = 900;
  const accent = /^#[0-9A-Fa-f]{6}$/.test(params.teamColor) ? params.teamColor : '#F5B942';

  const bgSvg = `
  <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#080D18"/>
        <stop offset="55%" stop-color="#101827"/>
        <stop offset="100%" stop-color="#162235"/>
      </linearGradient>
      <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#D99A1E"/>
        <stop offset="50%" stop-color="#F5B942"/>
        <stop offset="100%" stop-color="#F9CF71"/>
      </linearGradient>
    </defs>

    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <rect x="0" y="0" width="${width}" height="10" fill="url(#gold)"/>
    <rect x="0" y="${height - 10}" width="${width}" height="10" fill="${accent}"/>

    <!-- Left photo frame -->
    <rect x="70" y="130" width="540" height="650" rx="24" fill="#0B1322" stroke="#F5B942" stroke-opacity="0.35" stroke-width="3"/>

    <!-- Top tournament bar -->
    <text x="70" y="88" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="700" fill="#F5B942" letter-spacing="4">${escapeXml(params.tournamentName.toUpperCase())}</text>
    <text x="1530" y="88" text-anchor="end" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" fill="#94A3B8" letter-spacing="3">OFFICIAL SIGNING</text>

    <!-- SOLD stamp -->
    <rect x="670" y="135" width="210" height="60" rx="12" fill="#22C55E" fill-opacity="0.18" stroke="#22C55E" stroke-width="2.5"/>
    <text x="775" y="176" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="32" font-weight="800" fill="#22C55E" letter-spacing="5">SOLD</text>

    <!-- Serial & Role -->
    <text x="905" y="175" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700" fill="#F5B942">#${String(params.serialNumber).padStart(3, '0')}  •  ${escapeXml(params.playerRole.toUpperCase())}</text>

    <!-- Player Name -->
    <text x="670" y="290" font-family="Segoe UI, Arial, sans-serif" font-size="68" font-weight="800" fill="#FFFFFF">${escapeXml(params.playerName)}</text>

    <!-- Divider -->
    <rect x="670" y="330" width="840" height="3" fill="#F5B942" fill-opacity="0.35"/>

    <!-- Winning Team Card -->
    <rect x="670" y="375" width="860" height="190" rx="20" fill="#101827" stroke="${accent}" stroke-width="3"/>
    <rect x="670" y="375" width="12" height="190" rx="6" fill="${accent}"/>
    <text x="860" y="438" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" fill="#94A3B8" letter-spacing="3">ACQUIRED BY</text>
    <text x="860" y="502" font-family="Segoe UI, Arial, sans-serif" font-size="48" font-weight="800" fill="#FFFFFF">${escapeXml(params.teamName)}</text>
    <text x="860" y="540" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" fill="#F5B942" letter-spacing="4">${escapeXml(params.teamShortName)}</text>

    <!-- Final Price Card (Points) -->
    <rect x="670" y="605" width="860" height="175" rx="20" fill="#162235" stroke="#F5B942" stroke-opacity="0.5" stroke-width="2.5"/>
    <text x="720" y="662" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" fill="#94A3B8" letter-spacing="3">FINAL AUCTION POINTS</text>
    <circle cx="748" cy="722" r="24" fill="url(#gold)" stroke="#FDE68A" stroke-width="3"/>
    <circle cx="748" cy="722" r="17" fill="none" stroke="#92400E" stroke-opacity="0.45" stroke-width="2"/>
    <text x="790" y="742" font-family="Segoe UI, Arial, sans-serif" font-size="68" font-weight="800" fill="#F5B942">${escapeXml(formatPoints(params.finalPrice))}</text>
  </svg>`;

  const composites: sharp.OverlayOptions[] = [];

  // Composite existing player photo inside left frame (fit: 'contain' preserves template without cropping)
  const playerPhotoPath = resolveStorageFile(params.playerImageUrl);
  if (playerPhotoPath) {
    try {
      const playerImgBuf = await sharp(playerPhotoPath)
        .resize(500, 610, {
          fit: 'contain',
          background: { r: 11, g: 19, b: 34, alpha: 0 },
        })
        .png()
        .toBuffer();
      composites.push({ input: playerImgBuf, left: 90, top: 150 });
    } catch (err) {
      logger.warn('Could not composite player photo into signing poster', err);
    }
  }

  // Composite winning team logo inside team card (or fallback badge)
  const teamLogoPath = resolveStorageFile(params.teamLogoUrl);
  if (teamLogoPath) {
    try {
      const logoBuf = await sharp(teamLogoPath)
        .resize(130, 130, {
          fit: 'contain',
          background: { r: 16, g: 24, b: 39, alpha: 0 },
        })
        .png()
        .toBuffer();
      composites.push({ input: logoBuf, left: 705, top: 405 });
    } catch (err) {
      logger.warn('Could not composite team logo into signing poster', err);
    }
  } else {
    const fallbackLogoSvg = Buffer.from(`
      <svg width="130" height="130" xmlns="http://www.w3.org/2000/svg">
        <rect width="130" height="130" rx="22" fill="${accent}" fill-opacity="0.2" stroke="${accent}" stroke-width="3"/>
        <text x="65" y="79" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="38" font-weight="800" fill="${accent}">${escapeXml(params.teamShortName.slice(0, 3))}</text>
      </svg>
    `);
    composites.push({ input: fallbackLogoSvg, left: 705, top: 405 });
  }

  const filename = `sold-${params.serialNumber}-${uuidv4().slice(0, 8)}.png`;
  const outputPath = path.join(POSTERS_STORAGE_DIR, filename);

  await sharp(Buffer.from(bgSvg))
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toFile(outputPath);

  return `/storage/posters/${filename}`;
}
