import { z } from 'zod';
import { isValidPhoneNumber } from './playerValidator';

const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

const teamContactNumberField = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => (val === null || val === undefined ? '' : val.trim()))
  .refine((val) => val.length <= 20, {
    message: 'Contact Number is too long (max 20 characters)',
  })
  .refine(isValidPhoneNumber, {
    message: 'Enter a valid 10-digit Indian mobile number (optional +91) or international phone number',
  });

export const createTeamSchema = z.object({
  name: z.string().trim().min(1, 'Team name is required').max(80, 'Team name is too long'),
  shortName: z
    .string()
    .trim()
    .min(2, 'Short name must be 2–5 characters')
    .max(5, 'Short name must be 2–5 characters')
    .transform((v) => v.toUpperCase()),
  primaryColor: z.string().trim().regex(hexColorRegex, 'Team color must be a valid hex code like #F5B942').default('#F5B942'),
  initialPurse: z.coerce
    .number()
    .finite('Initial purse must be a valid number')
    .positive('Initial purse must be greater than zero')
    .default(30_000),
  maxSquadSize: z.coerce
    .number()
    .int('Max squad size must be a whole number')
    .min(1, 'Max squad size must be at least 1')
    .max(50, 'Max squad size cannot exceed 50')
    .default(11),
  contactNumber: teamContactNumberField.optional().default(''),
  logoUrl: z.string().trim().nullable().optional().default(null),
});

export const updateTeamSchema = z
  .object({
    name: z.string().trim().min(1, 'Team name cannot be empty').max(80).optional(),
    shortName: z
      .string()
      .trim()
      .min(2, 'Short name must be 2–5 characters')
      .max(5, 'Short name must be 2–5 characters')
      .transform((v) => v.toUpperCase())
      .optional(),
    primaryColor: z.string().trim().regex(hexColorRegex, 'Team color must be a valid hex code like #F5B942').optional(),
    initialPurse: z.coerce.number().min(0, 'Initial purse cannot be negative').optional(),
    maxSquadSize: z.coerce.number().int().min(1).max(50).optional(),
    contactNumber: teamContactNumberField.optional(),
    logoUrl: z.string().trim().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export type CreateTeamInput = z.infer<typeof createTeamSchema>;
export type UpdateTeamInput = z.infer<typeof updateTeamSchema>;
