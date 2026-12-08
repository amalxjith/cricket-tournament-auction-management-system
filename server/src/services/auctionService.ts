import mongoose, { Types } from 'mongoose';
import {
  AuctionState,
  IAuctionState,
  type ProjectorDisplayMode,
} from '../models/AuctionState';
import { AuctionTransaction } from '../models/AuctionTransaction';
import { Player } from '../models/Player';
import { Team } from '../models/Team';
import { getDashboardStats } from './dashboardService';
import { getPlayerById } from './playerService';
import { listTeams } from './teamService';
import { getTournamentSettings } from './settingsService';
import { generateSigningPoster } from './posterService';
import { emitAuctionEvent } from '../config/socket';
import { AppError } from '../utils/AppError';
import { calculateTeamBidLimit, MIN_PLAYER_RESERVE_POINTS } from '../utils/reserve';
import { nextRevision, SERVER_INSTANCE_ID } from '../utils/revision';
import { logger } from '../config/logger';
import type {
  AuctionSnapshotDTO,
  AuctionTransactionDTO,
  PlayerDTO,
  ProjectorPresentationState,
  TeamDTO,
} from '../types/dto';
import type {
  ConfirmSoldInput,
  PlaceBidInput,
  SelectNextPlayerInput,
} from '../validators/auctionValidator';

export const DEFAULT_BASE_PRICE_POINTS = 1_000;

/**
 * Authoritative dynamic bidding increment rules:
 * - 1,000 – 1,999 points: +100 points
 * - 2,000 – 2,999 points: +200 points
 * - 3,000+ points:        +500 points
 */
export function getDynamicBidIncrement(currentBid: number): number {
  if (currentBid >= 3_000) return 500;
  if (currentBid >= 2_000) return 200;
  return 100;
}

/**
 * Computes the next valid bid and increment.
 * Opening bid (currentBid === 0) starts at the player's base price (default 1,000 points).
 */
export function calculateNextBid(
  currentBid: number,
  basePrice: number
): { nextBid: number; increment: number } {
  const openingBid = basePrice > 0 ? basePrice : DEFAULT_BASE_PRICE_POINTS;
  if (currentBid <= 0) {
    return { nextBid: openingBid, increment: 0 };
  }
  const increment = getDynamicBidIncrement(currentBid);
  return { nextBid: currentBid + increment, increment };
}

/** Prevents concurrent duplicate CONFIRM SOLD / UNDO requests. */
let transactionLock = false;

async function withLock<T>(fn: () => Promise<T>): Promise<T> {
  if (transactionLock) {
    throw new AppError('Another auction transaction is already in progress. Please wait.', 409);
  }
  transactionLock = true;
  try {
    return await fn();
  } finally {
    transactionLock = false;
  }
}

async function getOrCreateAuctionDoc() {
  let doc = await AuctionState.findOne({ key: 'singleton' });
  if (!doc) {
    doc = await AuctionState.create({ key: 'singleton' });
  }
  return doc;
}

/**
 * Derives what the projector must render. The backend is the single source of truth:
 * an admin LOADING / THANK_YOU override always wins; otherwise the screen follows the auction.
 */
export function deriveProjectorState(
  doc: Pick<IAuctionState, 'status' | 'phase' | 'lastAnnouncement' | 'presentation'>
): ProjectorPresentationState {
  const mode = doc.presentation?.mode ?? 'LIVE_AUCTION';
  if (mode === 'LOADING') return 'LOADING';
  if (mode === 'TEAM_SQUADS') return 'TEAM_SQUADS';
  if (mode === 'THANK_YOU') return 'THANK_YOU';
  if (doc.status === 'idle') return 'LOADING';
  if (doc.phase === 'sold' && doc.lastAnnouncement?.type === 'sold') return 'SOLD_ANNOUNCEMENT';
  if (doc.phase === 'unsold' && doc.lastAnnouncement?.type === 'unsold') {
    return 'UNSOLD_ANNOUNCEMENT';
  }
  return 'LIVE_AUCTION';
}

/**
 * Builds the full broadcast snapshot.
 * The revision is taken BEFORE any data is read and the auction document is always
 * re-read from the database, so a higher revision is guaranteed to carry newer state.
 * (`_existingDoc` is accepted for call-site compatibility only.)
 */
