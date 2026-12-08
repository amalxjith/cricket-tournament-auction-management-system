import { Schema, model } from 'mongoose';

/** Singleton document holding tournament-wide & auction configuration. */
export interface ISettings {
  tournamentName: string;
  logoUrl: string | null;
  teamPurse: number;
  maxSquadSize: number;
  defaultBasePrice: number;
  bidIncrement: number;
  allowUnsoldReauction: boolean;
  projectorBackgroundUrl: string | null;
}

const settingsSchema = new Schema<ISettings>(
  {
    tournamentName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      default: 'SCC PREMIER LEAGUE',
    },
    logoUrl: { type: String, default: null },
    teamPurse: { type: Number, required: true, default: 30_000, min: 1 },
    maxSquadSize: { type: Number, required: true, default: 11, min: 1, max: 50 },
    defaultBasePrice: { type: Number, required: true, default: 1_000, min: 1 },
    bidIncrement: { type: Number, required: true, default: 500, min: 1 },
    allowUnsoldReauction: { type: Boolean, default: true },
    projectorBackgroundUrl: { type: String, default: null, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

export const Settings = model<ISettings>('Settings', settingsSchema);
