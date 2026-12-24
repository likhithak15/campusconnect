import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  CalendarCheck2,
  Mail,
  Lock,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Building2,
  Compass,
} from 'lucide-react';
import { useAuth, getHomePathForRole } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const SHOW_DEMO_ACCOUNTS =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_ACCOUNTS === 'true';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      const roleHome = getHomePathForRole(user.role);
      if (from) {
        if (user.role === 'super_admin' && from.startsWith('/admin')) {
          navigate(from, { replace: true });
          return;
        }
        if (user.role === 'club_admin' && from.startsWith('/club-admin')) {
          navigate(from, { replace: true });
          return;
        }
        if (user.role === 'student' && !from.startsWith('/admin') && !from.startsWith('/club-admin')) {
          navigate(from, { replace: true });
          return;
        }
      }
      navigate(roleHome, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-side">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <CalendarCheck2 size={18} strokeWidth={2.3} />
          </span>
          <span>CampusConnect</span>
        </Link>

        <div>
          <h1 className="auth-side-headline">
            One Campus. Every Club. <span className="text-accent">One Platform.</span>
          </h1>
          <p className="auth-side-desc">
            A unified platform for College Administrators, Club Admins, and Students — with
            club-isolated permissions and structured event approvals.
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight">
              <span className="auth-highlight-icon"><ShieldCheck size={16} /></span>
              <span>Super Admin oversight across every club and event</span>
            </div>
            <div className="auth-highlight">
              <span className="auth-highlight-icon"><Building2 size={16} /></span>
              <span>Dedicated Club Admin dashboards with strict access control</span>
            </div>
            <div className="auth-highlight">
              <span className="auth-highlight-icon"><Compass size={16} /></span>
              <span>Unified student portal to explore all approved clubs &amp; events</span>
            </div>
          </div>
        </div>

        <p className="text-subtle" style={{ fontSize: '12.5px' }}>
          Built with React, Vite, Flask, SQLAlchemy &amp; SQLite
        </p>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <Link to="/" className="brand" style={{ marginBottom: 24, display: 'inline-flex' }}>
            <span className="brand-mark">
              <CalendarCheck2 size={17} strokeWidth={2.3} />
            </span>
            <span>CampusConnect</span>
          </Link>

          <h2 className="auth-card-title">Welcome back</h2>
          <p className="auth-card-sub">Sign in to open your role-specific dashboard.</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && (
              <div className="form-error-banner">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="email">Email Address</label>
              <div className="input-with-icon">
                <span className="input-icon"><Mail size={16} /></span>
                <input
                  id="email"
                  type="email"
                  className="input"
                  placeholder="you@campusconnect.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="password">Password</label>
              <div className="input-with-icon">
                <span className="input-icon"><Lock size={16} /></span>
                <input
                  id="password"
                  type="password"
                  className="input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="text-muted" style={{ marginTop: 18, fontSize: '13px', textAlign: 'center' }}>
            New to CampusConnect?{' '}
            <Link to="/register" className="text-accent" style={{ fontWeight: 600 }}>
              Create a student account
            </Link>
          </p>

          {SHOW_DEMO_ACCOUNTS && (
            <div className="demo-box">
              <div className="demo-box-title">Quick-Fill Local Demo Accounts</div>
              <div className="demo-btn-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fillDemo('student@campusconnect.edu', 'Student@123')}
                >
                  Student
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fillDemo('coding.admin@campusconnect.edu', 'Club@123')}
                >
                  Club Admin
                </button>
                <button
                  type="button"
                  className="btn btn-purple btn-sm"
                  onClick={() => fillDemo('admin@campusconnect.edu', 'Admin@123')}
                >
                  Super Admin
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