export async function buildAuctionSnapshot(
  _existingDoc?: (IAuctionState & { _id: Types.ObjectId }) | null
): Promise<AuctionSnapshotDTO> {
  const revision = nextRevision();
  const doc = await getOrCreateAuctionDoc();
  const [settings, stats, teams, lastSoldTx] = await Promise.all([
    getTournamentSettings(),
    getDashboardStats(),
    listTeams(),
    AuctionTransaction.findOne({ type: 'sold', undone: false })
      .sort({ createdAt: -1 })
      .select('_id')
      .lean(),
  ]);

  let currentPlayer: PlayerDTO | null = null;
  if (doc.currentPlayer) {
    try {
      const fullPlayer = await getPlayerById(String(doc.currentPlayer));
      // Strip contactNumber so private phone numbers are never exposed on the public projector or socket broadcasts.
      const { contactNumber: _omitContact, ...publicPlayer } = fullPlayer;
      currentPlayer = publicPlayer;
    } catch {
      currentPlayer = null;
    }
  }

  let highestBidder: TeamDTO | null = null;
  if (doc.highestBidder) {
    highestBidder = teams.find((t) => t._id === String(doc.highestBidder)) ?? null;
  }

  const { nextBid, increment: nextIncrement } = doc.currentPlayer
    ? calculateNextBid(doc.currentBid, doc.basePrice)
    : { nextBid: 0, increment: 0 };

  return {
    revision,
    serverInstanceId: SERVER_INSTANCE_ID,
    presentation: {
      state: deriveProjectorState(doc),
      mode: doc.presentation?.mode ?? 'LIVE_AUCTION',
      version: doc.presentation?.version ?? 0,
      updatedAt: doc.presentation?.updatedAt ? doc.presentation.updatedAt.toISOString() : null,
    },
    status: doc.status,
    phase: doc.phase,
    currentPlayer,
    basePrice: doc.basePrice,
    currentBid: doc.currentBid,
    nextBid,
    nextIncrement,
    highestBidder,
    bidCount: doc.bidCount,
    bidHistory: (doc.bidHistory ?? []).map((b) => ({
      teamId: String(b.teamId),
      teamName: b.teamName,
      teamShortName: b.teamShortName,
      amount: b.amount,
      timestamp: b.timestamp.toISOString(),
    })),
    lastAnnouncement: doc.lastAnnouncement
      ? {
          type: doc.lastAnnouncement.type,
          playerId: String(doc.lastAnnouncement.playerId),
          serialNumber: doc.lastAnnouncement.serialNumber,
          playerName: doc.lastAnnouncement.playerName,
          playerRole: doc.lastAnnouncement.playerRole,
          playerImageUrl: doc.lastAnnouncement.playerImageUrl ?? null,
          teamId: doc.lastAnnouncement.teamId ? String(doc.lastAnnouncement.teamId) : null,
          teamName: doc.lastAnnouncement.teamName ?? null,
          teamShortName: doc.lastAnnouncement.teamShortName ?? null,
          teamLogoUrl: doc.lastAnnouncement.teamLogoUrl ?? null,
          teamColor: doc.lastAnnouncement.teamColor ?? null,
          finalPrice: doc.lastAnnouncement.finalPrice ?? null,
          posterUrl: doc.lastAnnouncement.posterUrl ?? null,
          timestamp: doc.lastAnnouncement.timestamp.toISOString(),
        }
      : null,
    canUndoLastSale: Boolean(lastSoldTx),
    startedAt: doc.startedAt ? doc.startedAt.toISOString() : null,
    completedAt: doc.completedAt ? doc.completedAt.toISOString() : null,
    settings,
    stats,
    teams: teams.map((t) => {
      const { contactNumber: _omitTeamContact, ...publicTeam } = t;
      if (!publicTeam.iconPlayer) return publicTeam;
      const { contactNumber: _omitIconContact, ...publicIcon } = publicTeam.iconPlayer;
      return { ...publicTeam, iconPlayer: publicIcon };
    }),
  };
}

export async function getAuctionState(): Promise<AuctionSnapshotDTO> {
  return buildAuctionSnapshot();
}

/**
 * Switches the projector screen (LOADING / LIVE_AUCTION / THANK_YOU).
 * Only the `presentation` sub-document is touched (atomic $set/$inc), so the current player,
 * bids, highest bidder, team balances, sold records and history are always preserved.
 * Idempotent: requesting the mode already shown returns the current snapshot unchanged.
 */
export async function setProjectorPresentation(
  mode: ProjectorDisplayMode,
  actor: string
): Promise<AuctionSnapshotDTO> {
  await getOrCreateAuctionDoc();

  const updated = await AuctionState.findOneAndUpdate(
    { key: 'singleton', 'presentation.mode': { $ne: mode } },
    {
      $set: {
        'presentation.mode': mode,
        'presentation.updatedAt': new Date(),
        'presentation.updatedBy': actor,
      },
      $inc: { 'presentation.version': 1 },
    },
    { new: true, runValidators: true }
  );

  const snapshot = await buildAuctionSnapshot();
  if (updated) {
    logger.info(
      `Projector presentation set to ${mode} by ${actor} (v${snapshot.presentation.version}, showing ${snapshot.presentation.state})`
    );
    emitAuctionEvent('projector:presentation-changed', snapshot);
    emitAuctionEvent('auction:state', snapshot);
  }
  return snapshot;
}

