import mongoose, { FilterQuery, Types } from 'mongoose';
import {
  BOWLING_STYLES,
  BowlingStyle,
  IPlayer,
  IPlayerStatistics,
  Player,
  PLAYER_LIFECYCLE_STATUSES,
  PLAYER_ROLES,
  PlayerLifecycleStatus,
  PlayerRole,
  PlayerStatus,
} from '../models/Player';
import { Team } from '../models/Team';
import { AuctionState } from '../models/AuctionState';
import type { PlayerDTO, PlayerStatisticsDTO } from '../types/dto';
import type {
  AssignIconPlayerInput,
  CreatePlayerInput,
  UpdatePlayerInput,
} from '../validators/playerValidator';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';
import { deleteStoredFile } from './uploadService';

interface PopulatedTeam {
  _id: Types.ObjectId;
  name: string;
  shortName: string;
}

export interface PlayerFilterParams {
  search?: string;
  playerRole?: PlayerRole;
  status?: PlayerStatus;
}

type LeanPlayerWithTeam = Omit<IPlayer, 'team' | 'assignedTeamId'> & {
  _id: Types.ObjectId;
  team: PopulatedTeam | null;
  assignedTeamId?: PopulatedTeam | Types.ObjectId | null;
};

export function derivePlayerLifecycleStatus(
  status: PlayerStatus,
  isIconPlayer?: boolean
): PlayerLifecycleStatus {
  if (isIconPlayer) return 'ICON';
  if (status === 'sold') return 'SOLD';
  if (status === 'unsold') return 'UNSOLD';
  return 'PENDING';
}

/** Maps legacy category/role strings to the revised PlayerRole enum. */
export function normalizePlayerRole(raw?: string | null): PlayerRole {
  if (raw && (PLAYER_ROLES as readonly string[]).includes(raw)) {
    return raw as PlayerRole;
  }
  const lower = (raw ?? '').trim().toLowerCase();
  if (lower === 'bowler') return 'Bowler';
  if (lower === 'all-rounder' || lower === 'allrounder') return 'All-rounder';
  // Legacy 'Batsman', 'Wicketkeeper', 'Wicket-Keeper', or unknown -> 'Batter'
  return 'Batter';
}

/** Maps legacy detailed bowling style strings to the simplified 'Right Arm' | 'Left Arm'. */
export function normalizeBowlingStyle(raw?: string | null): BowlingStyle {
  if (raw && (BOWLING_STYLES as readonly string[]).includes(raw)) {
    return raw as BowlingStyle;
  }
  const lower = (raw ?? '').trim().toLowerCase();
  if (lower.startsWith('left')) return 'Left Arm';
  return 'Right Arm';
}

function normalizeStatistics(stats?: IPlayerStatistics | null): PlayerStatisticsDTO {
  return {
    matchesPlayed: stats?.matchesPlayed ?? null,
    totalRuns: stats?.totalRuns ?? null,
    highestScore: stats?.highestScore ?? null,
    battingAverage: stats?.battingAverage ?? null,
    battingStrikeRate: stats?.battingStrikeRate ?? null,
    totalWickets: stats?.totalWickets ?? null,
    bestBowlingFigures: stats?.bestBowlingFigures ?? null,
    bowlingEconomy: stats?.bowlingEconomy ?? null,
  };
}

/**
 * Idempotent migration for legacy player records created before Phase 2 Revision:
 * - Converts `category` ('Batsman' | 'Wicketkeeper' | 'Bowler' | 'All-rounder') -> `playerRole`
 * - Converts `playerNumber` -> `serialNumber`
 * - Drops obsolete `playerNumber_1` unique index if present
 */
