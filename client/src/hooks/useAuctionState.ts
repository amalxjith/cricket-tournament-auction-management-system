import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '@/lib/socket';
import { getErrorMessage } from '@/lib/api';
import { shouldApplySnapshot } from '@/lib/snapshotGuard';
import { auctionService } from '@/services';
import type { AuctionAnnouncement, AuctionSnapshot } from '@/types';

const SNAPSHOT_EVENTS = [
  'auction:state',
  'auction:started',
  'auction:player-selected',
  'auction:bidding-started',
  'auction:bid-updated',
  'auction:player-sold',
  'auction:player-unsold',
  'auction:paused',
  'auction:resumed',
  'auction:completed',
  'auction:reset',
  'projector:presentation-changed',
] as const;

/**
 * Shared real-time auction state hook for both Admin (/auction) and Projector (/auction/display).
 * - Fetches initial persisted state via REST for instant recovery on refresh/restart
 * - Subscribes to Socket.IO events and automatically re-syncs on reconnect
 * - Discards stale snapshots (older revision) so a delayed event never overwrites newer state
 */
export function useAuctionState(role: 'admin' | 'display') {
  const [state, setRawState] = useState<AuctionSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const latestRef = useRef<AuctionSnapshot | null>(null);

  /** Applies a snapshot only if it is not older than the one currently shown. */
  const applySnapshot = useCallback((incoming: AuctionSnapshot | null | undefined) => {
    if (!shouldApplySnapshot(latestRef.current, incoming)) return false;
    latestRef.current = incoming;
    setRawState(incoming);
    return true;
  }, []);

  const refresh = useCallback(async () => {
    try {
      const snapshot = await auctionService.getState();
      applySnapshot(snapshot);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [applySnapshot]);

  useEffect(() => {
    refresh();

    const socket = getSocket();

    const joinRoom = () => {
      setConnected(true);
      // Joining triggers the server to push the latest persisted snapshot (reconnect recovery)
      socket.emit(role === 'admin' ? 'join:admin' : 'join:display');
    };

    const onDisconnect = () => {
      setConnected(false);
    };

    const onSnapshot = (snapshot: AuctionSnapshot) => {
      applySnapshot(snapshot);
      setError(null);
      setLoading(false);
    };

    const onPosterGenerated = (payload: {
      posterUrl: string;
      announcement: AuctionAnnouncement | null;
    }) => {
      const prev = latestRef.current;
      if (!prev || !payload.announcement) return;
      // Only patch the poster onto the same announcement that is currently displayed
      if (
        prev.lastAnnouncement &&
        prev.lastAnnouncement.playerId === payload.announcement.playerId &&
        prev.lastAnnouncement.timestamp === payload.announcement.timestamp
      ) {
        const next = { ...prev, lastAnnouncement: payload.announcement };
        latestRef.current = next;
        setRawState(next);
      }
    };

    // Re-sync when a hidden projector tab becomes visible again (e.g. laptop woke from sleep)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (socket.connected) socket.emit('auction:request-state');
        else refresh();
      }
    };

    if (socket.connected) {
      joinRoom();
    }

    socket.on('connect', joinRoom);
    socket.on('disconnect', onDisconnect);
    SNAPSHOT_EVENTS.forEach((evt) => socket.on(evt, onSnapshot));
    socket.on('auction:poster-generated', onPosterGenerated);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      socket.off('connect', joinRoom);
      socket.off('disconnect', onDisconnect);
      SNAPSHOT_EVENTS.forEach((evt) => socket.off(evt, onSnapshot));
      socket.off('auction:poster-generated', onPosterGenerated);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [role, refresh, applySnapshot]);

  return { state, setState: applySnapshot, loading, error, connected, refresh };
}
