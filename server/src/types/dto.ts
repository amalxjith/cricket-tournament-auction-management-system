import type {
  IPlayerStatistics,
  PlayerLifecycleStatus,
  PlayerRole,
  PlayerStatus,
} from '../models/Player';
import type {
  AuctionLifecycleStatus,
  AuctionPhase,
  ProjectorDisplayMode,
} from '../models/AuctionState';
import type { AuctionTransactionType } from '../models/AuctionTransaction';

/** Shapes returned by the REST API (mirrored in client/src/types). */

export interface TeamRefDTO {
  _id: string;
  name: string;
  shortName: string;
}

export type PlayerStatisticsDTO = {
  matchesPlayed: number | null;
  totalRuns: number | null;
  highestScore: string | null;
  battingAverage: number | null;
  battingStrikeRate: number | null;
  totalWickets: number | null;
  bestBowlingFigures: string | null;
  bowlingEconomy: number | null;
};

export interface PlayerDTO {
  _id: string;
  serialNumber: number;
  name: string;
  playerRole: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  place: string;
  currentPlayingTeam: string;
  /** Admin-only player contact number (omitted from public projector snapshots). */
  contactNumber?: string;
  imageUrl: string | null;
  statistics: PlayerStatisticsDTO;
  basePrice: number;
  soldPrice: number | null;
  status: PlayerStatus;
  playerStatus: PlayerLifecycleStatus;
  isIconPlayer: boolean;
  assignedTeamId: string | null;
  assignedTeam: TeamRefDTO | null;
  team: TeamRefDTO | null;
  soldAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicSquadPlayerDTO {
  _id: string;
  serialNumber: number;
  name: string;
  playerRole: PlayerRole;
  imageUrl: string | null;
  soldPrice: number | null;
  playerType: 'ICON' | 'AUCTION_PURCHASE';
}

export interface TeamDTO {
  _id: string;
  name: string;
  shortName: string;
  logoUrl: string | null;
  primaryColor: string;
  initialPurse: number;
  spent: number;
  remainingPurse: number;
  maxSquadSize: number;
  /** Admin-only team contact number (omitted from public projector snapshots). */
  contactNumber?: string;
  /** Total squad count (icon player + auction purchases). */
  playersCount: number;
  /** Auction-purchased players count (excludes icon player). */
  purchasedPlayersCount: number;
  /** Remaining open squad slots (maxSquadSize - playersCount). */
  availableSlots: number;
  /** Minimum points reserved for remaining slots after a purchase (1,000 per slot). */
  requiredReserve: number;
  /** Maximum bid permitted on the current player while preserving the 1,000-point reserve. */
  maxAllowedBid: number;
  iconPlayerId: string | null;
  iconPlayer: PlayerDTO | null;
  /** Public-safe signed squad list (icon player first, then auction purchases; no contact numbers). */
  signedPlayers: PublicSquadPlayerDTO[];
}

export interface SquadPlayerDTO extends PlayerDTO {
  playerType: 'ICON' | 'AUCTION_PURCHASE';
}

export interface SpendingHistoryItemDTO {
  playerId: string;
  serialNumber: number;
  playerName: string;
  playerRole: PlayerRole;
  imageUrl: string | null;
  amount: number;
  purchasedAt: string;
  cumulativeSpent: number;
  remainingAfter: number;
}

export interface TeamDetailDTO extends TeamDTO {
  /** Full squad list with icon player first, followed by auction purchases. */
  squadPlayers: SquadPlayerDTO[];
  purchasedPlayers: PlayerDTO[];
  spendingHistory: SpendingHistoryItemDTO[];
}

export interface DashboardStatsDTO {
  totalPlayers: number;
  iconPlayers: number;
  auctionablePlayers: number;
  playersSold: number;
  playersUnsold: number;
  playersPending: number;
  totalTeams: number;
  totalPurse: number;
  totalSpent: number;
  remainingPurse: number;
}

export interface TournamentSettingsDTO {
  tournamentName: string;
  logoUrl: string | null;
  teamPurse: number;
  maxSquadSize: number;
  defaultBasePrice: number;
  bidIncrement: number;
  allowUnsoldReauction: boolean;
  /** Local (same-origin) image path for projector backgrounds; null = built-in default. */
  projectorBackgroundUrl: string | null;
}

export interface BidEntryDTO {
  teamId: string;
  teamName: string;
  teamShortName: string;
  amount: number;
  timestamp: string;
}

export interface AuctionAnnouncementDTO {
  type: 'sold' | 'unsold';
  playerId: string;
  serialNumber: number;
  playerName: string;
  playerRole: string;
  playerImageUrl: string | null;
  teamId: string | null;
  teamName: string | null;
  teamShortName: string | null;
  teamLogoUrl: string | null;
  teamColor: string | null;
  finalPrice: number | null;
  posterUrl: string | null;
  timestamp: string;
}

export interface AuctionTransactionDTO {
  _id: string;
  type: AuctionTransactionType;
  playerId: string;
  serialNumber: number;
  playerName: string;
  playerRole: string;
  teamId: string | null;
  teamName: string | null;
  teamShortName: string | null;
  amount: number;
  posterUrl: string | null;
  undone: boolean;
  createdAt: string;
}

/** What the projector is actually rendering (derived on the server, the source of truth). */
export type ProjectorPresentationState =
  | 'LOADING'
  | 'LIVE_AUCTION'
  | 'SOLD_ANNOUNCEMENT'
  | 'UNSOLD_ANNOUNCEMENT'
  | 'TEAM_SQUADS'
  | 'THANK_YOU';

export interface ProjectorPresentationDTO {
  state: ProjectorPresentationState;
  mode: ProjectorDisplayMode;
  version: number;
  updatedAt: string | null;
}

export interface AuctionSnapshotDTO {
  /** Monotonic snapshot revision; clients must ignore snapshots older than the one shown. */
  revision: number;
  /** Changes on every server restart so clients can reset their revision guard. */
  serverInstanceId: string;
  presentation: ProjectorPresentationDTO;
  status: AuctionLifecycleStatus;
  phase: AuctionPhase;
  currentPlayer: PlayerDTO | null;
  basePrice: number;
  currentBid: number;
  /** Authoritative next bid amount & increment computed by the backend. */
  nextBid: number;
  nextIncrement: number;
  highestBidder: TeamDTO | null;
  bidCount: number;
  bidHistory: BidEntryDTO[];
  lastAnnouncement: AuctionAnnouncementDTO | null;
  canUndoLastSale: boolean;
  startedAt: string | null;
  completedAt: string | null;
  settings: TournamentSettingsDTO;
  stats: DashboardStatsDTO;
  teams: TeamDTO[];
}

export type { IPlayerStatistics };
