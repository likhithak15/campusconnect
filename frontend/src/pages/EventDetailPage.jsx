import { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  UserCheck,
  Users,
  CalendarClock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AppShell from '../components/AppShell';
import PublicNavbar from '../components/PublicNavbar';
import CategoryBanner from '../components/CategoryBanner';
import ConfirmModal from '../components/ConfirmModal';
import {
  formatDate,
  getEventStatusBadge,
  getFillPercent,
} from '../utils/eventHelpers';

export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getEvent(id);
      setEvent(data.event);
    } catch (err) {
      setError(err.message || 'Event not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }

    setActionLoading(true);
    try {
      const data = await api.registerForEvent(event.id);
      showToast(data.message || 'Successfully registered!', 'success');
      await loadEvent();
    } catch (err) {
      showToast(err.message || 'Registration failed.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!event?.user_registration_id) return;
    setActionLoading(true);
    try {
      await api.cancelRegistration(event.user_registration_id);
      showToast('Your registration has been cancelled.', 'info');
      setConfirmCancelOpen(false);
      await loadEvent();
    } catch (err) {
      showToast(err.message || 'Could not cancel registration.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const content = loading ? (
    <div className="loading-screen">
      <div className="spinner" />
      <span>Loading event details...</span>
    </div>
  ) : error || !event ? (
    <div className="card" style={{ textAlign: 'center', padding: 48 }}>
      <AlertCircle size={28} color="#f87171" style={{ marginBottom: 12 }} />
      <h2 style={{ fontSize: 18 }}>{error || 'Event not found'}</h2>
      <Link to={isAuthenticated ? '/events' : '/'} className="btn btn-secondary btn-sm" style={{ marginTop: 16 }}>
        <ArrowLeft size={14} /> Back to Events
      </Link>
    </div>
  ) : (
    <div>
      <Link
        to={isAuthenticated ? '/events' : '/'}
        className="btn btn-ghost btn-sm"
        style={{ marginBottom: 18, paddingLeft: 6 }}
      >
        <ArrowLeft size={15} />
        Back to Events
      </Link>

      <div className="detail-layout">
        <div>
          <div className="detail-hero">
            <CategoryBanner event={event} height={240} />
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className={`badge badge-${getEventStatusBadge(event).tone}`}>
                {getEventStatusBadge(event).label}
              </span>
              <span className="text-muted" style={{ fontSize: '12.5px' }}>
                Organized by <strong style={{ color: 'var(--text-primary)' }}>{event.organizer}</strong>
              </span>
            </div>

            <h1 className="detail-title">{event.title}</h1>
            <p className="detail-description">{event.description}</p>

            <div className="info-grid">
              <div className="info-tile">
                <Calendar size={18} className="info-tile-icon" />
                <div>
                  <div className="info-tile-label">Event Date</div>
                  <div className="info-tile-value">{formatDate(event.event_date)}</div>
                </div>
              </div>
              <div className="info-tile">
                <Clock size={18} className="info-tile-icon" />
                <div>
                  <div className="info-tile-label">Time</div>
                  <div className="info-tile-value">{event.event_time}</div>
                </div>
              </div>
              <div className="info-tile">
                <MapPin size={18} className="info-tile-icon" />
                <div>
                  <div className="info-tile-label">Venue</div>
                  <div className="info-tile-value">{event.venue}</div>
                </div>
              </div>
              <div className="info-tile">
                <CalendarClock size={18} className="info-tile-icon" />
                <div>
                  <div className="info-tile-label">Registration Deadline</div>
                  <div className="info-tile-value">{formatDate(event.registration_deadline)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="card sticky-card">
          <h2 className="panel-title">Registration Status</h2>
          <p className="panel-subtitle" style={{ marginBottom: 18 }}>
            Live seat availability updated directly from SQLite.
          </p>

          <div style={{ marginBottom: 20 }}>
            <div className="seat-meter-header">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Users size={14} />
                <span className="tabular">
                  {event.registered_count} of {event.capacity} seats filled
                </span>
              </span>
              <span className="tabular" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {getFillPercent(event.registered_count, event.capacity)}%
              </span>
            </div>
            <div className="progress-track" style={{ height: 8 }}>
              <div
                className={`progress-fill ${
                  event.is_full ? 'danger' : getFillPercent(event.registered_count, event.capacity) >= 75 ? 'warning' : ''
                }`}
                style={{ width: `${getFillPercent(event.registered_count, event.capacity)}%` }}
              />
            </div>
            <p className="text-muted" style={{ fontSize: '12.5px', marginTop: 8 }}>
              <strong style={{ color: event.available_seats > 0 ? 'var(--accent)' : 'var(--danger)' }} className="tabular">
                {event.available_seats}
              </strong>{' '}
              {event.available_seats === 1 ? 'seat' : 'seats'} remaining
            </p>
          </div>

          {event.user_registration_status === 'registered' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'var(--accent-soft)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--accent)',
                  fontSize: '13.5px',
                  fontWeight: 500,
                }}
              >
                <CheckCircle2 size={18} />
                <span>You are registered for this event.</span>
              </div>

              {!event.is_past && (
                <button
                  type="button"
                  className="btn btn-danger btn-block"
                  onClick={() => setConfirmCancelOpen(true)}
                  disabled={actionLoading}
                >
                  <XCircle size={16} />
                  Cancel Registration
                </button>
              )}

              <Link to="/my-registrations" className="btn btn-secondary btn-block btn-sm">
                View My Registrations
              </Link>
            </div>
          ) : event.is_past ? (
            <div className="form-error-banner" style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border-default)', color: 'var(--text-secondary)' }}>
              <AlertCircle size={16} />
              <span>This event has already concluded.</span>
            </div>
          ) : event.deadline_passed ? (
            <div className="form-error-banner" style={{ background: 'var(--warning-soft)', borderColor: 'rgba(251,191,36,0.28)', color: '#fde68a' }}>
              <CalendarClock size={16} />
              <span>The registration deadline has passed.</span>
            </div>
          ) : event.is_full ? (
            <div className="form-error-banner">
              <Users size={16} />
              <span>This event is currently at full capacity.</span>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-block btn-lg"
              onClick={handleRegister}
              disabled={actionLoading}
            >
              <UserCheck size={17} />
              {actionLoading
                ? 'Registering...'
                : isAuthenticated
                ? 'Register for This Event'
                : 'Sign In to Register'}
            </button>
          )}

          {isAdmin && (
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
              <Link to="/admin/events" className="btn btn-ghost btn-sm btn-block">
                Manage Event in Admin Console
              </Link>
            </div>
          )}
        </aside>
      </div>

      <ConfirmModal
        open={confirmCancelOpen}
        title="Cancel Registration?"
        description={`Are you sure you want to cancel your spot for "${event.title}"? Your seat will be released immediately for other students.`}
        confirmLabel="Yes, Cancel Registration"
        loading={actionLoading}
        onConfirm={handleCancel}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </div>
  );

  if (isAuthenticated) {
    return <AppShell>{content}</AppShell>;
  }

  return (
    <div className="landing-page">
      <PublicNavbar />
      <main className="page-container">{content}</main>
    </div>
  );
}
