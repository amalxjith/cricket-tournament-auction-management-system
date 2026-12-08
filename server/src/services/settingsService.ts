import mongoose from 'mongoose';
import { AuctionState } from '../models/AuctionState';
import { Settings } from '../models/Settings';
import { Team } from '../models/Team';
import { AppError } from '../utils/AppError';
import type { TournamentSettingsDTO } from '../types/dto';
import type { UpdateSettingsInput } from '../validators/auctionValidator';
import { listTeams } from './teamService';

const DEFAULTS: TournamentSettingsDTO = {
  tournamentName: 'SCC PREMIER LEAGUE',
  logoUrl: null,
  teamPurse: 30_000,
  maxSquadSize: 11,
  defaultBasePrice: 1_000,
  bidIncrement: 500,
  allowUnsoldReauction: true,
  projectorBackgroundUrl: null,
};

export async function getTournamentSettings(): Promise<TournamentSettingsDTO> {
  const doc = await Settings.findOne().lean();
  return {
    tournamentName: doc?.tournamentName ?? DEFAULTS.tournamentName,
    logoUrl: doc?.logoUrl ?? DEFAULTS.logoUrl,
    teamPurse: doc?.teamPurse ?? DEFAULTS.teamPurse,
    maxSquadSize: doc?.maxSquadSize ?? DEFAULTS.maxSquadSize,
    defaultBasePrice: doc?.defaultBasePrice ?? DEFAULTS.defaultBasePrice,
    bidIncrement: doc?.bidIncrement ?? DEFAULTS.bidIncrement,
    allowUnsoldReauction: doc?.allowUnsoldReauction ?? DEFAULTS.allowUnsoldReauction,
    projectorBackgroundUrl: doc?.projectorBackgroundUrl ?? DEFAULTS.projectorBackgroundUrl,
  };
}

export async function updateTournamentSettings(
  input: UpdateSettingsInput
): Promise<TournamentSettingsDTO> {
  const hasAuctionRuleChange =
    input.teamPurse !== undefined ||
    input.maxSquadSize !== undefined ||
    input.defaultBasePrice !== undefined ||
    input.bidIncrement !== undefined ||
    input.allowUnsoldReauction !== undefined;

  if (hasAuctionRuleChange) {
    const auction = await AuctionState.findOne({ key: 'singleton' }).lean();
    if (auction && (auction.status === 'live' || auction.status === 'paused')) {
      throw new AppError(
        'Cannot change auction configuration (team purse, squad size, base price, or bid increment) while an auction is active.',
        409
      );
    }
  }

  // Validate team purse & squad size against current team rosters before applying
  if (input.teamPurse !== undefined || input.maxSquadSize !== undefined) {
    const teams = await listTeams();
    for (const team of teams) {
      if (input.teamPurse !== undefined && input.teamPurse < team.spent) {
        throw new AppError(
          `Team purse cannot be lower than ${team.name}'s current spend (${team.spent.toLocaleString('en-IN')} points).`,
          409
        );
      }
      if (input.maxSquadSize !== undefined && input.maxSquadSize < team.playersCount) {
        throw new AppError(
          `Max squad size cannot be lower than ${team.name}'s current squad size (${team.playersCount}).`,
          409
        );
      }
    }
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      let doc = await Settings.findOne().session(session);
      if (!doc) {
        doc = new Settings({ ...DEFAULTS });
      }
      if (input.tournamentName !== undefined) doc.tournamentName = input.tournamentName;
      if (input.teamPurse !== undefined) doc.teamPurse = input.teamPurse;
      if (input.maxSquadSize !== undefined) doc.maxSquadSize = input.maxSquadSize;
      if (input.defaultBasePrice !== undefined) doc.defaultBasePrice = input.defaultBasePrice;
      if (input.bidIncrement !== undefined) doc.bidIncrement = input.bidIncrement;
      if (input.allowUnsoldReauction !== undefined) {
        doc.allowUnsoldReauction = input.allowUnsoldReauction;
      }
      if (input.projectorBackgroundUrl !== undefined) {
        doc.projectorBackgroundUrl = input.projectorBackgroundUrl;
      }
      await doc.save({ session });

      // Sync team purse & squad capacity across teams when configured before auction starts
      const teamUpdate: Record<string, number> = {};
      if (input.teamPurse !== undefined) teamUpdate.initialPurse = input.teamPurse;
      if (input.maxSquadSize !== undefined) teamUpdate.maxSquadSize = input.maxSquadSize;
      if (Object.keys(teamUpdate).length > 0) {
        await Team.updateMany({}, { $set: teamUpdate }, { session });
      }
    });
  } finally {
    await session.endSession();
  }

  return getTournamentSettings();
}
