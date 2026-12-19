import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  User,
  Mail,
  Lock,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      return setError('Please enter your full name.');
    }
    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters long.');
    }
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      const user = await register(form.name.trim(), form.email.trim(), form.password);
      showToast(`Welcome to CampusConnect, ${user.name}!`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create your account.');
    } finally {
      setSubmitting(false);
    }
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
            Never miss another <span className="text-accent">campus opportunity.</span>
          </h1>
          <p className="auth-side-desc">
            Create your free student account to explore upcoming hackathons, reserve workshop seats,
            and manage every registration in one place.
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight">
              <span className="auth-highlight-icon"><CheckCircle2 size={16} /></span>
              <span>Secure hashed passwords &amp; JWT session tokens</span>
            </div>
            <div className="auth-highlight">
              <span className="auth-highlight-icon"><CheckCircle2 size={16} /></span>
              <span>Instant feedback &amp; seat availability protection</span>
            </div>
            <div className="auth-highlight">
              <span className="auth-highlight-icon"><CheckCircle2 size={16} /></span>
              <span>Easy cancellation when your schedule changes</span>
            </div>
          </div>
        </div>

        <p className="text-subtle" style={{ fontSize: '12.5px' }}>
          Student accounts receive read &amp; registration access automatically.
        </p>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <h2 className="auth-card-title">Create your account</h2>
          <p className="auth-card-sub">Join CampusConnect as a student in seconds.</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && (
              <div className="form-error-banner">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="name">Full Name</label>
              <div className="input-with-icon">
                <span className="input-icon"><User size={16} /></span>
                <input
                  id="name"
                  name="name"
                  className="input"
                  placeholder="e.g. Aarav Sharma"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="email">College Email</label>
              <div className="input-with-icon">
                <span className="input-icon"><Mail size={16} /></span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="input"
                  placeholder="you@college.edu"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="password">Password</label>
              <div className="input-with-icon">
                <span className="input-icon"><Lock size={16} /></span>
                <input
                  id="password"
                  name="password"
                  type="password"
                  className="input"
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="confirmPassword">Confirm Password</label>
              <div className="input-with-icon">
                <span className="input-icon"><Lock size={16} /></span>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  className="input"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Create Student Account'}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="text-muted" style={{ marginTop: 18, fontSize: '13px', textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" className="text-accent" style={{ fontWeight: 600 }}>
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
