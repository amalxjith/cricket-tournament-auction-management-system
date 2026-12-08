import { Types } from 'mongoose';
import { Team } from '../models/Team';
import { Player } from '../models/Player';
import type {
  PlayerDTO,
  PublicSquadPlayerDTO,
  SpendingHistoryItemDTO,
  SquadPlayerDTO,
  TeamDTO,
  TeamDetailDTO,
} from '../types/dto';
import type { CreateTeamInput, UpdateTeamInput } from '../validators/teamValidator';
import { AppError } from '../utils/AppError';
import { calculateTeamBidLimit } from '../utils/reserve';
import { logger } from '../config/logger';
import { toPlayerDTO } from './playerService';
import { deleteStoredFile, saveTeamLogo } from './uploadService';

interface TeamAggregateRow extends Omit<TeamDTO, '_id' | 'iconPlayer' | 'iconPlayerId'> {
  _id: Types.ObjectId;
  iconPlayerId: Types.ObjectId | null;
}

const DEFAULT_INITIAL_TEAMS = [
  { name: 'Royal Strikers', shortName: 'RST', primaryColor: '#DC2626', initialPurse: 30_000, maxSquadSize: 11 },
  { name: 'Coastal Titans', shortName: 'CTI', primaryColor: '#0EA5E9', initialPurse: 30_000, maxSquadSize: 11 },
  { name: 'Desert Falcons', shortName: 'DFA', primaryColor: '#F59E0B', initialPurse: 30_000, maxSquadSize: 11 },
  { name: 'Northern Warriors', shortName: 'NWA', primaryColor: '#3B82F6', initialPurse: 30_000, maxSquadSize: 11 },
  { name: 'Emerald Lions', shortName: 'ELI', primaryColor: '#10B981', initialPurse: 30_000, maxSquadSize: 11 },
  { name: 'Thunder Hawks', shortName: 'THA', primaryColor: '#8B5CF6', initialPurse: 30_000, maxSquadSize: 11 },
  { name: 'Golden Panthers', shortName: 'GPA', primaryColor: '#EAB308', initialPurse: 30_000, maxSquadSize: 11 },
  { name: 'Midnight Knights', shortName: 'MKN', primaryColor: '#6366F1', initialPurse: 30_000, maxSquadSize: 11 },
];

/**
 * Idempotently seeds exactly 8 configurable team records on initial startup
 * when the teams collection is empty.
 */
export async function seedInitialTeams(): Promise<void> {
  const count = await Team.countDocuments();
  if (count === 0) {
    await Team.insertMany(DEFAULT_INITIAL_TEAMS);
    logger.info('Seeded 8 initial configurable teams (30,000 points, max 11 players)');
    return;
  }

  // Safely migrate any legacy teams still carrying the old 1 Crore (10,000,000) purse or 15 squad size
  const migratedPurse = await Team.updateMany(
    { initialPurse: 10_000_000 },
    { $set: { initialPurse: 30_000 } }
  );
  const migratedSquad = await Team.updateMany(
    { maxSquadSize: 15 },
    { $set: { maxSquadSize: 11 } }
  );
  if (migratedPurse.modifiedCount > 0 || migratedSquad.modifiedCount > 0) {
    logger.info(
      `Migrated legacy team limits (purse updated: ${migratedPurse.modifiedCount}, squad size updated: ${migratedSquad.modifiedCount})`
    );
  }
}

function assertValidObjectId(id: string): void {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid Team ID', 400);
  }
}

/**
 * Lists teams with purse figures derived from sold players,
 * so "spent" always has a single source of truth (the player records).
 */