export async function getAuctionHistory(limit = 100): Promise<AuctionTransactionDTO[]> {
  const rows = await AuctionTransaction.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return rows.map((tx) => ({
    _id: String(tx._id),
    type: tx.type,
    playerId: String(tx.player),
    serialNumber: tx.serialNumber,
    playerName: tx.playerName,
    playerRole: tx.playerRole,
    teamId: tx.team ? String(tx.team) : null,
    teamName: tx.teamName ?? null,
    teamShortName: tx.teamShortName ?? null,
    amount: tx.amount,
    posterUrl: tx.posterUrl ?? null,
    undone: Boolean(tx.undone),
    createdAt: tx.createdAt.toISOString(),
  }));
}

export async function startAuction(): Promise<AuctionSnapshotDTO> {
  const doc = await getOrCreateAuctionDoc();
  if (doc.status === 'live') {
    throw new AppError('Auction is already live', 409);
  }
  if (doc.status === 'paused') {
    throw new AppError('Auction is paused. Use Resume Auction instead.', 409);
  }

  // Every team must have an assigned icon player before the auction begins
  const teams = await listTeams();
  const teamsMissingIcon = teams.filter((t) => !t.iconPlayerId);
  if (teamsMissingIcon.length > 0) {
    throw new AppError(
      `Every team must have an assigned Icon Player before starting the auction. Missing: ${teamsMissingIcon
        .map((t) => t.name)
        .join(', ')}`,
      400
    );
  }

  doc.status = 'live';
  doc.phase = 'waiting';
  doc.currentPlayer = null;
  doc.basePrice = 0;
  doc.currentBid = 0;
  doc.highestBidder = null;
  doc.bidCount = 0;
  doc.bidHistory = [];
  doc.lastAnnouncement = null;
  doc.presentation = {
    mode: 'LIVE_AUCTION',
    version: (doc.presentation?.version ?? 0) + 1,
    updatedAt: new Date(),
    updatedBy: 'admin',
  };
  doc.startedAt = new Date();
  doc.completedAt = null;
  await doc.save();

  const snapshot = await buildAuctionSnapshot(doc);
  emitAuctionEvent('auction:started', snapshot);
  emitAuctionEvent('auction:state', snapshot);
  return snapshot;
}

/**
 * Validates and parses a strict positive integer serial number (e.g. "12" or "#012").
 * Rejects non-numeric, partial, zero, or negative values.
 */
