import { Schema, Types, model } from 'mongoose';

export interface ITeam {
  name: string;
  shortName: string;
  logoUrl: string | null;
  primaryColor: string;
  initialPurse: number;
  maxSquadSize: number;
  contactNumber: string;
  iconPlayerId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const teamSchema = new Schema<ITeam>(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 80 },
    shortName: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: 5,
    },
    logoUrl: { type: String, default: null },
    primaryColor: {
      type: String,
      default: '#F5B942',
      match: [/^#[0-9A-Fa-f]{6}$/, 'primaryColor must be a hex color like #F5B942'],
    },
    initialPurse: { type: Number, required: true, default: 30_000, min: 0 },
    maxSquadSize: { type: Number, required: true, default: 11, min: 1, max: 50 },
    contactNumber: { type: String, trim: true, default: '', maxlength: 20 },
    iconPlayerId: { type: Schema.Types.ObjectId, ref: 'Player', default: null, index: true },
  },
  { timestamps: true }
);

export const Team = model<ITeam>('Team', teamSchema);
