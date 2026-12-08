import type { AuctionStatus, PlayerFilter, PlayerStatus } from '@/types';

export type Tone = 'gold' | 'success' | 'danger' | 'muted';

export const PLAYER_STATUS_META: Record<PlayerStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Pending', tone: 'gold' },
  sold: { label: 'Sold', tone: 'success' },
  unsold: { label: 'Unsold', tone: 'danger' },
};

export const PLAYER_FILTERS: Array<{ value: PlayerFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'sold', label: 'Sold' },
  { value: 'unsold', label: 'Unsold' },
];

export const AUCTION_STATUS_META: Record<AuctionStatus, { label: string; tone: Tone; live: boolean }> = {
  idle: { label: 'Not Started', tone: 'muted', live: false },
  live: { label: 'Live', tone: 'success', live: true },
  paused: { label: 'Paused', tone: 'gold', live: false },
  completed: { label: 'Completed', tone: 'muted', live: false },
};
