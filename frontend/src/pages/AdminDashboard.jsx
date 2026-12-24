import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CalendarRange,
  Users,
  TicketCheck,
  ClipboardCheck,
  PlusCircle,
  AlertTriangle,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import {
  formatDate,
  formatDateTime,
  getCategoryMeta,
} from '../utils/eventHelpers';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAdminDashboard()
      .then(setData)
      .catch((err) => setError(err.message || 'Could not load college-wide dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading college-wide analytics...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="form-error-banner">
        <span>{error || 'No dashboard data available.'}</span>
      </div>
    );
  }

  const {
    summary,
    club_overview: clubOverview = [],
    categories = [],
    capacity_alerts: alerts = [],
    recent_registrations: recent = [],
  } = data;

  const maxCatRegs = Math.max(...categories.map((c) => c.registrations), 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Super Admin Dashboard</h1>
          <p className="page-subtitle">
            Centralized college-wide oversight across all clubs, events, approvals, and student registrations.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/event-approvals" className="btn btn-purple btn-sm">
            <ClipboardCheck size={15} />
            Approvals ({summary.pending_event_approvals})
          </Link>
          <Link to="/admin/clubs" className="btn btn-primary btn-sm">
            <Plus size={15} />
            Manage Clubs
          </Link>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <StatCard
          label="Total Students"
          value={summary.total_students}
          hint={`${summary.total_club_admins} club admins · ${summary.total_super_admins} super`}
          icon={Users}
        />
        <StatCard
          label="Approved Clubs"
          value={summary.total_clubs}
          hint={`${summary.pending_club_requests} pending requests`}
          icon={Building2}
        />
        <StatCard
          label="Total Events"
          value={summary.total_events}
          hint={`${summary.upcoming_events} upcoming · ${summary.pending_event_approvals} pending`}
          icon={CalendarRange}
        />
        <StatCard
          label="Active Registrations"
          value={summary.active_registrations}
          hint={`${summary.utilization_rate}% seat utilization`}
          icon={TicketCheck}
          accent
        />
      </div>

      {(summary.pending_club_requests > 0 || summary.pending_event_approvals > 0) && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 14,
            marginBottom: 22,
          }}
        >
          {summary.pending_club_requests > 0 && (
            <Link to="/admin/club-requests" className="info-callout" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <PlusCircle size={18} />
                <span>
                  <strong>{summary.pending_club_requests} Pending Club {summary.pending_club_requests === 1 ? 'Request' : 'Requests'}</strong> awaiting review.
                </span>
              </span>
              <ArrowRight size={15} />
            </Link>
          )}
          {summary.pending_event_approvals > 0 && (
            <Link to="/admin/event-approvals" className="info-callout" style={{ justifyContent: 'space-between', alignItems: 'center', background: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <ClipboardCheck size={18} />
                <span>
                  <strong>{summary.pending_event_approvals} Pending Event {summary.pending_event_approvals === 1 ? 'Approval' : 'Approvals'}</strong> awaiting review.
                </span>
              </span>
              <ArrowRight size={15} />
            </Link>
          )}
        </div>
      )}

      <div className="dashboard-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Club-wise Event Overview</h2>
                <p className="panel-subtitle">Events, pending submissions, and registrations by club</p>
              </div>
              <Link to="/admin/clubs" className="btn btn-ghost btn-sm text-accent">
                All Clubs <ArrowRight size={14} />
              </Link>
            </div>

            <div className="table-wrap" style={{ border: 'none' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Club</th>
                    <th>Events</th>
                    <th>Pending</th>
                    <th>Registrations</th>
                  </tr>
                </thead>
                <tbody>
                  {clubOverview.slice(0, 8).map((c) => {
                    const meta = getCategoryMeta(c.category);
                    return (
                      <tr key={c.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{c.club_name}</div>
                          <div style={{ fontSize: 11.5, color: meta.color }}>{c.category}</div>
                        </td>
                        <td className="tabular">{c.events}</td>
                        <td className="tabular">
                          {c.pending_events > 0 ? (
                            <span className="badge badge-warning">{c.pending_events}</span>
                          ) : (
                            <span className="text-subtle">0</span>
                          )}
                        </td>
                        <td className="tabular">
                          <strong>{c.registrations}</strong>
                          <span className="text-subtle"> / {c.capacity}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Recent Registrations</h2>
                <p className="panel-subtitle">Live student activity across all clubs</p>
              </div>
              <Link to="/admin/registrations" className="btn btn-ghost btn-sm text-accent">
                View All <ArrowRight size={14} />
              </Link>
            </div>

            {recent.length === 0 ? (
              <p className="text-muted">No registrations yet.</p>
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
                        {reg.event?.club_name} · {formatDateTime(reg.registration_date)}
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
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Registrations by Category</h2>
                <p className="panel-subtitle">College-wide engagement</p>
              </div>
            </div>
            <div className="bar-list">
              {categories.map((cat) => {
                const meta = getCategoryMeta(cat.category);
                const pct = Math.round((cat.registrations / maxCatRegs) * 100);
                return (
                  <div key={cat.category} className="bar-row">
                    <div className="bar-row-top">
                      <span style={{ fontWeight: 600, color: meta.color }}>{cat.category}</span>
                      <span className="text-muted tabular">{cat.registrations} regs</span>
                    </div>
                    <div className="progress-track" style={{ height: 8 }}>
                      <div className="progress-fill" style={{ width: `${pct}%`, background: meta.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={16} color="var(--warning)" />
                  Capacity Alerts
                </h2>
                <p className="panel-subtitle">Upcoming events at 70%+ capacity</p>
              </div>
            </div>
            {alerts.length === 0 ? (
              <p className="text-muted" style={{ fontSize: 13 }}>All upcoming events have open capacity.</p>
            ) : (
              <div className="compact-list">
                {alerts.map((event) => (
                  <Link key={event.id} to={`/admin/registrations?event_id=${event.id}`} className="compact-item">
                    <div className="compact-item-main">
                      <div className="compact-item-title">{event.title}</div>
                      <div className="compact-item-sub tabular">
                        {event.club_name} · {event.registered_count}/{event.capacity} · {formatDate(event.event_date)}
                      </div>
                    </div>
                    <span className={`badge ${event.fill_percentage >= 100 ? 'badge-danger' : 'badge-warning'} tabular`}>
                      {Math.round(event.fill_percentage)}%
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