export async function listTeams(matchId?: Types.ObjectId): Promise<TeamDTO[]> {
  const pipeline: Parameters<typeof Team.aggregate>[0] = [];
  if (matchId) {
    pipeline.push({ $match: { _id: matchId } });
  }

  pipeline.push(
    { $sort: { createdAt: 1, name: 1 } },
    {
      $lookup: {
        from: Player.collection.name,
        let: { teamId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$team', '$$teamId'] },
                  { $eq: ['$status', 'sold'] },
                  { $ne: ['$isIconPlayer', true] },
                ],
              },
            },
          },
          {
            $group: {
              _id: null,
              spent: { $sum: { $ifNull: ['$soldPrice', 0] } },
              count: { $sum: 1 },
            },
          },
        ],
        as: 'purchases',
      },
    },
    {
      $lookup: {
        from: Player.collection.name,
        let: { teamId: '$_id', iconId: '$iconPlayerId' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$isIconPlayer', true] },
                  {
                    $or: [
                      { $eq: ['$assignedTeamId', '$$teamId'] },
                      { $eq: ['$_id', '$$iconId'] },
                    ],
                  },
                ],
              },
            },
          },
          { $limit: 1 },
        ],
        as: 'iconLookup',
      },
    },
    {
      $addFields: {
        spent: { $ifNull: [{ $first: '$purchases.spent' }, 0] },
        purchasedPlayersCount: { $ifNull: [{ $first: '$purchases.count' }, 0] },
        hasIconPlayer: { $cond: [{ $gt: [{ $size: '$iconLookup' }, 0] }, 1, 0] },
        maxSquadSize: { $ifNull: ['$maxSquadSize', 11] },
      },
    },
    {
      $addFields: {
        playersCount: { $add: ['$purchasedPlayersCount', '$hasIconPlayer'] },
        remainingPurse: { $subtract: ['$initialPurse', '$spent'] },
      },
    },
    {
      $addFields: {
        availableSlots: { $max: [0, { $subtract: ['$maxSquadSize', '$playersCount'] }] },
      },
    },
    {
      $project: {
        name: 1,
        shortName: 1,
        logoUrl: 1,
        primaryColor: 1,
        initialPurse: 1,
        spent: 1,
        remainingPurse: 1,
        maxSquadSize: 1,
        contactNumber: 1,
        playersCount: 1,
        purchasedPlayersCount: 1,
        availableSlots: 1,
        iconPlayerId: 1,
      },
    }
  );

  const rows = await Team.aggregate<TeamAggregateRow>(pipeline);

  const iconIds = rows
    .map((r) => r.iconPlayerId)
    .filter((id): id is Types.ObjectId => Boolean(id));
  const teamIds = rows.map((r) => r._id);

  const [iconDocs, soldDocs] =
    rows.length > 0
      ? await Promise.all([
          Player.find({
            isIconPlayer: true,
            $or: [{ _id: { $in: iconIds } }, { assignedTeamId: { $in: teamIds } }],
          })
            .populate<{ assignedTeamId: { _id: Types.ObjectId; name: string; shortName: string } | null }>(
              'assignedTeamId',
              'name shortName'
            )
            .lean(),
          Player.find({
            team: { $in: teamIds },
            status: 'sold',
            isIconPlayer: { $ne: true },
          })
            .sort({ soldAt: 1, updatedAt: 1 })
            .select('_id serialNumber name playerRole imageUrl soldPrice team')
            .lean(),
        ])
      : [[], []];

  const iconByTeam = new Map<string, PlayerDTO>();
  for (const doc of iconDocs) {
    const dto = toPlayerDTO(doc as any);
    if (dto.assignedTeamId) iconByTeam.set(dto.assignedTeamId, dto);
  }

  const purchasesByTeam = new Map<string, PublicSquadPlayerDTO[]>();
  for (const p of soldDocs) {
    if (!p.team) continue;
    const tid = String(p.team);
    const list = purchasesByTeam.get(tid) ?? [];
    list.push({
      _id: String(p._id),
      serialNumber: p.serialNumber,
      name: p.name,
      playerRole: p.playerRole,
      imageUrl: p.imageUrl ?? null,
      soldPrice: p.soldPrice ?? null,
      playerType: 'AUCTION_PURCHASE',
    });
    purchasesByTeam.set(tid, list);
  }

  return rows.map((t) => {
    const teamId = String(t._id);
    const iconPlayer = iconByTeam.get(teamId) ?? null;
    const iconPlayerId = iconPlayer?._id ?? (t.iconPlayerId ? String(t.iconPlayerId) : null);
    const signedPlayers: PublicSquadPlayerDTO[] = [
      ...(iconPlayer
        ? [
            {
              _id: iconPlayer._id,
              serialNumber: iconPlayer.serialNumber,
              name: iconPlayer.name,
              playerRole: iconPlayer.playerRole,
              imageUrl: iconPlayer.imageUrl,
              soldPrice: null,
              playerType: 'ICON' as const,
            },
          ]
        : []),
      ...(purchasesByTeam.get(teamId) ?? []),
    ];
    const bidLimit = calculateTeamBidLimit({
      remainingPurse: t.remainingPurse,
      maxSquadSize: t.maxSquadSize,
      purchasedPlayersCount: t.purchasedPlayersCount,
      hasIconPlayer: Boolean(iconPlayer),
    });
    return {
      _id: teamId,
      name: t.name,
      shortName: t.shortName,
      logoUrl: t.logoUrl ?? null,
      primaryColor: t.primaryColor,
      initialPurse: t.initialPurse,
      spent: t.spent,
      remainingPurse: t.remainingPurse,
      maxSquadSize: t.maxSquadSize,
      contactNumber: typeof t.contactNumber === 'string' ? t.contactNumber : '',
      playersCount: t.playersCount,
      purchasedPlayersCount: t.purchasedPlayersCount,
      availableSlots: t.availableSlots,
      requiredReserve: bidLimit.requiredReserve,
      maxAllowedBid: bidLimit.maxAllowedBid,
      iconPlayerId,
      iconPlayer,
      signedPlayers,
    };
  });
}