export async function migrateLegacyPlayers(): Promise<void> {
  const collection = Player.collection;

  // Drop old unique index on playerNumber if it exists
  try {
    const indexes = await collection.indexes();
    if (indexes.some((idx) => idx.name === 'playerNumber_1')) {
      await collection.dropIndex('playerNumber_1');
      logger.info('Dropped legacy index playerNumber_1 on players collection');
    }
  } catch (err) {
    logger.warn('Could not inspect/drop legacy playerNumber index', err);
  }

  const legacyDocs = await collection
    .find({
      $or: [
        { category: { $exists: true } },
        { playerRole: { $exists: false } },
        { playerRole: { $nin: [...PLAYER_ROLES] } },
        { bowlingStyle: { $nin: [...BOWLING_STYLES] } },
        { serialNumber: { $exists: false } },
        { playerNumber: { $exists: true } },
        { playerStatus: { $exists: false } },
        { playerStatus: { $nin: [...PLAYER_LIFECYCLE_STATUSES] } },
        { isIconPlayer: { $exists: false } },
      ],
    })
    .toArray();

  if (legacyDocs.length === 0) return;

  for (const doc of legacyDocs) {
    const serialNumber =
      typeof doc.serialNumber === 'number'
        ? doc.serialNumber
        : typeof doc.playerNumber === 'number'
        ? doc.playerNumber
        : 1;
    const playerRole = normalizePlayerRole(doc.playerRole ?? doc.category);
    const bowlingStyle = normalizeBowlingStyle(doc.bowlingStyle);
    const isIconPlayer = Boolean(doc.isIconPlayer);
    const status: PlayerStatus =
      doc.status === 'sold' || doc.status === 'unsold' ? doc.status : 'pending';
    const playerStatus = derivePlayerLifecycleStatus(status, isIconPlayer);

    await collection.updateOne(
      { _id: doc._id },
      {
        $set: {
          serialNumber,
          playerRole,
          bowlingStyle,
          place: typeof doc.place === 'string' ? doc.place : '',
          currentPlayingTeam:
            typeof doc.currentPlayingTeam === 'string' ? doc.currentPlayingTeam : '',
          contactNumber: typeof doc.contactNumber === 'string' ? doc.contactNumber : '',
          isIconPlayer,
          assignedTeamId: doc.assignedTeamId ?? null,
          playerStatus,
          statistics: doc.statistics ?? {},
        },
        $unset: {
          category: '',
          playerNumber: '',
        },
      }
    );
  }

  // Ensure older Team records have iconPlayerId initialized
  await Team.collection.updateMany(
    { iconPlayerId: { $exists: false } },
    { $set: { iconPlayerId: null } }
  );

  logger.info(`Migrated ${legacyDocs.length} legacy player record(s) to current schema`);
}