export function parseStrictSerialNumber(raw: string): number {
  const cleaned = raw.trim().replace(/^#/, '');
  if (!/^\d+$/.test(cleaned)) {
    throw new AppError('Enter a valid positive numeric Serial Number.', 400);
  }
  const num = Number(cleaned);
  if (!Number.isSafeInteger(num) || num < 1) {
    throw new AppError('Serial Number must be at least 1.', 400);
  }
  return num;
}

/**
 * Looks up a single player by exact Serial Number and verifies auction eligibility.
 * Excludes sold players, icon players, players currently on stage, and ineligible unsold players.
 */
export async function searchEligiblePlayerBySerial(rawSerial: string): Promise<{
  player: PlayerDTO;
  resolvedBasePrice: number;
}> {
  const serialNumber = parseStrictSerialNumber(rawSerial);
  const [doc, settings, candidate] = await Promise.all([
    getOrCreateAuctionDoc(),
    getTournamentSettings(),
    Player.findOne({ serialNumber }).lean(),
  ]);

  if (!candidate) {
    throw new AppError(`No player found with Serial Number #${serialNumber}.`, 404);
  }
  if (candidate.isIconPlayer) {
    throw new AppError(
      `#${serialNumber} ${candidate.name} is an Icon Player and cannot enter the auction pool.`,
      409
    );
  }
  if (candidate.status === 'sold') {
    throw new AppError(`#${serialNumber} ${candidate.name} has already been sold.`, 409);
  }
  if (
    doc.currentPlayer &&
    String(doc.currentPlayer) === String(candidate._id) &&
    (doc.phase === 'player-selected' || doc.phase === 'bidding')
  ) {
    throw new AppError(`#${serialNumber} ${candidate.name} is already active on the auction stage.`, 409);
  }
  if (candidate.status === 'unsold' && !settings.allowUnsoldReauction) {
    throw new AppError(
      `#${serialNumber} ${candidate.name} was marked UNSOLD and re-auctioning is currently disabled.`,
      400
    );
  }

  const player = await getPlayerById(String(candidate._id));
  const resolvedBasePrice =
    player.basePrice > 0 ? player.basePrice : settings.defaultBasePrice;

  return { player, resolvedBasePrice };
}

export async function selectNextPlayer(
  input: SelectNextPlayerInput = { includeUnsold: false }
): Promise<AuctionSnapshotDTO> {
  const doc = await getOrCreateAuctionDoc();
  if (doc.status !== 'live') {
    throw new AppError(
      doc.status === 'paused'
        ? 'Auction is paused. Resume before selecting the next player.'
        : 'Auction must be started before selecting a player.',
      400
    );
  }
  if (doc.phase === 'bidding' && doc.bidCount > 0) {
    throw new AppError(
      'Cannot switch players while bids are active. Confirm SOLD or mark UNSOLD first.',
      409
    );
  }

  const settings = await getTournamentSettings();
  let nextPlayer = null;

  if (input.serialNumber !== undefined) {
    const candidate = await Player.findOne({ serialNumber: input.serialNumber }).lean();
    if (!candidate) {
      throw new AppError(`No player found with Serial Number #${input.serialNumber}.`, 404);
    }
    if (candidate.isIconPlayer) {
      throw new AppError(
        `#${input.serialNumber} ${candidate.name} is an Icon Player and is excluded from the auction pool.`,
        409
      );
    }
    if (candidate.status === 'sold') {
      throw new AppError(`#${input.serialNumber} ${candidate.name} has already been sold.`, 409);
    }
    if (
      doc.currentPlayer &&
      String(doc.currentPlayer) === String(candidate._id) &&
      (doc.phase === 'player-selected' || doc.phase === 'bidding')
    ) {
      throw new AppError(`#${input.serialNumber} ${candidate.name} is already selected on stage.`, 409);
    }
    if (candidate.status === 'unsold' && !settings.allowUnsoldReauction) {
      throw new AppError('Re-auctioning unsold players is currently disabled in settings', 400);
    }
    nextPlayer = candidate;
  } else if (input.playerId) {
    if (!Types.ObjectId.isValid(input.playerId)) {
      throw new AppError('Invalid player ID', 400);
    }
    const candidate = await Player.findById(input.playerId).lean();
    if (!candidate) {
      throw new AppError('Selected player not found', 404);
    }
    if (candidate.isIconPlayer) {
      throw new AppError(
        `${candidate.name} is an Icon Player and is excluded from the auction pool.`,
        409
      );
    }
    if (candidate.status === 'sold') {
      throw new AppError('Cannot select a player who has already been sold', 409);
    }
    if (
      doc.currentPlayer &&
      String(doc.currentPlayer) === String(candidate._id) &&
      (doc.phase === 'player-selected' || doc.phase === 'bidding')
    ) {
      throw new AppError(`${candidate.name} is already selected on stage.`, 409);
    }
    if (candidate.status === 'unsold' && !settings.allowUnsoldReauction) {
      throw new AppError('Re-auctioning unsold players is currently disabled in settings', 400);
    }
    nextPlayer = candidate;
  } else {
    // Pick next pending auctionable player by serialNumber (strictly excluding icon players)
    const pendingFilter: Record<string, unknown> = {
      status: 'pending',
      isIconPlayer: { $ne: true },
    };
    if (doc.phase === 'player-selected' && doc.currentPlayer) {
      pendingFilter._id = { $ne: doc.currentPlayer };
    }
    nextPlayer = await Player.findOne(pendingFilter).sort({ serialNumber: 1 }).lean();

    // Fallback to unsold pool if enabled & requested (still excluding icon players)
    if (!nextPlayer && input.includeUnsold && settings.allowUnsoldReauction) {
      const unsoldFilter: Record<string, unknown> = {
        status: 'unsold',
        isIconPlayer: { $ne: true },
      };
      if (doc.phase === 'player-selected' && doc.currentPlayer) {
        unsoldFilter._id = { $ne: doc.currentPlayer };
      }
      nextPlayer = await Player.findOne(unsoldFilter).sort({ serialNumber: 1 }).lean();
    }
  }

  if (!nextPlayer) {
    throw new AppError(
      settings.allowUnsoldReauction
        ? 'No pending players remaining. You can re-auction unsold players or end the auction.'
        : 'No pending players remaining in the auction pool.',
      404
    );
  }

  const resolvedBasePrice =
    nextPlayer.basePrice > 0 ? nextPlayer.basePrice : settings.defaultBasePrice;

  doc.currentPlayer = nextPlayer._id;
  doc.phase = 'player-selected';
  doc.basePrice = resolvedBasePrice;
  doc.currentBid = 0;
  doc.highestBidder = null;
  doc.bidCount = 0;
  doc.bidHistory = [];
  doc.lastAnnouncement = null;
  await doc.save();

  const snapshot = await buildAuctionSnapshot(doc);
  emitAuctionEvent('auction:player-selected', snapshot);
  emitAuctionEvent('auction:state', snapshot);
  return snapshot;
}

export async function startBidding(): Promise<AuctionSnapshotDTO> {
  const doc = await getOrCreateAuctionDoc();
  if (doc.status !== 'live') {
    throw new AppError('Auction must be live to start bidding', 400);
  }
  if (!doc.currentPlayer || doc.phase !== 'player-selected') {
    throw new AppError('Select a player before starting bidding', 400);
  }

  doc.phase = 'bidding';
  await doc.save();

  const snapshot = await buildAuctionSnapshot(doc);
  emitAuctionEvent('auction:bidding-started', snapshot);
  emitAuctionEvent('auction:state', snapshot);
  return snapshot;
}

export async function placeBid(input: PlaceBidInput): Promise<AuctionSnapshotDTO> {
  const doc = await getOrCreateAuctionDoc();

  if (doc.status === 'paused') {
    throw new AppError('Bidding is paused. Resume the auction before placing bids.', 409);
  }
  if (doc.status !== 'live') {
    throw new AppError('Auction is not live.', 400);
  }
  if (doc.phase !== 'bidding' || !doc.currentPlayer) {
    throw new AppError('Bidding has not started for the current player.', 400);
  }
  if (!Types.ObjectId.isValid(input.teamId)) {
    throw new AppError('Invalid team ID', 400);
  }

  const [teamList] = await Promise.all([
    listTeams(new Types.ObjectId(input.teamId)),
  ]);

  const team = teamList[0];
  if (!team) {
    throw new AppError('Selected bidding team not found', 404);
  }

  // Authoritative backend calculation:
  // Opening bid (currentBid === 0) starts at basePrice (default 1,000 points);
  // subsequent bids follow dynamic range increments (+100 / +200 / +500).
  const { nextBid } = calculateNextBid(doc.currentBid, doc.basePrice);

  if (input.expectedNextBid !== undefined && input.expectedNextBid !== nextBid) {
    throw new AppError(
      `Bid amount mismatch (expected ${nextBid.toLocaleString('en-IN')} points). Please refresh and try again.`,
      409
    );
  }

  if (nextBid <= doc.currentBid) {
    throw new AppError('Bid must be higher than the current highest bid', 400);
  }

  if (team.playersCount >= team.maxSquadSize || team.availableSlots <= 0) {
    throw new AppError(
      `${team.name} has reached its maximum squad size (${team.maxSquadSize} players).`,
      400
    );
  }

  if (team.remainingPurse < nextBid) {
    throw new AppError(
      `${team.name} has insufficient remaining points (Available: ${team.remainingPurse.toLocaleString('en-IN')} points, Required: ${nextBid.toLocaleString('en-IN')} points).`,
      400
    );
  }

  const bidLimit = calculateTeamBidLimit({
    remainingPurse: team.remainingPurse,
    maxSquadSize: team.maxSquadSize,
    purchasedPlayersCount: team.purchasedPlayersCount,
    hasIconPlayer: Boolean(team.iconPlayerId),
  });

  if (nextBid > bidLimit.maxAllowedBid) {
    const slotWord = bidLimit.remainingSlotsAfterPurchase === 1 ? 'slot' : 'slots';
    throw new AppError(
      `${team.name} must reserve ${MIN_PLAYER_RESERVE_POINTS.toLocaleString('en-IN')} points per remaining player slot (${bidLimit.requiredReserve.toLocaleString('en-IN')} points for ${bidLimit.remainingSlotsAfterPurchase} remaining ${slotWord}). Maximum permitted bid: ${bidLimit.maxAllowedBid.toLocaleString('en-IN')} points.`,
      400
    );
  }

  doc.currentBid = nextBid;
  doc.highestBidder = new Types.ObjectId(team._id);
  doc.bidCount += 1;
  doc.bidHistory.push({
    teamId: new Types.ObjectId(team._id),
    teamName: team.name,
    teamShortName: team.shortName,
    amount: nextBid,
    timestamp: new Date(),
  });

  await doc.save();

  const snapshot = await buildAuctionSnapshot(doc);
  emitAuctionEvent('auction:bid-updated', snapshot);
  emitAuctionEvent('auction:state', snapshot);
  return snapshot;
}

export async function confirmSold(input: ConfirmSoldInput): Promise<AuctionSnapshotDTO> {
  return withLock(async () => {
    if (!Types.ObjectId.isValid(input.teamId)) {
      throw new AppError('Invalid winning team ID', 400);
    }

    const session = await mongoose.startSession();
    let txId: Types.ObjectId | null = null;
    let posterParams: Parameters<typeof generateSigningPoster>[0] | null = null;

    try {
      await session.withTransaction(async () => {
        const doc = await AuctionState.findOne({ key: 'singleton' }).session(session);
        if (!doc || doc.status !== 'live') {
          throw new AppError('Auction must be live to confirm a sale', 400);
        }
        if (doc.phase !== 'bidding') {
          throw new AppError('Start bidding before confirming a sale', 400);
        }
        if (!doc.currentPlayer) {
          throw new AppError('No current player selected', 400);
        }

        const minBasePrice = doc.basePrice > 0 ? doc.basePrice : DEFAULT_BASE_PRICE_POINTS;
        if (!Number.isInteger(input.finalBid) || input.finalBid < minBasePrice) {
          throw new AppError(
            `Final bid must be a whole number of at least ${minBasePrice.toLocaleString('en-IN')} points.`,
            400
          );
        }

        const player = await Player.findById(doc.currentPlayer).session(session);
        if (!player) {
          throw new AppError('Current player record not found', 404);
        }
        if (player.isIconPlayer) {
          throw new AppError(`Icon player ${player.name} cannot be sold in the auction`, 409);
        }
        if (player.status === 'sold') {
          throw new AppError(`Player ${player.name} is already marked SOLD`, 409);
        }

        const team = await Team.findById(input.teamId).session(session);
        if (!team) {
          throw new AppError('Winning team not found', 404);
        }

        // Re-verify team purse & squad count (including icon player) inside the transaction
        const [teamSoldPlayers, hasIconPlayer] = await Promise.all([
          Player.find({
            team: team._id,
            status: 'sold',
            isIconPlayer: { $ne: true },
          }).session(session),
          Player.exists({
            isIconPlayer: true,
            $or: [{ assignedTeamId: team._id }, { _id: team.iconPlayerId }],
          }).session(session),
        ]);

        const currentSpent = teamSoldPlayers.reduce((sum, p) => sum + (p.soldPrice ?? 0), 0);
        const currentCount = teamSoldPlayers.length + (hasIconPlayer ? 1 : 0);
        const remainingPurse = team.initialPurse - currentSpent;

        if (currentCount >= team.maxSquadSize) {
          throw new AppError(
            `${team.name} has already reached its maximum squad size (${team.maxSquadSize})`,
            400
          );
        }
        if (remainingPurse < input.finalBid) {
          throw new AppError(
            `${team.name} does not have enough remaining points (Available: ${remainingPurse.toLocaleString('en-IN')} points, Final Bid: ${input.finalBid.toLocaleString('en-IN')} points).`,
            400
          );
        }

        const bidLimit = calculateTeamBidLimit({
          remainingPurse,
          maxSquadSize: team.maxSquadSize,
          purchasedPlayersCount: teamSoldPlayers.length,
          hasIconPlayer: Boolean(hasIconPlayer),
        });
        if (input.finalBid > bidLimit.maxAllowedBid) {
          throw new AppError(
            `${team.name} must reserve ${bidLimit.requiredReserve.toLocaleString('en-IN')} points for its ${bidLimit.remainingSlotsAfterPurchase} remaining player slot${bidLimit.remainingSlotsAfterPurchase === 1 ? '' : 's'}. Maximum permitted bid: ${bidLimit.maxAllowedBid.toLocaleString('en-IN')} points.`,
            400
          );
        }

        const soldAt = new Date();
        player.status = 'sold';
        player.playerStatus = 'SOLD';
        player.team = team._id;
        player.soldPrice = input.finalBid;
        player.soldAt = soldAt;
        await player.save({ session });

        const [tx] = await AuctionTransaction.create(
          [
            {
              type: 'sold',
              player: player._id,
              serialNumber: player.serialNumber,
              playerName: player.name,
              playerRole: player.playerRole,
              team: team._id,
              teamName: team.name,
              teamShortName: team.shortName,
              amount: input.finalBid,
              posterUrl: null,
              undone: false,
            },
          ],
          { session }
        );
        txId = tx._id;

        doc.currentBid = input.finalBid;
        doc.highestBidder = team._id;
        doc.bidCount = Math.max(doc.bidCount, 1);
        doc.phase = 'sold';
        doc.lastAnnouncement = {
          type: 'sold',
          playerId: player._id,
          serialNumber: player.serialNumber,
          playerName: player.name,
          playerRole: player.playerRole,
          playerImageUrl: player.imageUrl ?? null,
          teamId: team._id,
          teamName: team.name,
          teamShortName: team.shortName,
          teamLogoUrl: team.logoUrl ?? null,
          teamColor: team.primaryColor,
          finalPrice: input.finalBid,
          posterUrl: null,
          timestamp: soldAt,
        };
        await doc.save({ session });

        const settings = await getTournamentSettings();
        posterParams = {
          tournamentName: settings.tournamentName,
          serialNumber: player.serialNumber,
          playerName: player.name,
          playerRole: player.playerRole,
          playerImageUrl: player.imageUrl ?? null,
          teamName: team.name,
          teamShortName: team.shortName,
          teamColor: team.primaryColor,
          teamLogoUrl: team.logoUrl ?? null,
          finalPrice: input.finalBid,
        };
      });
    } finally {
      await session.endSession();
    }

    // Generate signing poster right after commit (original player photo untouched)
    let posterUrl: string | null = null;
    if (posterParams) {
      try {
        posterUrl = await generateSigningPoster(posterParams);
        await Promise.all([
          AuctionState.updateOne(
            { key: 'singleton' },
            { $set: { 'lastAnnouncement.posterUrl': posterUrl } }
          ),
          txId ? AuctionTransaction.updateOne({ _id: txId }, { $set: { posterUrl } }) : null,
        ]);
      } catch (err) {
        logger.error('Failed to generate signing poster', err);
      }
    }

    const snapshot = await buildAuctionSnapshot();
    emitAuctionEvent('auction:player-sold', snapshot);
    emitAuctionEvent('auction:team-updated', { teams: snapshot.teams, stats: snapshot.stats });
    if (posterUrl) {
      emitAuctionEvent('auction:poster-generated', {
        posterUrl,
        announcement: snapshot.lastAnnouncement,
      });
    }
    emitAuctionEvent('auction:state', snapshot);
    return snapshot;
  });
}

export async function markUnsold(): Promise<AuctionSnapshotDTO> {
  return withLock(async () => {
    const doc = await getOrCreateAuctionDoc();
    if (doc.status !== 'live') {
      throw new AppError('Auction must be live to mark a player UNSOLD', 400);
    }
    if (!doc.currentPlayer || (doc.phase !== 'bidding' && doc.phase !== 'player-selected')) {
      throw new AppError('No active player to mark UNSOLD', 400);
    }

    const player = await Player.findById(doc.currentPlayer);
    if (!player) {
      throw new AppError('Current player record not found', 404);
    }
    if (player.status === 'sold') {
      throw new AppError('Cannot mark a sold player as UNSOLD', 409);
    }

    const now = new Date();
    player.status = 'unsold';
    player.playerStatus = 'UNSOLD';
    player.team = null;
    player.soldPrice = null;
    player.soldAt = null;
    await player.save();

    await AuctionTransaction.create({
      type: 'unsold',
      player: player._id,
      serialNumber: player.serialNumber,
      playerName: player.name,
      playerRole: player.playerRole,
      team: null,
      teamName: null,
      teamShortName: null,
      amount: 0,
      posterUrl: null,
      undone: false,
    });

    doc.phase = 'unsold';
    doc.currentBid = 0;
    doc.highestBidder = null;
    doc.bidCount = 0;
    doc.lastAnnouncement = {
      type: 'unsold',
      playerId: player._id,
      serialNumber: player.serialNumber,
      playerName: player.name,
      playerRole: player.playerRole,
      playerImageUrl: player.imageUrl ?? null,
      teamId: null,
      teamName: null,
      teamShortName: null,
      teamLogoUrl: null,
      teamColor: null,
      finalPrice: null,
      posterUrl: null,
      timestamp: now,
    };
    await doc.save();

    const snapshot = await buildAuctionSnapshot(doc);
    emitAuctionEvent('auction:player-unsold', snapshot);
    emitAuctionEvent('auction:state', snapshot);
    return snapshot;
  });
}

export async function undoLastSale(): Promise<AuctionSnapshotDTO> {
  return withLock(async () => {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const lastSold = await AuctionTransaction.findOne({
          type: 'sold',
          undone: false,
        })
          .sort({ createdAt: -1 })
          .session(session);

        if (!lastSold) {
          throw new AppError('No completed sale available to undo', 404);
        }

        const player = await Player.findById(lastSold.player).session(session);
        if (!player) {
          throw new AppError('Sold player record not found', 404);
        }

        // Restore player to pending & release team purse automatically
        player.status = 'pending';
        player.playerStatus = 'PENDING';
        player.team = null;
        player.soldPrice = null;
        player.soldAt = null;
        await player.save({ session });

        lastSold.undone = true;
        await lastSold.save({ session });

        await AuctionTransaction.create(
          [
            {
              type: 'undo',
              player: player._id,
              serialNumber: player.serialNumber,
              playerName: player.name,
              playerRole: player.playerRole,
              team: lastSold.team,
              teamName: lastSold.teamName,
              teamShortName: lastSold.teamShortName,
              amount: lastSold.amount,
              posterUrl: null,
              undone: false,
            },
          ],
          { session }
        );

        const doc = await AuctionState.findOne({ key: 'singleton' }).session(session);
        if (
          doc &&
          doc.lastAnnouncement?.type === 'sold' &&
          String(doc.lastAnnouncement.playerId) === String(player._id)
        ) {
          doc.phase = 'waiting';
          doc.currentPlayer = null;
          doc.currentBid = 0;
          doc.highestBidder = null;
          doc.bidCount = 0;
          doc.bidHistory = [];
          doc.lastAnnouncement = null;
          await doc.save({ session });
        }
      });
    } finally {
      await session.endSession();
    }

    const snapshot = await buildAuctionSnapshot();
    emitAuctionEvent('auction:team-updated', { teams: snapshot.teams, stats: snapshot.stats });
    emitAuctionEvent('auction:state', snapshot);
    return snapshot;
  });
}

