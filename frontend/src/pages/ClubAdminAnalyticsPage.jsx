import { useEffect, useState, useCallback } from 'react';
import { TrendingUp, TicketCheck, CalendarRange, Armchair, Building2, AlertCircle, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import { getCategoryMeta, getApprovalBadge } from '../utils/eventHelpers';

export default function ClubAdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [selectedClubId, setSelectedClubId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getClubAdminDashboard(selectedClubId || undefined);
      setData(res);
      if (!selectedClubId && res.club?.id) setSelectedClubId(String(res.club.id));
    } catch (err) {
      setError(err.message || 'Could not load club analytics.');
    } finally {
      setLoading(false);
    }
  }, [selectedClubId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading club analytics...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <AlertCircle size={26} color="var(--danger)" style={{ marginBottom: 10 }} />
        <h2 style={{ fontSize: 18, marginBottom: 6 }}>Unable to load analytics</h2>
        <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 16 }}>{error || 'No club data returned.'}</p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadAnalytics}>
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  const { club, managed_clubs: managedClubs = [], summary, categories = [], top_events: topEvents = [] } = data;
  const maxCat = Math.max(...categories.map((c) => c.registrations), 1);
  const maxEv = Math.max(...topEvents.map((e) => e.registered_count), 1);

  return (
    <div>
      {managedClubs.length > 1 && (
        <div className="club-switcher">
          <Building2 size={16} className="text-accent" />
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
          <h1 className="page-title">{club?.club_name} Analytics</h1>
          <p className="page-subtitle">Performance breakdown across your club&apos;s events.</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Utilization Rate" value={`${summary.utilization_rate}%`} hint="Approved event seats filled" icon={TrendingUp} accent />
        <StatCard label="Active Registrations" value={summary.total_registrations} hint={`${summary.cancelled_registrations} cancelled`} icon={TicketCheck} />
        <StatCard label="Approved Events" value={summary.approved_events} hint={`${summary.pending_approvals} pending`} icon={CalendarRange} />
        <StatCard label="Open Seats Left" value={summary.available_seats} hint={`Across ${summary.upcoming_events} upcoming`} icon={Armchair} />
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h2 className="panel-title">Registrations by Category</h2>
          <p className="panel-subtitle" style={{ marginBottom: 18 }}>Tracks inside your club</p>
          {categories.length === 0 ? (
            <p className="text-muted">No events recorded yet.</p>
          ) : (
            <div className="bar-list">
              {categories.map((cat) => {
                const meta = getCategoryMeta(cat.category);
                const pct = Math.round((cat.registrations / maxCat) * 100);
                return (
                  <div key={cat.category} className="bar-row">
                    <div className="bar-row-top">
                      <span style={{ fontWeight: 600, color: meta.color }}>{cat.category}</span>
                      <span className="text-muted tabular">{cat.registrations} regs · {cat.events} events</span>
                    </div>
                    <div className="progress-track" style={{ height: 9 }}>
                      <div className="progress-fill" style={{ width: `${pct}%`, background: meta.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="panel-title">Event Turnout Comparison</h2>
          <p className="panel-subtitle" style={{ marginBottom: 18 }}>Top events by active registrations</p>
          {topEvents.length === 0 ? (
            <p className="text-muted">No events recorded yet.</p>
          ) : (
            <div className="bar-list">
              {topEvents.map((ev) => {
                const pct = Math.round((ev.registered_count / maxEv) * 100);
                const badge = getApprovalBadge(ev.approval_status);
                return (
                  <div key={ev.id} className="bar-row">
                    <div className="bar-row-top">
                      <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        {ev.title}
                        <span className={`badge badge-${badge.tone}`} style={{ fontSize: 10 }}>{badge.label}</span>
                      </span>
                      <span className="text-muted tabular">{ev.registered_count}/{ev.capacity}</span>
                    </div>
                    <div className="progress-track" style={{ height: 9 }}>
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
