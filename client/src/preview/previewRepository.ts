/**
 * ⚠️ TEMPORARY UI PREVIEW – derives API-shaped responses from previewData.ts.
 */
import type {
  AuctionStatusInfo,
  DashboardStats,
  Player,
  PlayerStatistics,
  Team,
  TeamDetail,
  TournamentSettings,
} from '@/types';
import { previewPlayers, previewTeams, previewTournamentName } from './previewData';

function fillStats(s: Partial<PlayerStatistics>): PlayerStatistics {
  return {
    matchesPlayed: s.matchesPlayed ?? null,
    totalRuns: s.totalRuns ?? null,
    highestScore: s.highestScore ?? null,
    battingAverage: s.battingAverage ?? null,
    battingStrikeRate: s.battingStrikeRate ?? null,
    totalWickets: s.totalWickets ?? null,
    bestBowlingFigures: s.bestBowlingFigures ?? null,
    bowlingEconomy: s.bowlingEconomy ?? null,
  };
}

export function getPreviewPlayers(): Player[] {
  return previewPlayers.map((p) => {
    const team = previewTeams.find((t) => t._id === p.teamId);
    return {
      _id: `pp${p.serialNumber}`,
      serialNumber: p.serialNumber,
      name: p.name,
      playerRole: p.playerRole,
      battingStyle: p.battingStyle,
      bowlingStyle: p.bowlingStyle,
      place: p.place,
      currentPlayingTeam: p.currentPlayingTeam,
      contactNumber: p.contactNumber ?? '',
      statistics: fillStats(p.statistics),
      basePrice: p.basePrice,
      soldPrice: p.soldPrice ?? null,
      status: p.status,
      playerStatus: p.status === 'sold' ? 'SOLD' : p.status === 'unsold' ? 'UNSOLD' : 'PENDING',
      isIconPlayer: false,
      assignedTeamId: null,
      assignedTeam: null,
      imageUrl: null,
      team: team ? { _id: team._id, name: team.name, shortName: team.shortName } : null,
    };
  });
}

export function getPreviewTeams(): Team[] {
  return previewTeams.map((team) => {
    const purchases = previewPlayers.filter((p) => p.teamId === team._id && p.status === 'sold');
    const spent = purchases.reduce((sum, p) => sum + (p.soldPrice ?? 0), 0);
    return {
      ...team,
      logoUrl: null,
      spent,
      remainingPurse: team.initialPurse - spent,
      contactNumber: '+91 9876543210',
      playersCount: purchases.length,
      purchasedPlayersCount: purchases.length,
      availableSlots: Math.max(0, team.maxSquadSize - purchases.length),
      requiredReserve: Math.max(0, team.maxSquadSize - purchases.length - 1) * 1_000,
      maxAllowedBid: Math.max(
        0,
        team.initialPurse - spent - Math.max(0, team.maxSquadSize - purchases.length - 1) * 1_000
      ),
      iconPlayerId: null,
      iconPlayer: null,
      signedPlayers: purchases.map((p) => ({
        _id: `pp${p.serialNumber}`,
        serialNumber: p.serialNumber,
        name: p.name,
        playerRole: p.playerRole,
        imageUrl: null,
        soldPrice: p.soldPrice ?? null,
        playerType: 'AUCTION_PURCHASE' as const,
      })),
    };
  });
}

export function getPreviewTeamDetail(id: string): TeamDetail {
  const team = getPreviewTeams().find((t) => t._id === id);
  if (!team) throw new Error('Team not found');
  const purchasedPlayers = getPreviewPlayers().filter(
    (p) => p.team?._id === id && p.status === 'sold'
  );
  let cumulative = 0;
  const spendingHistory = purchasedPlayers.map((p) => {
    const amount = p.soldPrice ?? 0;
    cumulative += amount;
    return {
      playerId: p._id,
      serialNumber: p.serialNumber,
      playerName: p.name,
      playerRole: p.playerRole,
      imageUrl: p.imageUrl,
      amount,
      purchasedAt: new Date().toISOString(),
      cumulativeSpent: cumulative,
      remainingAfter: team.initialPurse - cumulative,
    };
  });
  return {
    ...team,
    squadPlayers: purchasedPlayers.map((p) => ({ ...p, playerType: 'AUCTION_PURCHASE' as const })),
    purchasedPlayers,
    spendingHistory,
  };
}

export function getPreviewDashboardStats(): DashboardStats {
  const count = (status: Player['status']) =>
    previewPlayers.filter((p) => p.status === status).length;
  const totalPurse = previewTeams.reduce((sum, t) => sum + t.initialPurse, 0);
  const totalSpent = previewPlayers
    .filter((p) => p.status === 'sold')
    .reduce((sum, p) => sum + (p.soldPrice ?? 0), 0);

  return {
    totalPlayers: previewPlayers.length,
    iconPlayers: 0,
    auctionablePlayers: previewPlayers.length,
    playersSold: count('sold'),
    playersUnsold: count('unsold'),
    playersPending: count('pending'),
    totalTeams: previewTeams.length,
    totalPurse,
    totalSpent,
    remainingPurse: totalPurse - totalSpent,
  };
}

export function getPreviewSettings(): TournamentSettings {
  return {
    tournamentName: previewTournamentName,
    logoUrl: null,
    teamPurse: 30_000,
    maxSquadSize: 11,
    defaultBasePrice: 1_000,
    bidIncrement: 500,
    allowUnsoldReauction: true,
    projectorBackgroundUrl: null,
  };
}

export function getPreviewAuctionStatus(): AuctionStatusInfo {
  return { status: 'idle' };
}
