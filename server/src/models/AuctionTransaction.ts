import { Schema, Types, model } from 'mongoose';

export type AuctionTransactionType = 'sold' | 'unsold' | 'undo';

export interface IAuctionTransaction {
  type: AuctionTransactionType;
  player: Types.ObjectId;
  serialNumber: number;
  playerName: string;
  playerRole: string;
  team: Types.ObjectId | null;
  teamName: string | null;
  teamShortName: string | null;
  amount: number;
  posterUrl: string | null;
  undone: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const auctionTransactionSchema = new Schema<IAuctionTransaction>(
  {
    type: { type: String, enum: ['sold', 'unsold', 'undo'], required: true, index: true },
    player: { type: Schema.Types.ObjectId, ref: 'Player', required: true, index: true },
    serialNumber: { type: Number, required: true },
    playerName: { type: String, required: true },
    playerRole: { type: String, required: true },
    team: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
    teamName: { type: String, default: null },
    teamShortName: { type: String, default: null },
    amount: { type: Number, default: 0, min: 0 },
    posterUrl: { type: String, default: null },
    undone: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const AuctionTransaction = model<IAuctionTransaction>(
  'AuctionTransaction',
  auctionTransactionSchema
);
