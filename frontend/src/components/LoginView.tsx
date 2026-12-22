import { useState, type FormEvent } from 'react';
import { login, setStoredToken } from '../api/client';
import type { User } from '../types';
import { ThemeToggle, type ThemeMode } from './ThemeToggle';

interface LoginViewProps {
  theme: ThemeMode;
  sessionNotice?: string | null;
  onToggleTheme: () => void;
  onLoginSuccess: (user: User) => void;
}

export function LoginView({ theme, sessionNotice, onToggleTheme, onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      setStoredToken(result.token);
      onLoginSuccess(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAdmin = () => {
    setEmail('admin@spicebox.local');
    setPassword('');
    setError(null);
  };

  const fillDemoKitchen = () => {
    setEmail('kitchen1@spicebox.local');
    setPassword('');
    setError(null);
  };

  return (
    <div className="login-page">
      <div style={{ position: 'fixed', top: 18, right: 20 }}>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <div className="login-card">
        <div className="brand" style={{ paddingLeft: 0, paddingRight: 0 }}>
          <div className="brand-mark">SB</div>
          <div>
            <div className="brand-title">SpiceBox Cloud Kitchen</div>
            <div className="brand-subtitle">Order Management System</div>
          </div>
        </div>

        <h1 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700 }}>Admin Sign In</h1>
        <p style={{ margin: '0 0 20px', fontSize: 13, color: 'var(--text-secondary)' }}>
          Sign in to enter orders and route them to kitchen locations.
        </p>

        {sessionNotice && !error && <div className="alert alert-error">{sessionNotice}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@spicebox.local"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <button type="button" className="btn-ghost" onClick={fillDemoAdmin}>
            Use Admin Email
          </button>

          <button type="button" className="btn-ghost" onClick={fillDemoKitchen}>
            Use Kitchen 1 Staff Email
          </button>
        </form>
      </div>
    </div>
  );
}