export async function getTeamById(id: string): Promise<TeamDetailDTO> {
  assertValidObjectId(id);
  const teams = await listTeams(new Types.ObjectId(id));
  const team = teams[0];
  if (!team) {
    throw new AppError('Team not found', 404);
  }

  const rawPlayers = await Player.find({
    team: team._id,
    status: 'sold',
    isIconPlayer: { $ne: true },
  })
    .sort({ soldAt: 1, updatedAt: 1 })
    .populate<{ team: { _id: Types.ObjectId; name: string; shortName: string } | null }>(
      'team',
      'name shortName'
    )
    .lean();

  const purchasedPlayers = rawPlayers.map((p) => toPlayerDTO(p as any));

  // Icon player is always listed at the top of the squad list, followed by auction purchases
  const squadPlayers: SquadPlayerDTO[] = [
    ...(team.iconPlayer ? [{ ...team.iconPlayer, playerType: 'ICON' as const }] : []),
    ...purchasedPlayers.map((p) => ({ ...p, playerType: 'AUCTION_PURCHASE' as const })),
  ];

  let cumulativeSpent = 0;
  const spendingHistory: SpendingHistoryItemDTO[] = purchasedPlayers.map((p) => {
    const amount = p.soldPrice ?? 0;
    cumulativeSpent += amount;
    return {
      playerId: p._id,
      serialNumber: p.serialNumber,
      playerName: p.name,
      playerRole: p.playerRole,
      imageUrl: p.imageUrl,
      amount,
      purchasedAt: p.soldAt ?? p.updatedAt,
      cumulativeSpent,
      remainingAfter: team.initialPurse - cumulativeSpent,
    };
  });

  return {
    ...team,
    squadPlayers,
    purchasedPlayers,
    spendingHistory,
  };
}

export async function createTeam(input: CreateTeamInput): Promise<TeamDTO> {
  const duplicate = await Team.findOne({
    $or: [
      { name: { $regex: `^${input.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
      { shortName: input.shortName },
    ],
  }).lean();

  if (duplicate) {
    throw new AppError(
      duplicate.shortName === input.shortName
        ? `Team short name "${input.shortName}" is already in use`
        : `Team name "${input.name}" already exists`,
      409
    );
  }

  const created = await Team.create(input);
  const [dto] = await listTeams(created._id);
  return dto;
}

export async function updateTeam(id: string, input: UpdateTeamInput): Promise<TeamDTO> {
  assertValidObjectId(id);

  const team = await Team.findById(id);
  if (!team) {
    throw new AppError('Team not found', 404);
  }

  if (input.name !== undefined || input.shortName !== undefined) {
    const orChecks = [];
    if (input.name !== undefined) {
      orChecks.push({
        name: { $regex: `^${input.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      });
    }
    if (input.shortName !== undefined) {
      orChecks.push({ shortName: input.shortName });
    }
    const duplicate = await Team.findOne({ _id: { $ne: team._id }, $or: orChecks }).lean();
    if (duplicate) {
      throw new AppError(
        input.shortName && duplicate.shortName === input.shortName
          ? `Team short name "${input.shortName}" is already in use`
          : `Team name "${input.name}" already exists`,
        409
      );
    }
  }

  // Ensure budget / squad size edits don't violate existing purchases
  const [currentStats] = await listTeams(team._id);
  if (input.initialPurse !== undefined && input.initialPurse < currentStats.spent) {
    throw new AppError(
      `Initial purse cannot be less than the amount already spent (${currentStats.spent})`,
      400
    );
  }
  if (input.maxSquadSize !== undefined && input.maxSquadSize < currentStats.playersCount) {
    throw new AppError(
      `Maximum squad size cannot be less than purchased players count (${currentStats.playersCount})`,
      400
    );
  }

  if (input.name !== undefined) team.name = input.name;
  if (input.shortName !== undefined) team.shortName = input.shortName;
  if (input.primaryColor !== undefined) team.primaryColor = input.primaryColor;
  if (input.initialPurse !== undefined) team.initialPurse = input.initialPurse;
  if (input.maxSquadSize !== undefined) team.maxSquadSize = input.maxSquadSize;
  if (input.contactNumber !== undefined) team.contactNumber = input.contactNumber;
  if (input.logoUrl !== undefined) team.logoUrl = input.logoUrl;

  await team.save();
  const [updated] = await listTeams(team._id);
  return updated;
}

export async function updateTeamLogo(id: string, buffer: Buffer): Promise<TeamDTO> {
  assertValidObjectId(id);

  const team = await Team.findById(id);
  if (!team) {
    throw new AppError('Team not found', 404);
  }

  const { imageUrl } = await saveTeamLogo(buffer);
  const previousLogo = team.logoUrl;
  team.logoUrl = imageUrl;
  await team.save();

  if (previousLogo && previousLogo !== imageUrl) {
    await deleteStoredFile(previousLogo).catch(() => {});
  }

  const [updated] = await listTeams(team._id);
  return updated;
}

export async function deleteTeam(id: string): Promise<void> {
  assertValidObjectId(id);

  const team = await Team.findById(id);
  if (!team) {
    throw new AppError('Team not found', 404);
  }

  const purchasedCount = await Player.countDocuments({ team: team._id, status: 'sold' });
  if (purchasedCount > 0) {
    throw new AppError(
      `Cannot delete ${team.name} because it has ${purchasedCount} purchased player(s)`,
      409
    );
  }

  const logoToDelete = team.logoUrl;
  await team.deleteOne();

  if (logoToDelete) {
    await deleteStoredFile(logoToDelete).catch(() => {});
  }
}
