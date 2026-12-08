/**
 * ⚠️ TEMPORARY UI PREVIEW DATA – NOT APPLICATION DATA.
 */
import type { PlayerRole, PlayerStatistics, PlayerStatus } from '@/types';

export interface PreviewTeamRecord {
  _id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  initialPurse: number;
  maxSquadSize: number;
}

export interface PreviewPlayerRecord {
  serialNumber: number;
  name: string;
  playerRole: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  place: string;
  currentPlayingTeam: string;
  contactNumber?: string;
  statistics: Partial<PlayerStatistics>;
  basePrice: number;
  status: PlayerStatus;
  soldPrice?: number;
  teamId?: string;
}

const PURSE = 30_000;

export const previewTeams: PreviewTeamRecord[] = [
  { _id: 'pt1', name: 'Royal Strikers', shortName: 'RST', primaryColor: '#DC2626', initialPurse: PURSE, maxSquadSize: 11 },
  { _id: 'pt2', name: 'Coastal Titans', shortName: 'CTI', primaryColor: '#0EA5E9', initialPurse: PURSE, maxSquadSize: 11 },
  { _id: 'pt3', name: 'Desert Falcons', shortName: 'DFA', primaryColor: '#F59E0B', initialPurse: PURSE, maxSquadSize: 11 },
  { _id: 'pt4', name: 'Northern Warriors', shortName: 'NWA', primaryColor: '#3B82F6', initialPurse: PURSE, maxSquadSize: 11 },
  { _id: 'pt5', name: 'Emerald Lions', shortName: 'ELI', primaryColor: '#10B981', initialPurse: PURSE, maxSquadSize: 11 },
  { _id: 'pt6', name: 'Thunder Hawks', shortName: 'THA', primaryColor: '#8B5CF6', initialPurse: PURSE, maxSquadSize: 11 },
  { _id: 'pt7', name: 'Golden Panthers', shortName: 'GPA', primaryColor: '#EAB308', initialPurse: PURSE, maxSquadSize: 11 },
  { _id: 'pt8', name: 'Midnight Knights', shortName: 'MKN', primaryColor: '#6366F1', initialPurse: PURSE, maxSquadSize: 11 },
];

export const previewPlayers: PreviewPlayerRecord[] = [
  {
    serialNumber: 1,
    name: 'Arjun Mehta',
    playerRole: 'Batter',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right Arm',
    place: 'Kochi',
    currentPlayingTeam: 'Ernakulam XI',
    contactNumber: '+91 9876543210',
    statistics: { matchesPlayed: 42, totalRuns: 1480, highestScore: '104*', battingAverage: 41.1, battingStrikeRate: 138.4 },
    basePrice: 1_000,
    status: 'sold',
    soldPrice: 4_500,
    teamId: 'pt1',
  },
  {
    serialNumber: 2,
    name: 'Rohan Iyer',
    playerRole: 'Bowler',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right Arm',
    place: 'Trivandrum',
    currentPlayingTeam: 'Capital Blasters',
    contactNumber: '9847012345',
    statistics: { matchesPlayed: 35, totalWickets: 52, bestBowlingFigures: '5/21', bowlingEconomy: 6.8 },
    basePrice: 1_000,
    status: 'sold',
    soldPrice: 2_500,
    teamId: 'pt2',
  },
  {
    serialNumber: 3,
    name: 'Vikram Rao',
    playerRole: 'All-rounder',
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Left Arm',
    place: 'Calicut',
    currentPlayingTeam: 'Malabar United',
    contactNumber: '+91 9447123456',
    statistics: {
      matchesPlayed: 50,
      totalRuns: 1120,
      highestScore: '78',
      battingAverage: 32.0,
      battingStrikeRate: 129.5,
      totalWickets: 46,
      bestBowlingFigures: '4/18',
      bowlingEconomy: 6.4,
    },
    basePrice: 1_500,
    status: 'sold',
    soldPrice: 6_000,
    teamId: 'pt3',
  },
  {
    serialNumber: 4,
    name: 'Karthik Nair',
    playerRole: 'Batter',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right Arm',
    place: 'Thrissur',
    currentPlayingTeam: 'Central Strikers',
    statistics: { matchesPlayed: 28, totalRuns: 790, highestScore: '86*', battingAverage: 34.3, battingStrikeRate: 142.1 },
    basePrice: 1_000,
    status: 'pending',
  },
  {
    serialNumber: 5,
    name: 'Sanjay Patel',
    playerRole: 'Batter',
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Right Arm',
    place: 'Kollam',
    currentPlayingTeam: 'South Coast CC',
    statistics: { matchesPlayed: 19, totalRuns: 410, highestScore: '61', battingAverage: 25.6, battingStrikeRate: 118.0 },
    basePrice: 500,
    status: 'unsold',
  },
  {
    serialNumber: 6,
    name: 'Aditya Sharma',
    playerRole: 'Bowler',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right Arm',
    place: 'Kannur',
    currentPlayingTeam: 'North Stars CC',
    statistics: { matchesPlayed: 31, totalWickets: 44, bestBowlingFigures: '4/14', bowlingEconomy: 7.1 },
    basePrice: 1_000,
    status: 'sold',
    soldPrice: 3_000,
    teamId: 'pt4',
  },
];

export const previewTournamentName = 'Premier Cricket League (Preview)';
