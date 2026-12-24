import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarRange,
  TicketCheck,
  Clock,
  Armchair,
  FilePlus2,
  Download,
  AlertCircle,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import {
  formatDate,
  formatDateTime,
  getApprovalBadge,
  getCategoryMeta,
} from '../utils/eventHelpers';

export default function ClubAdminDashboard() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [selectedClubId, setSelectedClubId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .getClubAdminDashboard(selectedClubId || undefined)
      .then((res) => {
        setData(res);
        if (!selectedClubId && res.club?.id) {
          setSelectedClubId(String(res.club.id));
        }
      })
      .catch((err) => setError(err.message || 'Could not load club dashboard.'))
      .finally(() => setLoading(false));
  }, [selectedClubId]);

  const handleExport = async () => {
    try {
      await api.exportClubRegistrationsCsv({ club_id: selectedClubId });
      showToast('Exported your club registrations to CSV.', 'success');
    } catch (err) {
      showToast(err.message || 'Export failed.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading club dashboard...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="form-error-banner">
        <span>{error || 'No club data available.'}</span>
      </div>
    );
  }

  const {
    club,
    managed_clubs: managedClubs = [],
    summary,
    pending_events: pendingEvents = [],
    rejected_events: rejectedEvents = [],
    recent_registrations: recent = [],
  } = data;

  const meta = getCategoryMeta(club?.category);

  return (
    <div>
      {managedClubs.length > 1 && (
        <div className="club-switcher">
          <Building2 size={16} className="text-accent" />
          <span className="text-muted" style={{ fontSize: 13 }}>Viewing club:</span>
          {managedClubs.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`filter-pill ${String(c.id) === String(club?.id) ? 'active' : ''}`}
              onClick={() => setSelectedClubId(String(c.id))}
            >
              {c.club_name}
            </button>
          ))}
        </div>
      )}

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <h1 className="page-title">{club?.club_name || 'Club Dashboard'}</h1>
            <span
              className="category-tag"
              style={{ background: meta.bg, color: meta.color, borderColor: meta.border }}
            >
              {club?.category}
            </span>
          </div>
          <p className="page-subtitle">
            Manage events, monitor approvals, and track registrations exclusively for your club.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
            <Download size={15} /> Export CSV
          </button>
          <Link to="/club-admin/events?create=1" className="btn btn-primary btn-sm">
            <FilePlus2 size={15} /> Create Event
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Total Club Events"
          value={summary.total_events}
          hint={`${summary.approved_events} approved · ${summary.upcoming_events} upcoming`}
          icon={CalendarRange}
        />
        <StatCard
          label="Total Registrations"
          value={summary.total_registrations}
          hint={`${summary.cancelled_registrations} cancelled`}
          icon={TicketCheck}
          accent
        />
        <StatCard
          label="Available Seats"
          value={summary.available_seats}
          hint={`${summary.utilization_rate}% utilization rate`}
          icon={Armchair}
        />
        <StatCard
          label="Pending Approvals"
          value={summary.pending_approvals}
          hint={`${summary.rejected_events} rejected needing edits`}
          icon={Clock}
        />
      </div>

      {rejectedEvents.length > 0 && (
        <div className="rejection-callout" style={{ marginBottom: 20 }}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong>{rejectedEvents.length} rejected {rejectedEvents.length === 1 ? 'event needs' : 'events need'} your attention.</strong>{' '}
            Review the rejection reason in Manage Events, update the details, and resubmit for approval.
          </div>
          <Link to="/club-admin/events?status=rejected" className="btn btn-danger btn-sm">
            Review
          </Link>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Recent Registrations</h2>
              <p className="panel-subtitle">Latest student sign-ups for {club?.club_name}</p>
            </div>
            <Link to="/club-admin/registrations" className="btn btn-ghost btn-sm text-accent">
              View All <ArrowRight size={14} />
            </Link>
          </div>

          {recent.length === 0 ? (
            <p className="text-muted" style={{ fontSize: 13.5 }}>
              No students have registered for your club&apos;s events yet.
            </p>
          ) : (
            <div className="compact-list">
              {recent.map((reg) => (
                <div key={reg.id} className="compact-item">
                  <div className="compact-item-main">
                    <div className="compact-item-title">
                      {reg.student?.name}{' '}
                      <span className="text-subtle" style={{ fontWeight: 400 }}>registered for</span>{' '}
                      {reg.event?.title}
                    </div>
                    <div className="compact-item-sub">
                      {reg.student?.email} · {formatDateTime(reg.registration_date)}
                    </div>
                  </div>
                  <span className={`badge ${reg.status === 'registered' ? 'badge-accent' : 'badge-muted'}`}>
                    {reg.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Pending Super Admin Approval</h2>
                <p className="panel-subtitle">Hidden from students until approved</p>
              </div>
              <Link to="/club-admin/events" className="btn btn-ghost btn-sm text-accent">
                Manage <ArrowRight size={13} />
              </Link>
            </div>

            {pendingEvents.length === 0 ? (
              <p className="text-muted" style={{ fontSize: 13 }}>No events waiting for review.</p>
            ) : (
              <div className="compact-list">
                {pendingEvents.map((ev) => {
                  const badge = getApprovalBadge(ev.approval_status);
                  return (
                    <div key={ev.id} className="compact-item">
                      <div className="compact-item-main">
                        <div className="compact-item-title">{ev.title}</div>
                        <div className="compact-item-sub">
                          {formatDate(ev.event_date)} · {ev.venue}
                        </div>
                      </div>
                      <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Club Snapshot</h2>
                <p className="panel-subtitle">Public directory summary</p>
              </div>
              <Link to="/club-admin/club" className="btn btn-ghost btn-sm text-accent">
                Edit Profile
              </Link>
            </div>
            <p className="text-secondary" style={{ fontSize: 13, lineHeight: 1.6 }}>
              {club?.description}
            </p>
            <div style={{ marginTop: 12, fontSize: 12.5, color: 'var(--text-muted)' }}>
              Contact: <span style={{ color: 'var(--text-primary)' }}>{club?.contact_email || 'Not set'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
