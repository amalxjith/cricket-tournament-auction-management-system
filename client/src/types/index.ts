// Shared TypeScript interfaces – mirror server/src/types/dto.ts

export type PlayerStatus = 'pending' | 'sold' | 'unsold';
export type PlayerLifecycleStatus = 'PENDING' | 'SOLD' | 'UNSOLD' | 'ICON';
export type PlayerRole = 'Batter' | 'Bowler' | 'All-rounder';
export type PlayerFilter = 'all' | PlayerStatus;
export type RoleFilter = 'all' | PlayerRole;

export const PLAYER_ROLES: PlayerRole[] = ['Batter', 'Bowler', 'All-rounder'];

export const BATTING_STYLES = ['Right-hand bat', 'Left-hand bat'] as const;
export type BattingStyle = (typeof BATTING_STYLES)[number];

export const BOWLING_STYLES = ['Right Arm', 'Left Arm'] as const;
export type BowlingStyle = (typeof BOWLING_STYLES)[number];

export interface PlayerStatistics {
  matchesPlayed: number | null;
  totalRuns: number | null;
  highestScore: string | null;
  battingAverage: number | null;
  battingStrikeRate: number | null;
  totalWickets: number | null;
  bestBowlingFigures: string | null;
  bowlingEconomy: number | null;
}

export interface TeamRef {
  _id: string;
  name: string;
  shortName: string;
}

export interface Player {
  _id: string;
  serialNumber: number;
  name: string;
  playerRole: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  place: string;
  currentPlayingTeam: string;
  /** Admin-only contact number (omitted from public projector snapshots). */
  contactNumber?: string;
  imageUrl: string | null;
  statistics: PlayerStatistics;
  // Auction fields (separate from cricket statistics)
  basePrice: number;
  soldPrice: number | null;
  status: PlayerStatus;
  playerStatus?: PlayerLifecycleStatus;
  isIconPlayer?: boolean;
  assignedTeamId?: string | null;
  assignedTeam?: TeamRef | null;
  team: TeamRef | null;
  soldAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlayerPayload {
  serialNumber: number;
  name: string;
  playerRole: PlayerRole;
  battingStyle: BattingStyle;
  bowlingStyle: BowlingStyle;
  place: string;
  currentPlayingTeam: string;
  contactNumber?: string;
  basePrice?: number;
  status?: PlayerStatus;
  imageUrl?: string | null;
  statistics?: Partial<PlayerStatistics>;
}

export interface PublicSquadPlayer {
  _id: string;
  serialNumber: number;
  name: string;
  playerRole: PlayerRole;
  imageUrl: string | null;
  soldPrice: number | null;
  playerType: 'ICON' | 'AUCTION_PURCHASE';
}

export interface Team {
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
  playersCount: number;
  purchasedPlayersCount: number;
  availableSlots: number;
  requiredReserve?: number;
  maxAllowedBid?: number;
  iconPlayerId: string | null;
  iconPlayer: Player | null;
  signedPlayers: PublicSquadPlayer[];
}

export interface SquadPlayer extends Player {
  playerType: 'ICON' | 'AUCTION_PURCHASE';
}

export interface TeamPayload {
  name: string;
  shortName: string;
  primaryColor: string;
  initialPurse: number;
  maxSquadSize: number;
  contactNumber?: string;
  logoUrl?: string | null;
}

export interface SpendingHistoryItem {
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

export interface TeamDetail extends Team {
  squadPlayers: SquadPlayer[];
  purchasedPlayers: Player[];
  spendingHistory: SpendingHistoryItem[];
}

export interface DashboardStats {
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

export type AuctionStatus = 'idle' | 'live' | 'paused' | 'completed';
export type AuctionPhase = 'waiting' | 'player-selected' | 'bidding' | 'sold' | 'unsold';
export type AuctionTransactionType = 'sold' | 'unsold' | 'undo';

export interface AuctionStatusInfo {
  status: AuctionStatus;
  phase?: AuctionPhase;
}

export interface TournamentSettings {
  tournamentName: string;
  logoUrl: string | null;
  teamPurse: number;
  maxSquadSize: number;
  defaultBasePrice: number;
  bidIncrement: number;
  allowUnsoldReauction: boolean;
  /** Local same-origin image path for projector backgrounds; null = built-in default. */
  projectorBackgroundUrl: string | null;
}

export interface BidEntry {
  teamId: string;
  teamName: string;
  teamShortName: string;
  amount: number;
  timestamp: string;
}

export interface AuctionAnnouncement {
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

export interface AuctionTransaction {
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

/** Admin-selectable projector mode (backend validated). */
export type ProjectorDisplayMode = 'LIVE_AUCTION' | 'LOADING' | 'TEAM_SQUADS' | 'THANK_YOU';

/** What the projector is rendering – derived by the backend (source of truth). */
export type ProjectorPresentationState =
  | 'LOADING'
  | 'LIVE_AUCTION'
  | 'SOLD_ANNOUNCEMENT'
  | 'UNSOLD_ANNOUNCEMENT'
  | 'TEAM_SQUADS'
  | 'THANK_YOU';

export interface ProjectorPresentation {
  state: ProjectorPresentationState;
  mode: ProjectorDisplayMode;
  version: number;
  updatedAt: string | null;
}

export interface AuctionSnapshot {
  /** Monotonic snapshot revision used to discard stale socket events. */
  revision: number;
  serverInstanceId: string;
  presentation: ProjectorPresentation;
  status: AuctionStatus;
  phase: AuctionPhase;
  currentPlayer: Player | null;
  basePrice: number;
  currentBid: number;
  /** Authoritative next bid & increment calculated by the backend. */
  nextBid?: number;
  nextIncrement?: number;
  highestBidder: Team | null;
  bidCount: number;
  bidHistory: BidEntry[];
  lastAnnouncement: AuctionAnnouncement | null;
  canUndoLastSale: boolean;
  startedAt: string | null;
  completedAt: string | null;
  settings: TournamentSettings;
  stats: DashboardStats;
  teams: Team[];
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface AdminSession {
  token: string;
  expiresAt: string;
  user: { username: string; role: 'admin' };
}