export function toPlayerDTO(p: LeanPlayerWithTeam): PlayerDTO {
  const isIconPlayer = Boolean(p.isIconPlayer);
  const rawAssigned = p.assignedTeamId;
  const assignedTeam =
    rawAssigned && typeof rawAssigned === 'object' && 'name' in rawAssigned
      ? {
          _id: String(rawAssigned._id),
          name: rawAssigned.name,
          shortName: rawAssigned.shortName,
        }
      : null;
  const assignedTeamId = assignedTeam
    ? assignedTeam._id
    : rawAssigned
    ? String(rawAssigned)
    : null;

  return {
    _id: String(p._id),
    serialNumber: p.serialNumber ?? p.playerNumber ?? 0,
    name: p.name,
    playerRole: normalizePlayerRole(p.playerRole ?? p.category),
    battingStyle: p.battingStyle ?? '',
    bowlingStyle: normalizeBowlingStyle(p.bowlingStyle),
    place: p.place ?? '',
    currentPlayingTeam: p.currentPlayingTeam ?? '',
    contactNumber: typeof p.contactNumber === 'string' ? p.contactNumber : '',
    imageUrl: p.imageUrl ?? null,
    statistics: normalizeStatistics(p.statistics),
    basePrice: p.basePrice ?? 0,
    soldPrice: p.soldPrice ?? null,
    status: p.status,
    playerStatus: derivePlayerLifecycleStatus(p.status, isIconPlayer),
    isIconPlayer,
    assignedTeamId,
    assignedTeam,
    team: p.team
      ? { _id: String(p.team._id), name: p.team.name, shortName: p.team.shortName }
      : null,
    soldAt: p.soldAt ? p.soldAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

function assertValidObjectId(id: string, label = 'Player ID'): void {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
}

export async function listPlayers(filters: PlayerFilterParams = {}): Promise<PlayerDTO[]> {
  const query: FilterQuery<IPlayer> = {};

  if (filters.playerRole) {
    query.playerRole = filters.playerRole;
  }
  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.search && filters.search.trim()) {
    const trimmed = filters.search.trim();
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const asNumber = Number(trimmed);
    const orClauses: FilterQuery<IPlayer>[] = [
      { name: { $regex: escaped, $options: 'i' } },
      { place: { $regex: escaped, $options: 'i' } },
      { currentPlayingTeam: { $regex: escaped, $options: 'i' } },
    ];
    if (Number.isInteger(asNumber) && asNumber > 0) {
      orClauses.push({ serialNumber: asNumber });
    }
    query.$or = orClauses;
  }

  const players = await Player.find(query)
    .sort({ serialNumber: 1 })
    .populate<{ team: PopulatedTeam | null }>('team', 'name shortName')
    .populate<{ assignedTeamId: PopulatedTeam | null }>('assignedTeamId', 'name shortName')
    .lean();

  return players.map((p) => toPlayerDTO(p as unknown as LeanPlayerWithTeam));
}

export async function getPlayerById(id: string): Promise<PlayerDTO> {
  assertValidObjectId(id);
  const player = await Player.findById(id)
    .populate<{ team: PopulatedTeam | null }>('team', 'name shortName')
    .populate<{ assignedTeamId: PopulatedTeam | null }>('assignedTeamId', 'name shortName')
    .lean();

  if (!player) {
    throw new AppError('Player not found', 404);
  }
  return toPlayerDTO(player as unknown as LeanPlayerWithTeam);
}

export async function createPlayer(input: CreatePlayerInput): Promise<PlayerDTO> {
  const existing = await Player.findOne({ serialNumber: input.serialNumber }).lean();
  if (existing) {
    throw new AppError(
      `Serial Number #${input.serialNumber} is already assigned to ${existing.name}`,
      409
    );
  }

  const created = await Player.create({
    serialNumber: input.serialNumber,
    name: input.name,
    playerRole: input.playerRole,
    battingStyle: input.battingStyle,
    bowlingStyle: input.bowlingStyle,
    place: input.place,
    currentPlayingTeam: input.currentPlayingTeam,
    contactNumber: input.contactNumber ?? '',
    basePrice: input.basePrice,
    status: input.status,
    playerStatus: derivePlayerLifecycleStatus(input.status, false),
    isIconPlayer: false,
    assignedTeamId: null,
    imageUrl: input.imageUrl,
    statistics: input.statistics ?? {},
  });

  return getPlayerById(String(created._id));
}

export async function updatePlayer(id: string, input: UpdatePlayerInput): Promise<PlayerDTO> {
  assertValidObjectId(id);

  const player = await Player.findById(id);
  if (!player) {
    throw new AppError('Player not found', 404);
  }

  if (input.serialNumber !== undefined && input.serialNumber !== player.serialNumber) {
    const duplicate = await Player.findOne({
      serialNumber: input.serialNumber,
      _id: { $ne: player._id },
    }).lean();
    if (duplicate) {
      throw new AppError(
        `Serial Number #${input.serialNumber} is already assigned to ${duplicate.name}`,
        409
      );
    }
  }

  if (player.status === 'sold' && input.status && input.status !== 'sold') {
    throw new AppError(
      'Cannot change auction status of a sold player from Player Management',
      409
    );
  }

  if (input.serialNumber !== undefined) player.serialNumber = input.serialNumber;
  if (input.name !== undefined) player.name = input.name;
  if (input.playerRole !== undefined) player.playerRole = input.playerRole;
  if (input.battingStyle !== undefined) player.battingStyle = input.battingStyle;
  if (input.bowlingStyle !== undefined) player.bowlingStyle = input.bowlingStyle;
  if (input.place !== undefined) player.place = input.place;
  if (input.currentPlayingTeam !== undefined) player.currentPlayingTeam = input.currentPlayingTeam;
  if (input.contactNumber !== undefined) player.contactNumber = input.contactNumber;
  if (input.basePrice !== undefined) player.basePrice = input.basePrice;
  if (input.status !== undefined) {
    if (player.isIconPlayer) {
      throw new AppError('Cannot change auction status of an icon player', 409);
    }
    player.status = input.status;
    player.playerStatus = derivePlayerLifecycleStatus(input.status, false);
  }
  if (input.imageUrl !== undefined) player.imageUrl = input.imageUrl;
  if (input.statistics !== undefined) {
    player.statistics = {
      ...(player.statistics ?? {}),
      ...input.statistics,
    };
  }

  await player.save();
  return getPlayerById(String(player._id));
}

export async function updatePlayerImage(id: string, imageUrl: string): Promise<PlayerDTO> {
  assertValidObjectId(id);

  const player = await Player.findById(id);
  if (!player) {
    await deleteStoredFile(imageUrl);
    throw new AppError('Player not found', 404);
  }

  const previousImage = player.imageUrl;
  player.imageUrl = imageUrl;
  await player.save();

  if (previousImage && previousImage !== imageUrl) {
    await deleteStoredFile(previousImage).catch(() => {});
  }

  return getPlayerById(String(player._id));
}

/**
 * Deletes a player ONLY when safe to do so:
 * players who are sold or linked to a team cannot be deleted.
 */
export async function deletePlayer(id: string): Promise<void> {
  assertValidObjectId(id);

  const player = await Player.findById(id);
  if (!player) {
    throw new AppError('Player not found', 404);
  }

  if (player.isIconPlayer || player.assignedTeamId !== null) {
    throw new AppError(
      `Cannot delete ${player.name} (#${player.serialNumber}) because the player is assigned as a team Icon Player`,
      409
    );
  }

  if (player.status === 'sold' || player.team !== null) {
    throw new AppError(
      `Cannot delete ${player.name} (#${player.serialNumber}) because the player has already been sold to a team`,
      409
    );
  }

  const imageToDelete = player.imageUrl;
  await player.deleteOne();

  if (imageToDelete) {
    await deleteStoredFile(imageToDelete).catch(() => {});
  }
}

/**
 * Assigns a player as a team's Icon Player inside a MongoDB transaction.
 * Business rules enforced:
 * - Only allowed before the auction starts (status === 'idle').
 * - Each team can have only 1 icon player (replacing requires replaceExisting=true).
 * - A player can belong to only 1 team as an icon player.
 * - Sold players cannot be assigned as icon players.
 */
export async function assignIconPlayer(
  playerId: string,
  input: AssignIconPlayerInput
): Promise<PlayerDTO> {
  assertValidObjectId(playerId, 'Player ID');
  assertValidObjectId(input.teamId, 'Team ID');

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const auction = await AuctionState.findOne({ key: 'singleton' }).session(session);
      if (auction && auction.status !== 'idle') {
        throw new AppError(
          'Icon player assignments cannot be changed after the auction has started.',
          409
        );
      }

      const [player, team] = await Promise.all([
        Player.findById(playerId).session(session),
        Team.findById(input.teamId).session(session),
      ]);

      if (!player) throw new AppError('Player not found', 404);
      if (!team) throw new AppError('Selected team not found', 404);

      if (player.status === 'sold' || player.team !== null) {
        throw new AppError(
          `${player.name} has already been sold in the auction and cannot be assigned as an Icon Player.`,
          409
        );
      }

      if (
        player.isIconPlayer &&
        player.assignedTeamId &&
        String(player.assignedTeamId) !== String(team._id)
      ) {
        const currentTeam = await Team.findById(player.assignedTeamId).session(session).lean();
        throw new AppError(
          `${player.name} is already assigned as the Icon Player for ${currentTeam?.name ?? 'another team'}.`,
          409
        );
      }

      if (team.iconPlayerId && String(team.iconPlayerId) !== String(player._id)) {
        const existingIcon = await Player.findById(team.iconPlayerId).session(session);
        if (existingIcon && existingIcon.isIconPlayer) {
          if (!input.replaceExisting) {
            throw new AppError(
              `${team.name} already has an Icon Player (${existingIcon.name}). Confirm replacement to switch icon players.`,
              409
            );
          }
          existingIcon.isIconPlayer = false;
          existingIcon.assignedTeamId = null;
          existingIcon.playerStatus = 'PENDING';
          existingIcon.status = 'pending';
          await existingIcon.save({ session });
        }
      }

      player.isIconPlayer = true;
      player.assignedTeamId = team._id;
      player.playerStatus = 'ICON';
      player.status = 'pending';
      player.team = null;
      player.soldPrice = null;
      player.soldAt = null;
      await player.save({ session });

      team.iconPlayerId = player._id;
      await team.save({ session });
    });
  } finally {
    await session.endSession();
  }

  return getPlayerById(playerId);
}

/** Removes a player's Icon Player assignment (only allowed before the auction starts). */
export async function unassignIconPlayer(playerId: string): Promise<PlayerDTO> {
  assertValidObjectId(playerId, 'Player ID');

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const auction = await AuctionState.findOne({ key: 'singleton' }).session(session);
      if (auction && auction.status !== 'idle') {
        throw new AppError(
          'Icon player assignments cannot be changed after the auction has started.',
          409
        );
      }

      const player = await Player.findById(playerId).session(session);
      if (!player) throw new AppError('Player not found', 404);
      if (!player.isIconPlayer) {
        throw new AppError(`${player.name} is not currently assigned as an Icon Player`, 400);
      }

      if (player.assignedTeamId) {
        await Team.updateOne(
          { _id: player.assignedTeamId, iconPlayerId: player._id },
          { $set: { iconPlayerId: null } },
          { session }
        );
      }

      player.isIconPlayer = false;
      player.assignedTeamId = null;
      player.playerStatus = derivePlayerLifecycleStatus(player.status, false);
      await player.save({ session });
    });
  } finally {
    await session.endSession();
  }

  return getPlayerById(playerId);
}
