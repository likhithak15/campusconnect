import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  CalendarCheck2,
  Mail,
  Lock,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  TicketCheck,
  Compass,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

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
      if (user.role === 'admin') {
        navigate(from && from.startsWith('/admin') ? from : '/admin', { replace: true });
      } else {
        navigate(from && !from.startsWith('/admin') ? from : '/dashboard', { replace: true });
      }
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
            One Campus. Every Opportunity. <span className="text-accent">One Platform.</span>
          </h1>
          <p className="auth-side-desc">
            Stay ahead of every hackathon, technical workshop, seminar, and cultural fest without
            digging through chat threads.
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight">
              <span className="auth-highlight-icon"><Compass size={16} /></span>
              <span>Discover and filter events in real time</span>
            </div>
            <div className="auth-highlight">
              <span className="auth-highlight-icon"><TicketCheck size={16} /></span>
              <span>Track seats, deadlines, and your registrations</span>
            </div>
            <div className="auth-highlight">
              <span className="auth-highlight-icon"><ShieldCheck size={16} /></span>
              <span>Role-based access for students and administrators</span>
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
          <p className="auth-card-sub">Sign in to access your events dashboard.</p>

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

          <div className="demo-box">
            <div className="demo-box-title">Quick-Fill Demo Accounts (Local Assessment)</div>
            <div className="demo-btn-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('student@campusconnect.edu', 'Student@123')}
              >
                Fill Student Demo
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('admin@campusconnect.edu', 'Admin@123')}
              >
                Fill Admin Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
