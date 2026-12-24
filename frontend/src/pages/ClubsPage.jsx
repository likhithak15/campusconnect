import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, PlusCircle, Building2, RotateCcw } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AppShell from '../components/AppShell';
import PublicNavbar from '../components/PublicNavbar';
import ClubCard from '../components/ClubCard';
import EmptyState from '../components/EmptyState';
import { CLUB_CATEGORIES } from '../utils/eventHelpers';

export default function ClubsPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [clubs, setClubs] = useState([]);
  const [categories, setCategories] = useState(CLUB_CATEGORIES);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadClubs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getClubs({ search: search.trim(), category });
      setClubs(data.clubs || []);
      if (data.categories?.length) setCategories(data.categories);
    } catch {
      setClubs([]);
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const timer = setTimeout(loadClubs, 180);
    return () => clearTimeout(timer);
  }, [loadClubs]);

  const content = (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Campus Club Directory</h1>
          <p className="page-subtitle">
            Explore all approved student clubs and discover events they are hosting.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => navigate(isAuthenticated ? '/club-requests' : '/login')}
        >
          <PlusCircle size={15} />
          Request New Club
        </button>
      </div>

      <div className="filter-bar">
        <div className="filter-controls" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) 220px auto' }}>
          <div className="input-with-icon">
            <span className="input-icon"><Search size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search clubs by name, topic, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by club category"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ height: 40 }}
            onClick={() => {
              setSearch('');
              setCategory('all');
            }}
            disabled={!search && category === 'all'}
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
          <span>Loading clubs...</span>
        </div>
      ) : clubs.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No clubs found"
          description="Try another search query or submit a request to start a new club."
          action={
            <Link to={isAuthenticated ? '/club-requests' : '/login'} className="btn btn-primary btn-sm">
              Request a Club
            </Link>
          }
        />
      ) : (
        <>
          <p className="text-muted" style={{ fontSize: '12.5px', marginBottom: 14 }}>
            Showing <strong style={{ color: 'var(--text-primary)' }} className="tabular">{clubs.length}</strong>{' '}
            active {clubs.length === 1 ? 'club' : 'clubs'}
          </p>
          <div className="clubs-grid">
            {clubs.map((club) => (
              <ClubCard key={club.id} club={club} />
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
