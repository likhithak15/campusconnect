import { useEffect, useState, useCallback } from 'react';
import { TrendingUp, Building2, TicketCheck, Users, AlertCircle, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import { getCategoryMeta } from '../utils/eventHelpers';

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getAdminDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Could not load college-wide analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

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
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <AlertCircle size={26} color="var(--danger)" style={{ marginBottom: 10 }} />
        <h2 style={{ fontSize: 18, marginBottom: 6 }}>Unable to load analytics</h2>
        <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 16 }}>{error || 'No data returned.'}</p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadAnalytics}>
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  const { summary, club_overview: clubOverview = [], categories = [], top_events: topEvents = [] } = data;
  const maxClubRegs = Math.max(...clubOverview.map((c) => c.registrations), 1);
  const maxCatRegs = Math.max(...categories.map((c) => c.registrations), 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">College-Wide Analytics</h1>
          <p className="page-subtitle">
            Cross-club engagement, seat utilization, and top-performing campus events.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Seat Utilization" value={`${summary.utilization_rate}%`} hint={`${summary.active_registrations} / ${summary.total_capacity} seats`} icon={TrendingUp} accent />
        <StatCard label="Approved Clubs" value={summary.total_clubs} hint={`${summary.pending_club_requests} pending requests`} icon={Building2} />
        <StatCard label="Active Registrations" value={summary.active_registrations} hint={`${summary.cancelled_registrations} cancelled`} icon={TicketCheck} />
        <StatCard label="Total Students" value={summary.total_students} hint={`${summary.total_club_admins} club admins`} icon={Users} />
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h2 className="panel-title">Registrations by Club</h2>
          <p className="panel-subtitle" style={{ marginBottom: 18 }}>Participation across approved clubs</p>
          <div className="bar-list">
            {clubOverview.map((club) => {
              const meta = getCategoryMeta(club.category);
              const pct = Math.round((club.registrations / maxClubRegs) * 100);
              return (
                <div key={club.id} className="bar-row">
                  <div className="bar-row-top">
                    <span style={{ fontWeight: 600 }}>{club.club_name}</span>
                    <span className="text-muted tabular">{club.registrations} regs · {club.events} events</span>
                  </div>
                  <div className="progress-track" style={{ height: 9 }}>
                    <div className="progress-fill" style={{ width: `${pct}%`, background: meta.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <h2 className="panel-title">Category Engagement</h2>
            <p className="panel-subtitle" style={{ marginBottom: 18 }}>Approved events by category</p>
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
                    <div className="progress-track" style={{ height: 9 }}>
                      <div className="progress-fill" style={{ width: `${pct}%`, background: meta.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h2 className="panel-title">Top 5 Events</h2>
            <p className="panel-subtitle" style={{ marginBottom: 14 }}>Highest registration volume</p>
            <div className="compact-list">
              {topEvents.map((ev, i) => (
                <div key={ev.id} className="compact-item">
                  <div className="compact-item-main">
                    <div className="compact-item-title">#{i + 1} {ev.title}</div>
                    <div className="compact-item-sub">{ev.club_name} · {ev.category}</div>
                  </div>
                  <span className="tabular" style={{ fontWeight: 700 }}>
                    {ev.registered_count}<span className="text-subtle">/{ev.capacity}</span>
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
