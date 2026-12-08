import { z } from 'zod';
import { PROJECTOR_DISPLAY_MODES } from '../models/AuctionState';

/**
 * Projector background must be a local, same-origin image path (e.g. /assets/backgrounds/x.jpg
 * or /storage/...). External URLs are rejected so the projector never depends on internet access.
 */
export const LOCAL_IMAGE_PATH_REGEX = /^\/(?!\/)[A-Za-z0-9._~\-\/%]+\.(jpe?g|png|webp|avif)$/i;

export const selectNextPlayerSchema = z.object({
  playerId: z.string().trim().min(1).optional(),
  serialNumber: z.coerce.number().int('Serial number must be a whole number').min(1).optional(),
  includeUnsold: z.boolean().optional().default(false),
});

export const placeBidSchema = z
  .object({
    teamId: z.string().trim().min(1, 'Bidding team is required'),
    /** Optional client sanity check; rejected if it differs from the backend's dynamic calculation. */
    expectedNextBid: z.coerce.number().int().positive().optional(),
  })
  .strict();

export const confirmSoldSchema = z
  .object({
    teamId: z.string().trim().min(1, 'Winning team is required'),
    finalBid: z.coerce
      .number()
      .finite('Final bid must be a valid number')
      .int('Final bid must be a whole number of points')
      .positive('Final bid must be greater than zero'),
  })
  .strict();

export const updateSettingsSchema = z
  .object({
    tournamentName: z.string().trim().min(1).max(120).optional(),
    teamPurse: z.coerce
      .number()
      .finite('Team purse must be a valid number')
      .positive('Team purse must be greater than zero')
      .optional(),
    maxSquadSize: z.coerce
      .number()
      .int('Max squad size must be a whole number')
      .min(1, 'Max squad size must be at least 1')
      .max(50, 'Max squad size cannot exceed 50')
      .optional(),
    defaultBasePrice: z.coerce
      .number()
      .finite('Base price must be a valid number')
      .positive('Base price must be greater than zero')
      .optional(),
    bidIncrement: z.coerce
      .number()
      .finite('Bid increment must be a valid number')
      .positive('Bid increment must be greater than zero')
      .optional(),
    allowUnsoldReauction: z.boolean().optional(),
    projectorBackgroundUrl: z
      .string()
      .trim()
      .max(300)
      .refine((v) => v === '' || (LOCAL_IMAGE_PATH_REGEX.test(v) && !v.includes('..')), {
        message:
          'Background must be a local image path starting with "/" (e.g. /assets/backgrounds/stadium-default.jpg). External URLs are not allowed.',
      })
      .transform((v) => (v === '' ? null : v))
      .nullable()
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'At least one setting field must be provided',
  });

export const setPresentationSchema = z
  .object({
    mode: z.enum(PROJECTOR_DISPLAY_MODES, {
      errorMap: () => ({ message: `mode must be one of: ${PROJECTOR_DISPLAY_MODES.join(', ')}` }),
    }),
  })
  .strict();

export const resetAuctionSchema = z
  .object({
    confirmation: z
      .string()
      .trim()
      .refine((v) => v === 'RESET AUCTION', {
        message: 'Type RESET AUCTION to confirm resetting the auction.',
      }),
  })
  .strict();

export type SelectNextPlayerInput = z.infer<typeof selectNextPlayerSchema>;
export type PlaceBidInput = z.infer<typeof placeBidSchema>;
export type ConfirmSoldInput = z.infer<typeof confirmSoldSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type SetPresentationInput = z.infer<typeof setPresentationSchema>;
export type ResetAuctionInput = z.infer<typeof resetAuctionSchema>;
