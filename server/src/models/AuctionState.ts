import { Schema, Types, model } from 'mongoose';

export type AuctionLifecycleStatus = 'idle' | 'live' | 'paused' | 'completed';
export type AuctionPhase = 'waiting' | 'player-selected' | 'bidding' | 'sold' | 'unsold';

/**
 * Admin-selected projector screen mode.
 * - LIVE_AUCTION: projector follows the auction (live / sold / unsold screens are derived).
 * - LOADING: forces the SCC loading screen without touching any auction data.
 * - TEAM_SQUADS: shows all 8 teams and their signed players on one screen.
 * - THANK_YOU: forces the closing thank-you screen without touching any auction data.
 */
export const PROJECTOR_DISPLAY_MODES = ['LIVE_AUCTION', 'LOADING', 'TEAM_SQUADS', 'THANK_YOU'] as const;
export type ProjectorDisplayMode = (typeof PROJECTOR_DISPLAY_MODES)[number];

export interface IProjectorPresentation {
  mode: ProjectorDisplayMode;
  /** Monotonic counter incremented on every presentation change. */
  version: number;
  updatedAt: Date | null;
  updatedBy: string | null;
}

export interface IBidEntry {
  teamId: Types.ObjectId;
  teamName: string;
  teamShortName: string;
  amount: number;
  timestamp: Date;
}

export interface IAnnouncement {
  type: 'sold' | 'unsold';
  playerId: Types.ObjectId;
  serialNumber: number;
  playerName: string;
  playerRole: string;
  playerImageUrl: string | null;
  teamId: Types.ObjectId | null;
  teamName: string | null;
  teamShortName: string | null;
  teamLogoUrl: string | null;
  teamColor: string | null;
  finalPrice: number | null;
  posterUrl: string | null;
  timestamp: Date;
}

export interface IAuctionState {
  key: 'singleton';
  status: AuctionLifecycleStatus;
  phase: AuctionPhase;
  currentPlayer: Types.ObjectId | null;
  basePrice: number;
  currentBid: number;
  highestBidder: Types.ObjectId | null;
  bidCount: number;
  bidHistory: IBidEntry[];
  lastAnnouncement: IAnnouncement | null;
  presentation: IProjectorPresentation;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const bidEntrySchema = new Schema<IBidEntry>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
    teamName: { type: String, required: true },
    teamShortName: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const announcementSchema = new Schema<IAnnouncement>(
  {
    type: { type: String, enum: ['sold', 'unsold'], required: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'Player', required: true },
    serialNumber: { type: Number, required: true },
    playerName: { type: String, required: true },
    playerRole: { type: String, required: true },
    playerImageUrl: { type: String, default: null },
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
    teamName: { type: String, default: null },
    teamShortName: { type: String, default: null },
    teamLogoUrl: { type: String, default: null },
    teamColor: { type: String, default: null },
    finalPrice: { type: Number, default: null },
    posterUrl: { type: String, default: null },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const presentationSchema = new Schema<IProjectorPresentation>(
  {
    mode: { type: String, enum: PROJECTOR_DISPLAY_MODES, default: 'LIVE_AUCTION' },
    version: { type: Number, default: 0, min: 0 },
    updatedAt: { type: Date, default: null },
    updatedBy: { type: String, default: null },
  },
  { _id: false }
);

const auctionStateSchema = new Schema<IAuctionState>(
  {
    key: { type: String, default: 'singleton', unique: true, immutable: true },
    status: {
      type: String,
      enum: ['idle', 'live', 'paused', 'completed'],
      default: 'idle',
    },
    phase: {
      type: String,
      enum: ['waiting', 'player-selected', 'bidding', 'sold', 'unsold'],
      default: 'waiting',
    },
    currentPlayer: { type: Schema.Types.ObjectId, ref: 'Player', default: null },
    basePrice: { type: Number, default: 0, min: 0 },
    currentBid: { type: Number, default: 0, min: 0 },
    highestBidder: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
    bidCount: { type: Number, default: 0, min: 0 },
    bidHistory: { type: [bidEntrySchema], default: [] },
    lastAnnouncement: { type: announcementSchema, default: null },
    presentation: { type: presentationSchema, default: () => ({}) },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const AuctionState = model<IAuctionState>('AuctionState', auctionStateSchema);
