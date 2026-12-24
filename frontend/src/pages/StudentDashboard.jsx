import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  TicketCheck,
  Building2,
  Sparkles,
  ArrowRight,
  Compass,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import EventCard from '../components/EventCard';
import ClubCard from '../components/ClubCard';
import { getCategoryMeta } from '../utils/eventHelpers';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getEvents(), api.getClubs(), api.getMyRegistrations()])
      .then(([eventsData, clubsData, regData]) => {
        setEvents(eventsData.events || []);
        setClubs(clubsData.clubs || []);
        setRegistrations(regData.registrations || []);
      })
      .catch((err) => setError(err.message || 'Failed to load dashboard data.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading your dashboard...</span>
      </div>
    );
  }

  const upcomingEvents = events.filter((e) => !e.is_past && e.event_status === 'active');
  const activeRegistrations = registrations.filter((r) => r.status === 'registered');
  const openEvents = upcomingEvents.filter((e) => !e.is_full && !e.deadline_passed);

  const categoryMap = {};
  upcomingEvents.forEach((event) => {
    categoryMap[event.category] = (categoryMap[event.category] || 0) + 1;
  });
  const categoryEntries = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]);

  const firstName = (user?.name || 'Student').split(' ')[0];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {firstName}</h1>
          <p className="page-subtitle">
            Explore approved events across every active campus club with one account.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/club-requests" className="btn btn-secondary btn-sm">
            <PlusCircle size={15} />
            Request a Club
          </Link>
          <Link to="/events" className="btn btn-primary btn-sm">
            <Compass size={15} />
            Explore Events
          </Link>
        </div>
      </div>

      {error && (
        <div className="form-error-banner" style={{ marginBottom: 20 }}>
          <span>{error}</span>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          label="Approved Events"
          value={events.length}
          hint={`${upcomingEvents.length} upcoming across campus`}
          icon={Calendar}
        />
        <StatCard
          label="My Registrations"
          value={activeRegistrations.length}
          hint="Active event passes"
          icon={TicketCheck}
          accent
        />
        <StatCard
          label="Active Clubs"
          value={clubs.length}
          hint="Verified student organizations"
          icon={Building2}
        />
        <StatCard
          label="Open Right Now"
          value={openEvents.length}
          hint="Events with open seats"
          icon={Sparkles}
        />
      </div>

      <div className="dashboard-grid">
        <div>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Upcoming Approved Events</h2>
              <p className="panel-subtitle">Next opportunities happening on campus</p>
            </div>
            <Link to="/events" className="btn btn-ghost btn-sm text-accent">
              View All <ArrowRight size={14} />
            </Link>
          </div>

          <div className="events-grid">
            {upcomingEvents.slice(0, 4).map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Browse by Category</h2>
                <p className="panel-subtitle">Upcoming approved events by track</p>
              </div>
            </div>

            <div className="bar-list">
              {categoryEntries.map(([category, count]) => {
                const meta = getCategoryMeta(category);
                const pct = upcomingEvents.length
                  ? Math.round((count / upcomingEvents.length) * 100)
                  : 0;
                return (
                  <Link
                    key={category}
                    to={`/events?category=${encodeURIComponent(category)}`}
                    className="bar-row"
                  >
                    <div className="bar-row-top">
                      <span style={{ fontWeight: 500, color: meta.color }}>{category}</span>
                      <span className="text-muted tabular">
                        {count} {count === 1 ? 'event' : 'events'}
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%`, background: meta.color }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Quick Jump to Clubs</h2>
                <p className="panel-subtitle">Active communities on campus</p>
              </div>
              <Link to="/clubs" className="btn btn-ghost btn-sm text-accent">
                All <ArrowRight size={13} />
              </Link>
            </div>
            <div className="compact-list">
              {clubs.slice(0, 5).map((club) => (
                <Link key={club.id} to={`/clubs/${club.id}`} className="compact-item">
                  <div className="compact-item-main">
                    <div className="compact-item-title">{club.club_name}</div>
                    <div className="compact-item-sub">
                      {club.category} · {club.upcoming_events_count} upcoming
                    </div>
                  </div>
                  <ArrowRight size={14} className="text-subtle" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {clubs.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Explore Clubs</h2>
              <p className="panel-subtitle">Find clubs matching your interests</p>
            </div>
            <Link to="/clubs" className="btn btn-ghost btn-sm text-accent">
              Open Directory <ArrowRight size={14} />
            </Link>
          </div>
          <div className="clubs-grid">
            {clubs.slice(0, 3).map((club) => (
              <ClubCard key={club.id} club={club} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
