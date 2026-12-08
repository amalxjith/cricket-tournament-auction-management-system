import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { getErrorMessage } from '@/lib/api';
import { saveAdminSession } from '@/lib/auth';
import { authService } from '@/services';

interface AdminLoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/**
 * Lightweight Stadium-Premium sign-in modal triggered if an unauthenticated user
 * invokes a protected admin command (such as switching the projector presentation).
 */
export default function AdminLoginModal({ open, onClose, onSuccess }: AdminLoginModalProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const session = await authService.login(username.trim(), password);
      saveAdminSession(session.token, {
        username: session.user.username,
        expiresAt: session.expiresAt,
      });
      setPassword('');
      onSuccess();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Admin Authentication Required"
      subtitle="Sign in with your administrator credentials to control the projector display"
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm"
          >
            {error}
          </div>
        )}

        <div>
          <label className="label" htmlFor="admin-modal-username">
            Username
          </label>
          <input
            id="admin-modal-username"
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="admin-modal-password">
            Password
          </label>
          <input
            id="admin-modal-password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={busy} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn-primary">
            <Lock className="w-4 h-4" />
            {busy ? 'Signing in…' : 'Sign In & Continue'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
