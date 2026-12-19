import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  TicketCheck,
  Clock,
  Sparkles,
  ArrowRight,
  Compass,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import EventCard from '../components/EventCard';
import { formatDate, getCategoryMeta } from '../utils/eventHelpers';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getEvents(), api.getMyRegistrations()])
      .then(([eventsData, regData]) => {
        setEvents(eventsData.events || []);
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

  const upcomingEvents = events.filter((e) => !e.is_past);
  const activeRegistrations = registrations.filter((r) => r.status === 'registered');
  const openEvents = upcomingEvents.filter((e) => !e.is_full && !e.deadline_passed);
  const recentlyAdded = [...events]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 4);

  // Category overview counts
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
            Here is what is happening across campus this week.
          </p>
        </div>
        <Link to="/events" className="btn btn-primary btn-sm">
          <Compass size={15} />
          Discover Events
        </Link>
      </div>

      {error && (
        <div className="form-error-banner" style={{ marginBottom: 20 }}>
          <span>{error}</span>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          label="Total Events"
          value={events.length}
          hint={`${upcomingEvents.length} upcoming on campus`}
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
          label="Open for Registration"
          value={openEvents.length}
          hint="Seats available right now"
          icon={Sparkles}
        />
        <StatCard
          label="Categories Active"
          value={categoryEntries.length}
          hint="Across technical & cultural tracks"
          icon={Clock}
        />
      </div>

      <div className="dashboard-grid">
        <div>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Upcoming Events</h2>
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
                <h2 className="panel-title">Category Overview</h2>
                <p className="panel-subtitle">Browse upcoming events by track</p>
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
                <h2 className="panel-title">Recently Added</h2>
                <p className="panel-subtitle">Latest events published by admins</p>
              </div>
            </div>

            <div className="compact-list">
              {recentlyAdded.map((event) => (
                <Link key={event.id} to={`/events/${event.id}`} className="compact-item">
                  <div className="compact-item-main">
                    <div className="compact-item-title">{event.title}</div>
                    <div className="compact-item-sub" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>{formatDate(event.event_date)}</span>
                      <span>•</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <MapPin size={11} /> {event.venue}
                      </span>
                    </div>
                  </div>
                  <ArrowRight size={15} className="text-subtle" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