export async function pauseAuction(): Promise<AuctionSnapshotDTO> {
  const doc = await getOrCreateAuctionDoc();
  if (doc.status !== 'live') {
    throw new AppError('Only a live auction can be paused', 400);
  }
  doc.status = 'paused';
  await doc.save();

  const snapshot = await buildAuctionSnapshot(doc);
  emitAuctionEvent('auction:paused', snapshot);
  emitAuctionEvent('auction:state', snapshot);
  return snapshot;
}

export async function resumeAuction(): Promise<AuctionSnapshotDTO> {
  const doc = await getOrCreateAuctionDoc();
  if (doc.status !== 'paused') {
    throw new AppError('Only a paused auction can be resumed', 400);
  }
  doc.status = 'live';
  if (doc.presentation?.mode !== 'LIVE_AUCTION') {
    doc.presentation = {
      mode: 'LIVE_AUCTION',
      version: (doc.presentation?.version ?? 0) + 1,
      updatedAt: new Date(),
      updatedBy: 'admin',
    };
  }
  await doc.save();

  const snapshot = await buildAuctionSnapshot(doc);
  emitAuctionEvent('auction:resumed', snapshot);
  emitAuctionEvent('auction:state', snapshot);
  return snapshot;
}

export async function endAuction(): Promise<AuctionSnapshotDTO> {
  const doc = await getOrCreateAuctionDoc();
  if (doc.status !== 'live' && doc.status !== 'paused') {
    throw new AppError('Auction is not currently active', 400);
  }
  doc.status = 'completed';
  doc.phase = 'waiting';
  doc.currentPlayer = null;
  doc.currentBid = 0;
  doc.highestBidder = null;
  doc.bidCount = 0;
  doc.bidHistory = [];
  doc.completedAt = new Date();
  await doc.save();

  const snapshot = await buildAuctionSnapshot(doc);
  emitAuctionEvent('auction:completed', snapshot);
  emitAuctionEvent('auction:state', snapshot);
  return snapshot;
}

