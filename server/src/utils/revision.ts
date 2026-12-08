import { randomUUID } from 'crypto';

/**
 * Identifies this server process. Clients reset their stale-snapshot guard when it changes
 * (e.g. after a server restart), so a clock adjustment can never freeze the projector.
 */
export const SERVER_INSTANCE_ID = randomUUID();

let lastRevision = 0;

/**
 * Returns a strictly increasing revision number (millisecond based, so it also keeps
 * increasing across restarts). A revision is taken *before* a snapshot reads its data,
 * so a snapshot with a higher revision always reflects equal-or-newer persisted state.
 */
export function nextRevision(): number {
  const now = Date.now();
  lastRevision = now > lastRevision ? now : lastRevision + 1;
  return lastRevision;
}
