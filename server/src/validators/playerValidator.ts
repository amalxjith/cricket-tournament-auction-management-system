import { z } from 'zod';
import {
  BATTING_STYLES,
  BOWLING_STYLES,
  PLAYER_ROLES,
  PLAYER_STATUSES,
} from '../models/Player';

const optionalNonNegativeNumber = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === '' || val === null || val === undefined) return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : NaN;
  })
  .refine((val) => val === null || (!Number.isNaN(val) && val >= 0), {
    message: 'Must be a non-negative number',
  });

const optionalNonNegativeInt = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === '' || val === null || val === undefined) return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : NaN;
  })
  .refine((val) => val === null || (Number.isInteger(val) && val >= 0), {
    message: 'Must be a non-negative whole number',
  });

const optionalShortText = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined) return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  .refine((val) => val === null || val.length <= 20, {
    message: 'Value is too long (max 20 characters)',
  });

/**
 * Validates a phone number string.
 * Supports Indian mobile numbers with optional +91 / 91 / 0 prefix (e.g. "+91 9876543210",
 * "9876543210", "+91-98765-43210") as well as standard E.164 international numbers.
 * Empty string is allowed so legacy player records without a contact number remain valid.
 */
export function isValidPhoneNumber(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (!/^[+\d\s\-()]+$/.test(trimmed)) return false;
  const compact = trimmed.replace(/[\s\-()]/g, '');

  // Indian mobile with explicit +91, 91, or leading 0
  if (compact.startsWith('+91')) {
    return /^\+91[6-9]\d{9}$/.test(compact);
  }
  if (compact.startsWith('91') && compact.length === 12) {
    return /^91[6-9]\d{9}$/.test(compact);
  }
  if (compact.startsWith('0') && compact.length === 11) {
    return /^0[6-9]\d{9}$/.test(compact);
  }
  // Standard 10-digit Indian mobile number
  if (/^\d{10}$/.test(compact)) {
    return /^[6-9]\d{9}$/.test(compact);
  }
  // General international E.164 phone number (non-+91)
  return /^\+[1-9]\d{7,14}$/.test(compact);
}

const contactNumberField = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => (val === null || val === undefined ? '' : val.trim()))
  .refine((val) => val.length <= 20, {
    message: 'Contact Number is too long (max 20 characters)',
  })
  .refine(isValidPhoneNumber, {
    message: 'Enter a valid 10-digit Indian mobile number (optional +91) or international phone number',
  });

export const playerStatisticsSchema = z
  .object({
    matchesPlayed: optionalNonNegativeInt.optional(),
    totalRuns: optionalNonNegativeInt.optional(),
    highestScore: optionalShortText.optional(),
    battingAverage: optionalNonNegativeNumber.optional(),
    battingStrikeRate: optionalNonNegativeNumber.optional(),
    totalWickets: optionalNonNegativeInt.optional(),
    bestBowlingFigures: optionalShortText.optional(),
    bowlingEconomy: optionalNonNegativeNumber.optional(),
  })
  .optional();

export const createPlayerSchema = z.object({
  serialNumber: z.coerce
    .number()
    .int('Serial Number must be a whole number')
    .min(1, 'Serial Number must be at least 1'),
  name: z.string().trim().min(1, 'Player Name is required').max(100, 'Player Name is too long'),
  playerRole: z.enum(PLAYER_ROLES, {
    errorMap: () => ({ message: `Player Role must be one of: ${PLAYER_ROLES.join(', ')}` }),
  }),
  battingStyle: z.enum(BATTING_STYLES, {
    errorMap: () => ({ message: `Batting Style must be one of: ${BATTING_STYLES.join(', ')}` }),
  }),
  bowlingStyle: z.enum(BOWLING_STYLES, {
    errorMap: () => ({ message: `Bowling Style must be one of: ${BOWLING_STYLES.join(', ')}` }),
  }),
  place: z.string().trim().max(100, 'Place is too long').optional().default(''),
  currentPlayingTeam: z
    .string()
    .trim()
    .max(100, 'Current Playing Team is too long')
    .optional()
    .default(''),
  contactNumber: contactNumberField.optional().default(''),
  basePrice: z.coerce
    .number()
    .finite('Base price must be a valid number')
    .min(0, 'Base price cannot be negative')
    .optional()
    .default(0),
  status: z.enum(PLAYER_STATUSES).optional().default('pending'),
  imageUrl: z.string().trim().nullable().optional().default(null),
  statistics: playerStatisticsSchema.default({}),
});

export const updatePlayerSchema = z
  .object({
    serialNumber: z.coerce.number().int('Serial Number must be a whole number').min(1).optional(),
    name: z.string().trim().min(1, 'Player Name cannot be empty').max(100).optional(),
    playerRole: z.enum(PLAYER_ROLES).optional(),
    battingStyle: z.enum(BATTING_STYLES).optional(),
    bowlingStyle: z.enum(BOWLING_STYLES).optional(),
    place: z.string().trim().max(100).optional(),
    currentPlayingTeam: z.string().trim().max(100).optional(),
    contactNumber: contactNumberField.optional(),
    basePrice: z.coerce
      .number()
      .finite('Base price must be a valid number')
      .min(0, 'Base price cannot be negative')
      .optional(),
    status: z.enum(PLAYER_STATUSES).optional(),
    imageUrl: z.string().trim().nullable().optional(),
    statistics: playerStatisticsSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const assignIconPlayerSchema = z.object({
  teamId: z.string().trim().min(1, 'Target team is required'),
  replaceExisting: z.boolean().optional().default(false),
});

export type CreatePlayerInput = z.infer<typeof createPlayerSchema>;
export type UpdatePlayerInput = z.infer<typeof updatePlayerSchema>;
export type AssignIconPlayerInput = z.infer<typeof assignIconPlayerSchema>;