/**
 * Resets all auction activity back to the initial pre-auction state inside a MongoDB transaction.
 * Preserves all teams, player master records, contact numbers, icon player assignments,
 * tournament settings, and admin accounts.
 */
export async function resetAuction(actor = 'admin'): Promise<AuctionSnapshotDTO> {
  return withLock(async () => {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        // 1. Restore all non-icon players to pending/available and clear auction sale fields
        await Player.updateMany(
          { isIconPlayer: { $ne: true } },
          {
            $set: {
              status: 'pending',
              playerStatus: 'PENDING',
              team: null,
              soldPrice: null,
              soldAt: null,
            },
          },
          { session }
        );

        // 2. Clear auction transaction & undo history
        await AuctionTransaction.deleteMany({}, { session });

        // 3. Reset singleton AuctionState back to initial idle/loading state
        let doc = await AuctionState.findOne({ key: 'singleton' }).session(session);
        if (!doc) {
          doc = new AuctionState({ key: 'singleton' });
        }
        doc.status = 'idle';
        doc.phase = 'waiting';
        doc.currentPlayer = null;
        doc.basePrice = 0;
        doc.currentBid = 0;
        doc.highestBidder = null;
        doc.bidCount = 0;
        doc.bidHistory = [];
        doc.lastAnnouncement = null;
        doc.startedAt = null;
        doc.completedAt = null;
        doc.presentation = {
          mode: 'LIVE_AUCTION',
          version: (doc.presentation?.version ?? 0) + 1,
          updatedAt: new Date(),
          updatedBy: actor,
        };
        await doc.save({ session });
      });
    } finally {
      await session.endSession();
    }

    logger.warn(`Auction reset to initial pre-auction state by ${actor}`);

    const snapshot = await buildAuctionSnapshot();
    emitAuctionEvent('auction:reset', snapshot);
    emitAuctionEvent('auction:team-updated', { teams: snapshot.teams, stats: snapshot.stats });
    emitAuctionEvent('auction:state', snapshot);
    return snapshot;
  });
}
