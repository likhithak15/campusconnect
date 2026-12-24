import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  TicketCheck,
  ShieldCheck,
  Building2,
  ClipboardCheck,
  BarChart3,
  Zap,
} from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import EventCard from '../components/EventCard';
import ClubCard from '../components/ClubCard';
import { api } from '../services/api';
import { useAuth, getHomePathForRole } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Building2,
    title: 'Multi-Club Ecosystem',
    description:
      'Coding, Robotics, GDSC, Photography, Dance, Music, E-Cell, Literary, and Sports clubs — all managed from one unified campus platform.',
  },
  {
    icon: ClipboardCheck,
    title: 'Event Approval Workflow',
    description:
      'Club Admins submit events for review; Super Admins approve or reject with feedback so students only see verified opportunities.',
  },
  {
    icon: Compass,
    title: 'Unified Student Discovery',
    description:
      'Students browse approved events across every club with one account, filtering by club, category, keyword, or date.',
  },
  {
    icon: TicketCheck,
    title: 'Live Seat Tracking',
    description:
      'Duplicate prevention, deadline enforcement, instant cancellation, and accurate seat counts backed directly by SQLite.',
  },
  {
    icon: ShieldCheck,
    title: 'Isolated Club Security',
    description:
      'Strict server-side role & ownership guards ensure Club Admins only view, edit, and export their own club’s data.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & CSV Export',
    description:
      'College-wide oversight for Super Admins and club-scoped engagement metrics with one-click CSV exports for Club Admins.',
  },
];

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getEvents({ timeframe: 'upcoming' }),
      api.getClubs(),
    ])
      .then(([evData, clubData]) => {
        setEvents((evData.events || []).slice(0, 3));
        setClubs((clubData.clubs || []).slice(0, 3));
      })
      .catch(() => {
        setEvents([]);
        setClubs([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const homePath = getHomePathForRole(user?.role);

  return (
    <div className="landing-page">
      <PublicNavbar />

      <section className="hero">
        <div className="hero-inner">
          <div className="hero-eyebrow">
            <Zap size={14} />
            One Campus. Every Club. One Platform.
          </div>

          <h1 className="hero-title">
            Centralized multi-club events <span className="accent">built for modern campuses.</span>
          </h1>

          <p className="hero-subtitle">
            CampusConnect connects students, independent Club Admins, and College Administrators
            in one secure platform with club management, event approvals, live seats, and analytics.
          </p>

          <div className="hero-actions">
            {isAuthenticated ? (
              <Link to={homePath} className="btn btn-primary btn-lg">
                Open Dashboard
                <ArrowRight size={17} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-lg">
                  Create Student Account
                  <ArrowRight size={17} />
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg">
                  Sign In to CampusConnect
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Featured Approved Events</h2>
            <p className="section-sub">
              Verified opportunities across active campus clubs.
            </p>
          </div>
          <Link to="/events" className="btn btn-secondary btn-sm">
            Explore All Events
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="loading-screen" style={{ minHeight: 180 }}>
            <div className="spinner" />
            <span>Loading upcoming events...</span>
          </div>
        ) : events.length > 0 ? (
          <div className="events-grid">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
            Start the Flask backend and run <code>python seed.py</code> to display live campus events here.
          </div>
        )}
      </section>

      {clubs.length > 0 && (
        <section className="landing-section" style={{ paddingTop: 10 }}>
          <div className="section-header">
            <div>
              <h2 className="section-title">Active Campus Clubs</h2>
              <p className="section-sub">
                Discover communities organizing workshops, hackathons, and cultural fests.
              </p>
            </div>
            <Link to="/clubs" className="btn btn-secondary btn-sm">
              View All Clubs
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="clubs-grid">
            {clubs.map((club) => (
              <ClubCard key={club.id} club={club} />
            ))}
          </div>
        </section>
      )}

      <section className="landing-section" style={{ paddingTop: 12 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Built for real campus workflows</h2>
            <p className="section-sub">
              Three roles, isolated club permissions, and end-to-end event approval.
            </p>
          </div>
        </div>

        <div className="bento-grid">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="bento-card">
              <div className="bento-icon">
                <Icon size={20} />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <span>CampusConnect — Centralized Multi-Club Campus Event Management Platform</span>
          <span>React · Vite · Flask · SQLAlchemy · SQLite</span>
        </div>
      </footer>
    </div>
  );
}
