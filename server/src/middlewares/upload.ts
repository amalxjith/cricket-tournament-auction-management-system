import path from 'path';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { PLAYERS_STORAGE_DIR, ensureStorageDirs } from '../services/uploadService';

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const maxFileSizeBytes = env.MAX_FILE_SIZE_MB * 1024 * 1024;

const imageFileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (!ALLOWED_MIME_TYPES[file.mimetype]) {
    cb(new AppError('Unsupported image format. Please upload JPG, PNG, or WEBP files.', 400));
    return;
  }
  cb(null, true);
};

/**
 * Player images are stored directly on disk WITHOUT cropping or re-encoding,
 * preserving the existing common profile template intact.
 */
const playerDiskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureStorageDirs();
    cb(null, PLAYERS_STORAGE_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `${uuidv4()}${ext}`);
  },
});

export const uploadSinglePlayerImage = multer({
  storage: playerDiskStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: maxFileSizeBytes, files: 1 },
}).single('image');

/** Team logos use memoryStorage so Sharp can optimize them without cropping before saving to disk. */
export const uploadTeamLogoMiddleware = multer({
  storage: multer.memoryStorage(),
  fileFilter: imageFileFilter,
  limits: { fileSize: maxFileSizeBytes, files: 1 },
}).single('logo');
