import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw, CalendarX2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AppShell from '../components/AppShell';
import PublicNavbar from '../components/PublicNavbar';
import EventCard from '../components/EventCard';
import EmptyState from '../components/EmptyState';
import { EVENT_CATEGORIES } from '../utils/eventHelpers';

export default function EventsPage() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const initialClub = searchParams.get('club_id') || 'all';

  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [categories, setCategories] = useState(EVENT_CATEGORIES);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [clubId, setClubId] = useState(initialClub);
  const [dateFilter, setDateFilter] = useState('');
  const [timeframe, setTimeframe] = useState('upcoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getClubs()
      .then((data) => setClubs(data.clubs || []))
      .catch((err) => setError((prev) => prev || err.message || 'Could not load club filter options.'));
  }, []);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getEvents({
        search: search.trim(),
        category,
        club_id: clubId,
        date: dateFilter,
        timeframe,
      });
      setEvents(data.events || []);
      if (data.categories?.length) {
        setCategories(data.categories);
      }
    } catch (err) {
      setError(err.message || 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }, [search, category, clubId, dateFilter, timeframe]);

  useEffect(() => {
    const timer = setTimeout(fetchEvents, 180);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'all') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next, { replace: true });
  };

  const handleClubChange = (cid) => {
    setClubId(cid);
    const next = new URLSearchParams(searchParams);
    if (cid === 'all') next.delete('club_id');
    else next.set('club_id', cid);
    setSearchParams(next, { replace: true });
  };

  const handleReset = () => {
    setSearch('');
    setCategory('all');
    setClubId('all');
    setDateFilter('');
    setTimeframe('upcoming');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    search || category !== 'all' || clubId !== 'all' || dateFilter || timeframe !== 'upcoming';

  const content = (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Explore Events</h1>
          <p className="page-subtitle">
            Browse approved workshops, hackathons, seminars, and cultural fests across all clubs.
          </p>
        </div>

        <div className="tabs" role="tablist" aria-label="Event timeframe">
          {[
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Past' },
            { id: 'all', label: 'All Events' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={timeframe === tab.id}
              className={`tab-btn ${timeframe === tab.id ? 'active' : ''}`}
              onClick={() => setTimeframe(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-controls-5">
          <div className="input-with-icon">
            <span className="input-icon"><Search size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search event title, venue, or club..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            value={clubId}
            onChange={(e) => handleClubChange(e.target.value)}
            aria-label="Filter by club"
          >
            <option value="all">All Clubs</option>
            {clubs.map((c) => (
              <option key={c.id} value={String(c.id)}>{c.club_name}</option>
            ))}
          </select>

          <select
            className="select"
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <input
            type="date"
            className="input"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by event date"
          />

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleReset}
            disabled={!hasActiveFilters}
            style={{ height: 40 }}
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>

        <div className="pill-row">
          <button
            type="button"
            className={`filter-pill ${category === 'all' ? 'active' : ''}`}
            onClick={() => handleCategoryChange('all')}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-pill ${category === cat ? 'active' : ''}`}
              onClick={() => handleCategoryChange(cat)}
            >
              {cat}
            </button>
          ))}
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
          <span>Finding campus events...</span>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title="No matching approved events"
          description="Try clearing a filter or switching between Upcoming and Past events."
          action={
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              Clear All Filters
            </button>
          }
        />
      ) : (
        <>
          <p className="text-muted" style={{ fontSize: '12.5px', marginBottom: 14 }}>
            Showing <strong style={{ color: 'var(--text-primary)' }} className="tabular">{events.length}</strong>{' '}
            {events.length === 1 ? 'event' : 'events'}
          </p>
          <div className="events-grid">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </>
      )}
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
