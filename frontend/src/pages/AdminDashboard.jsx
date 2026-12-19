import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarRange,
  Users,
  TicketCheck,
  TrendingUp,
  Plus,
  AlertTriangle,
  ArrowRight,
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
      .catch((err) => setError(err.message || 'Could not load admin analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading admin analytics...</span>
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

  const { summary, categories, capacity_alerts: alerts, top_events: topEvents, recent_registrations: recent } = data;
  const maxCategoryRegs = Math.max(...categories.map((c) => c.registrations), 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Overview</h1>
          <p className="page-subtitle">
            Monitor campus event performance, student registrations, and seat capacity in real time.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/admin/registrations" className="btn btn-secondary btn-sm">
            <Users size={15} />
            Participants
          </Link>
          <Link to="/admin/events" className="btn btn-primary btn-sm">
            <Plus size={15} />
            Manage Events
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Total Events"
          value={summary.total_events}
          hint={`${summary.upcoming_events} upcoming · ${summary.past_events} past`}
          icon={CalendarRange}
        />
        <StatCard
          label="Active Registrations"
          value={summary.active_registrations}
          hint={`${summary.cancelled_registrations} cancelled`}
          icon={TicketCheck}
          accent
        />
        <StatCard
          label="Registered Students"
          value={summary.total_students}
          hint="Student accounts on platform"
          icon={Users}
        />
        <StatCard
          label="Seat Utilization"
          value={`${summary.utilization_rate}%`}
          hint={`${summary.active_registrations} / ${summary.total_capacity} total seats`}
          icon={TrendingUp}
        />
      </div>

      <div className="dashboard-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Registrations by Category</h2>
                <p className="panel-subtitle">Engagement across event tracks</p>
              </div>
            </div>

            {categories.length === 0 ? (
              <p className="text-muted">No event categories yet.</p>
            ) : (
              <div className="bar-list">
                {categories.map((cat) => {
                  const meta = getCategoryMeta(cat.category);
                  const pct = Math.round((cat.registrations / maxCategoryRegs) * 100);
                  return (
                    <div key={cat.category} className="bar-row">
                      <div className="bar-row-top">
                        <span style={{ fontWeight: 600, color: meta.color }}>
                          {cat.category}
                        </span>
                        <span className="text-muted tabular">
                          {cat.registrations} regs · {cat.events} {cat.events === 1 ? 'event' : 'events'}
                        </span>
                      </div>
                      <div className="progress-track" style={{ height: 8 }}>
                        <div
                          className="progress-fill"
                          style={{ width: `${pct}%`, background: meta.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Recent Registrations</h2>
                <p className="panel-subtitle">Latest student activity across all events</p>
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
                        <span className="text-subtle" style={{ fontWeight: 400 }}>
                          registered for
                        </span>{' '}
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
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={16} color="#fbbf24" />
                  Capacity Alerts
                </h2>
                <p className="panel-subtitle">Upcoming events at 70%+ capacity</p>
              </div>
            </div>

            {alerts.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '13px' }}>
                All upcoming events have comfortable seat availability.
              </p>
            ) : (
              <div className="compact-list">
                {alerts.map((event) => (
                  <Link
                    key={event.id}
                    to={`/admin/registrations?event_id=${event.id}`}
                    className="compact-item"
                  >
                    <div className="compact-item-main">
                      <div className="compact-item-title">{event.title}</div>
                      <div className="compact-item-sub tabular">
                        {event.registered_count}/{event.capacity} seats · {formatDate(event.event_date)}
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

          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Top Events</h2>
                <p className="panel-subtitle">Highest active registration counts</p>
              </div>
            </div>

            <div className="compact-list">
              {topEvents.map((event, index) => (
                <div key={event.id} className="compact-item">
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 7,
                      background: index === 0 ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      border: `1px solid ${index === 0 ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                      color: index === 0 ? 'var(--accent)' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                    className="tabular"
                  >
                    {index + 1}
                  </div>
                  <div className="compact-item-main">
                    <div className="compact-item-title">{event.title}</div>
                    <div className="compact-item-sub">{event.category}</div>
                  </div>
                  <span className="tabular" style={{ fontWeight: 600, fontSize: 13 }}>
                    {event.registered_count}
                    <span className="text-subtle" style={{ fontWeight: 400 }}>
                      /{event.capacity}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
