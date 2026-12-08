import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy } from 'lucide-react';
import { getErrorMessage } from '@/lib/api';
import { saveAdminSession } from '@/lib/auth';
import { authService } from '@/services';

export default function LoginPage() {
  const navigate = useNavigate();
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
      navigate('/auction');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gold/15 border border-gold/30 mb-4">
            <Trophy className="w-8 h-8 text-gold" />
          </div>
          <h1 className="font-display text-3xl font-bold text-white">Cricket Auction</h1>
          <p className="text-muted text-sm mt-1">Management System</p>
        </div>

        {/* Form */}
        <div className="card">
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
              <label className="label" htmlFor="login-username">
                Username
              </label>
              <input
                id="login-username"
                type="text"
                required
                className="input"
                placeholder="admin"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                className="input"
                placeholder="••••••••"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full justify-center mt-2">
              {busy ? 'Signing In…' : 'Sign In'}
            </button>
          </form>
        </div>

        <p className="text-center text-muted text-xs mt-6">
          Cricket Auction System &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
