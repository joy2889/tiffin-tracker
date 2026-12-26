import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { springGentle, springSnappy } from '../utils/motion';

function TiffinLogo() {
  return (
    <svg width="34" height="34" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M22 19V14C22 10.686 24.686 8 28 8H36C39.314 8 42 10.686 42 14V19" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
      <rect x="14" y="18" width="36" height="6" rx="3" fill="currentColor" />
      <rect x="13" y="27" width="38" height="10" rx="3.5" fill="currentColor" fillOpacity="0.95" />
      <rect x="13" y="40" width="38" height="10" rx="3.5" fill="currentColor" fillOpacity="0.72" />
      <rect x="13" y="53" width="38" height="7" rx="3" fill="currentColor" fillOpacity="0.48" />
    </svg>
  );
}

export default function LoginView({ auth, userName, onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const handleSubmit = (e) => {
    e.preventDefault();
    const okUser = username.trim().toLowerCase() === (auth?.username || 'tiffin').toLowerCase();
    const okPass = password === (auth?.password || 'dabba2026');

    if (okUser && okPass) {
      setError('');
      onLogin(remember);
    } else {
      setError('Incorrect username or password. Please try again.');
      setShakeKey((k) => k + 1);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <main className="login-page" style={{ flex: 1, minHeight: 'auto' }}>
        <motion.div
          key={shakeKey}
          className="login-card"
          initial={shakeKey === 0 ? { opacity: 0, y: 22, scale: 0.96 } : { x: 0 }}
          animate={
            shakeKey === 0
              ? { opacity: 1, y: 0, scale: 1 }
              : { x: [-9, 9, -6, 6, -3, 0] }
          }
          transition={shakeKey === 0 ? springGentle : { duration: 0.36 }}
        >
          <div className="login-hero">
            <motion.div
              className="login-emblem"
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              <TiffinLogo />
            </motion.div>
            <h1 className="login-title">DabbaNote</h1>
            <p className="login-sub">
              {userName ? `Welcome back, ${userName}. ` : ''}Log daily dabbas & track your monthly plan effortlessly.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {error && (
              <motion.div
                className="login-error"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={springSnappy}
                role="alert"
              >
                {error}
              </motion.div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="login-username">
                Username
              </label>
              <input
                id="login-username"
                type="text"
                className="form-input"
                placeholder="Enter username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  type={showPwd ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter password"
                  autoComplete="current-password"
                  style={{ paddingRight: 42 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPwd((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                    padding: 4,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.84rem',
                color: 'var(--text-secondary)',
                marginBottom: 18,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                style={{ accentColor: 'var(--accent)', width: 15, height: 15 }}
              />
              Keep me signed in on this device
            </label>

            <motion.button
              type="submit"
              className="btn btn-primary btn-lg btn-full"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              transition={springSnappy}
            >
              Open Tracker
              <ArrowRight size={17} />
            </motion.button>
          </form>
        </motion.div>
      </main>

      <footer className="app-footer">
        made with <span className="heart" aria-label="love">♥️</span> by J
      </footer>
    </div>
  );
}
