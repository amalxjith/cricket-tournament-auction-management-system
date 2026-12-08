import { Schema, Types, model } from 'mongoose';

export const PLAYER_ROLES = ['Batter', 'Bowler', 'All-rounder'] as const;
export const PLAYER_STATUSES = ['pending', 'sold', 'unsold'] as const;
export const PLAYER_LIFECYCLE_STATUSES = ['PENDING', 'SOLD', 'UNSOLD', 'ICON'] as const;

export const BATTING_STYLES = ['Right-hand bat', 'Left-hand bat'] as const;

export const BOWLING_STYLES = ['Right Arm', 'Left Arm'] as const;

export type PlayerRole = (typeof PLAYER_ROLES)[number];
export type PlayerStatus = (typeof PLAYER_STATUSES)[number];
export type PlayerLifecycleStatus = (typeof PLAYER_LIFECYCLE_STATUSES)[number];
export type BattingStyle = (typeof BATTING_STYLES)[number];
export type BowlingStyle = (typeof BOWLING_STYLES)[number];

/**
 * Cricket performance statistics — stored separately from auction transaction fields.
 * All fields are optional.
 */
export interface IPlayerStatistics {
  matchesPlayed?: number | null;
  totalRuns?: number | null;
  highestScore?: string | null;
  battingAverage?: number | null;
  battingStrikeRate?: number | null;
  totalWickets?: number | null;
  bestBowlingFigures?: string | null;
  bowlingEconomy?: number | null;
}

export interface IPlayer {
  serialNumber: number;
  name: string;
  playerRole: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  place: string;
  currentPlayingTeam: string;
  contactNumber: string;
  imageUrl: string | null;
  statistics: IPlayerStatistics;
  // Auction fields (kept separate from player statistics)
  basePrice: number;
  soldPrice: number | null;
  status: PlayerStatus;
  playerStatus: PlayerLifecycleStatus;
  isIconPlayer: boolean;
  assignedTeamId: Types.ObjectId | null;
  team: Types.ObjectId | null;
  soldAt: Date | null;
  // Legacy compatibility fields (migrated automatically on startup)
  playerNumber?: number;
  category?: string;
  createdAt: Date;
  updatedAt: Date;
}

const playerStatisticsSchema = new Schema<IPlayerStatistics>(
  {
    matchesPlayed: { type: Number, default: null, min: 0 },
    totalRuns: { type: Number, default: null, min: 0 },
    highestScore: { type: String, trim: true, default: null, maxlength: 20 },
    battingAverage: { type: Number, default: null, min: 0 },
    battingStrikeRate: { type: Number, default: null, min: 0 },
    totalWickets: { type: Number, default: null, min: 0 },
    bestBowlingFigures: { type: String, trim: true, default: null, maxlength: 20 },
    bowlingEconomy: { type: Number, default: null, min: 0 },
  },
  { _id: false }
);

const playerSchema = new Schema<IPlayer>(
  {
    serialNumber: { type: Number, required: true, unique: true, min: 1 },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    playerRole: { type: String, enum: PLAYER_ROLES, required: true },
    battingStyle: { type: String, trim: true, default: 'Right-hand bat', maxlength: 60 },
    bowlingStyle: { type: String, trim: true, default: 'Right Arm', maxlength: 60 },
    place: { type: String, trim: true, default: '', maxlength: 100 },
    currentPlayingTeam: { type: String, trim: true, default: '', maxlength: 100 },
    contactNumber: { type: String, trim: true, default: '', maxlength: 20 },
    imageUrl: { type: String, default: null },
    statistics: { type: playerStatisticsSchema, default: () => ({}) },
    // Auction transaction / status fields
    basePrice: { type: Number, default: 0, min: 0 },
    soldPrice: { type: Number, default: null, min: 0 },
    status: { type: String, enum: PLAYER_STATUSES, default: 'pending', index: true },
    playerStatus: { type: String, enum: PLAYER_LIFECYCLE_STATUSES, default: 'PENDING', index: true },
    isIconPlayer: { type: Boolean, default: false, index: true },
    assignedTeamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null, index: true },
    team: { type: Schema.Types.ObjectId, ref: 'Team', default: null, index: true },
    soldAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Player = model<IPlayer>('Player', playerSchema);
