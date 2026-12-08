import { Player, PlayerStatus } from '../models/Player';
import { Team } from '../models/Team';
import type { DashboardStatsDTO } from '../types/dto';

interface StatusRow {
  _id: PlayerStatus;
  count: number;
  spent: number;
}

interface PurseRow {
  totalTeams: number;
  totalPurse: number;
}

/**
 * Aggregates tournament & auction statistics.
 * Icon players are counted separately (`iconPlayers`) and excluded from
 * `auctionablePlayers`, `playersSold`, `playersUnsold`, `playersPending`, and `totalSpent`.
 */
export async function getDashboardStats(): Promise<DashboardStatsDTO> {
  const [iconPlayers, auctionStatusRows, purseRows] = await Promise.all([
    Player.countDocuments({ isIconPlayer: true }),
    Player.aggregate<StatusRow>([
      { $match: { isIconPlayer: { $ne: true } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          spent: { $sum: { $ifNull: ['$soldPrice', 0] } },
        },
      },
    ]),
    Team.aggregate<PurseRow>([
      {
        $group: {
          _id: null,
          totalTeams: { $sum: 1 },
          totalPurse: { $sum: '$initialPurse' },
        },
      },
    ]),
  ]);

  const countFor = (status: PlayerStatus) =>
    auctionStatusRows.find((r) => r._id === status)?.count ?? 0;

  const auctionablePlayers = auctionStatusRows.reduce((sum, r) => sum + r.count, 0);
  const totalPlayers = iconPlayers + auctionablePlayers;
  const totalSpent = auctionStatusRows.find((r) => r._id === 'sold')?.spent ?? 0;
  const totalPurse = purseRows[0]?.totalPurse ?? 0;

  return {
    totalPlayers,
    iconPlayers,
    auctionablePlayers,
    playersSold: countFor('sold'),
    playersUnsold: countFor('unsold'),
    playersPending: countFor('pending'),
    totalTeams: purseRows[0]?.totalTeams ?? 0,
    totalPurse,
    totalSpent,
    remainingPurse: totalPurse - totalSpent,
  };
}
