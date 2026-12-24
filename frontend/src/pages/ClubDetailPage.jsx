import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  ShieldCheck,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AppShell from '../components/AppShell';
import PublicNavbar from '../components/PublicNavbar';
import EventCard from '../components/EventCard';
import EmptyState from '../components/EmptyState';
import { formatDate, getCategoryMeta, getClubStatusBadge } from '../utils/eventHelpers';

export default function ClubDetailPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [club, setClub] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .getClub(id)
      .then((data) => {
        setClub(data.club);
        setEvents(data.events || []);
      })
      .catch((err) => setError(err.message || 'Club not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  const meta = getCategoryMeta(club?.category);
  const statusBadge = getClubStatusBadge(club?.status);
  const initials = (club?.club_name || 'C')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const content = loading ? (
    <div className="loading-screen">
      <div className="spinner" />
      <span>Loading club profile...</span>
    </div>
  ) : error || !club ? (
    <div className="card" style={{ textAlign: 'center', padding: 48 }}>
      <AlertCircle size={28} color="var(--danger)" style={{ marginBottom: 12 }} />
      <h2>{error || 'Club not found'}</h2>
      <Link to="/clubs" className="btn btn-secondary btn-sm" style={{ marginTop: 14 }}>
        <ArrowLeft size={14} /> Back to Clubs
      </Link>
    </div>
  ) : (
    <div>
      <Link to="/clubs" className="btn btn-ghost btn-sm" style={{ marginBottom: 16, paddingLeft: 6 }}>
        <ArrowLeft size={15} /> Back to Clubs
      </Link>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div
            className="club-logo"
            style={{
              width: 72,
              height: 72,
              fontSize: 22,
              background: meta.gradient,
              color: meta.color,
              borderColor: meta.border,
            }}
          >
            {club.logo ? <img src={club.logo} alt={club.club_name} /> : initials}
          </div>

          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <span
                className="category-tag"
                style={{
                  background: meta.bg,
                  color: meta.color,
                  borderColor: meta.border,
                }}
              >
                {club.category}
              </span>
              <span className={`badge badge-${statusBadge.tone}`}>{statusBadge.label}</span>
              <span className="text-subtle" style={{ fontSize: 12 }}>
                Created {formatDate(club.created_at)}
              </span>
            </div>

            <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>{club.club_name}</h1>
            <p className="text-secondary" style={{ lineHeight: 1.65, fontSize: 14 }}>
              {club.description}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px', marginTop: 14, fontSize: 13 }}>
              {club.contact_email && (
                <span className="text-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Mail size={14} className="text-accent" /> {club.contact_email}
                </span>
              )}
              {club.contact_phone && (
                <span className="text-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Phone size={14} className="text-accent" /> {club.contact_phone}
                </span>
              )}
              {club.admins?.length > 0 && (
                <span className="text-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={14} className="text-purple" /> Lead: {club.admins.map((a) => a.name).join(', ')}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="panel-header">
        <div>
          <h2 className="panel-title">Events by {club.club_name}</h2>
          <p className="panel-subtitle">
            {events.length} {events.length === 1 ? 'event' : 'events'} available
          </p>
        </div>
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No published events yet"
          description="Check back soon for upcoming workshops, competitions, and meetups from this club."
        />
      ) : (
        <div className="events-grid">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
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
