import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import Avatar from '@/components/ui/Avatar';
import { clearAdminSession, getAdminSession, type StoredAdminSession } from '@/lib/auth';

/**
 * Signed-in admin indicator in the top navigation bar.
 * Shows the active admin username when authenticated, or a Sign In link otherwise.
 */
export default function AdminProfile() {
  const [session, setSession] = useState<StoredAdminSession | null>(() => getAdminSession());

  useEffect(() => {
    const sync = () => setSession(getAdminSession());
    window.addEventListener('admin-session-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('admin-session-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!session) {
    return (
      <Link
        to="/login"
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gold/30 text-gold text-xs font-semibold hover:bg-gold/10 transition-colors"
      >
        Sign In
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Avatar name={session.username} size="sm" />
      <div className="hidden lg:block leading-tight">
        <p className="text-white text-sm font-semibold">{session.username}</p>
        <p className="text-muted text-[11px]">Administrator</p>
      </div>
      <button
        type="button"
        onClick={clearAdminSession}
        title="Sign out"
        aria-label="Sign out"
        className="p-1.5 rounded-md text-muted hover:text-white hover:bg-white/5 transition-colors"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
}
