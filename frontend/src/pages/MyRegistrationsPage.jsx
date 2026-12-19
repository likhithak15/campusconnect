import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  XCircle,
  Compass,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate, formatDateTime, getCategoryMeta } from '../utils/eventHelpers';

export default function MyRegistrationsPage() {
  const { showToast } = useToast();
  const [registrations, setRegistrations] = useState([]);
  const [filter, setFilter] = useState('registered');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [targetReg, setTargetReg] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getMyRegistrations();
      setRegistrations(data.registrations || []);
    } catch (err) {
      setError(err.message || 'Could not load your registrations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleConfirmCancel = async () => {
    if (!targetReg) return;
    setCancelling(true);
    try {
      await api.cancelRegistration(targetReg.id);
      showToast('Registration cancelled successfully.', 'info');
      setTargetReg(null);
      await loadRegistrations();
    } catch (err) {
      showToast(err.message || 'Could not cancel registration.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const activeCount = registrations.filter((r) => r.status === 'registered').length;
  const cancelledCount = registrations.filter((r) => r.status === 'cancelled').length;
  const visible =
    filter === 'all'
      ? registrations
      : registrations.filter((r) => r.status === filter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Registrations</h1>
          <p className="page-subtitle">
            Track your registered events, view schedules, or cancel upcoming spots.
          </p>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${filter === 'registered' ? 'active' : ''}`}
            onClick={() => setFilter('registered')}
          >
            Active ({activeCount})
          </button>
          <button
            type="button"
            className={`tab-btn ${filter === 'cancelled' ? 'active' : ''}`}
            onClick={() => setFilter('cancelled')}
          >
            Cancelled ({cancelledCount})
          </button>
          <button
            type="button"
            className={`tab-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({registrations.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="form-error-banner" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 260 }}>
          <div className="spinner" />
          <span>Loading your registrations...</span>
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={
            filter === 'cancelled'
              ? 'No cancelled registrations'
              : 'You have no registered events yet'
          }
          description="Explore upcoming workshops, hackathons, and fests to reserve your seat."
          action={
            <Link to="/events" className="btn btn-primary btn-sm">
              <Compass size={15} />
              Browse Campus Events
            </Link>
          }
        />
      ) : (
        <div className="compact-list" style={{ gap: 14 }}>
          {visible.map((reg) => {
            const event = reg.event;
            const catMeta = getCategoryMeta(event?.category);
            return (
              <div
                key={reg.id}
                className="card card-hover"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 20,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ minWidth: 240, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                    <span
                      className="category-tag"
                      style={{
                        background: catMeta.bg,
                        color: catMeta.color,
                        borderColor: catMeta.border,
                      }}
                    >
                      {event?.category}
                    </span>
                    <span className={`badge ${reg.status === 'registered' ? 'badge-accent' : 'badge-muted'}`}>
                      {reg.status === 'registered' ? 'Registered' : 'Cancelled'}
                    </span>
                    {event?.is_past && <span className="badge badge-muted">Completed</span>}
                  </div>

                  <h3 style={{ fontSize: 17, fontWeight: 600 }}>{event?.title}</h3>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '8px 18px',
                      marginTop: 8,
                      fontSize: '12.5px',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={14} /> {formatDate(event?.event_date)}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} /> {event?.event_time}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={14} /> {event?.venue}
                    </span>
                  </div>

                  <p className="text-subtle" style={{ fontSize: '12px', marginTop: 8 }}>
                    Registered on {formatDateTime(reg.registration_date)}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Link to={`/events/${event?.id}`} className="btn btn-secondary btn-sm">
                    View Details
                    <ArrowRight size={14} />
                  </Link>

                  {reg.status === 'registered' && !event?.is_past && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setTargetReg(reg)}
                    >
                      <XCircle size={14} />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(targetReg)}
        title="Cancel Registration?"
        description={`Release your seat for "${targetReg?.event?.title}"? You can re-register later if seats are still available and the deadline hasn't passed.`}
        confirmLabel="Yes, Cancel"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setTargetReg(null)}
      />
    </div>
  );
}
