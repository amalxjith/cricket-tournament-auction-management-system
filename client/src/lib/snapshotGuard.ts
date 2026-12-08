import type { AuctionSnapshot } from '@/types';

/**
 * Stale-event guard for auction/projector snapshots.
 *
 * The backend stamps every snapshot with a monotonic `revision` taken before it reads
 * the database, so a higher revision always carries newer state. A snapshot is applied when:
 *  - nothing is displayed yet, or
 *  - it comes from a different server instance (server restarted \u2013 reset the guard), or
 *  - its revision is greater than or equal to the one currently shown
 *    (equal = same data re-sent, e.g. after reconnect; safe to apply).
 * Anything older (a delayed socket event or a slow REST response) is discarded.
 */
export function shouldApplySnapshot(
  current: AuctionSnapshot | null,
  incoming: AuctionSnapshot | null | undefined
): incoming is AuctionSnapshot {
  if (!incoming) return false;
  if (!current) return true;
  if (typeof incoming.revision !== 'number' || typeof current.revision !== 'number') return true;
  if (incoming.serverInstanceId !== current.serverInstanceId) return true;
  return incoming.revision >= current.revision;
}
