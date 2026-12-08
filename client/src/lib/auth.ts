/**
 * Admin session storage. The token is attached to every API request by the axios
 * interceptor in lib/api.ts (key: "token"); the backend verifies it on privileged routes.
 */
const TOKEN_KEY = 'token';
const SESSION_KEY = 'adminSession';

export interface StoredAdminSession {
  username: string;
  expiresAt: string;
}

export function saveAdminSession(token: string, session: StoredAdminSession): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event('admin-session-changed'));
}

export function clearAdminSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event('admin-session-changed'));
}

/** Returns the stored session when present and not expired (client-side hint only). */
export function getAdminSession(): StoredAdminSession | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const raw = localStorage.getItem(SESSION_KEY);
  if (!token || !raw) return null;
  try {
    const session = JSON.parse(raw) as StoredAdminSession;
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      clearAdminSession();
      return null;
    }
    return session;
  } catch {
    return null;
  }
}
