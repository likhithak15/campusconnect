import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw, CalendarX2 } from 'lucide-react';
import { api } from '../services/api';
import EventCard from '../components/EventCard';
import EmptyState from '../components/EmptyState';
import { EVENT_CATEGORIES } from '../utils/eventHelpers';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState(EVENT_CATEGORIES);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [dateFilter, setDateFilter] = useState('');
  const [timeframe, setTimeframe] = useState('upcoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getEvents({
        search: search.trim(),
        category,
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
  }, [search, category, dateFilter, timeframe]);

  useEffect(() => {
    const timer = setTimeout(fetchEvents, 180);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    if (cat === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const handleReset = () => {
    setSearch('');
    setCategory('all');
    setDateFilter('');
    setTimeframe('upcoming');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = search || category !== 'all' || dateFilter || timeframe !== 'upcoming';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Discover Events</h1>
          <p className="page-subtitle">
            Browse workshops, hackathons, seminars, and cultural fests across campus.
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
        <div className="filter-controls">
          <div className="input-with-icon">
            <span className="input-icon"><Search size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search by event name, topic, venue, or organizer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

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
          title="No matching events found"
          description="Try adjusting your search query, category filter, or switching between Upcoming and Past events."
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
}
