import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  TicketCheck,
  ShieldCheck,
  Search,
  CalendarClock,
  BarChart3,
  Zap,
} from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import EventCard from '../components/EventCard';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Compass,
    title: 'Centralized Event Discovery',
    description:
      'Replace scattered WhatsApp forwards and noticeboards with one searchable, category-organized campus hub.',
  },
  {
    icon: TicketCheck,
    title: 'One-Click Registration',
    description:
      'Real-time seat tracking with automatic duplicate prevention, deadline validation, and instant cancellation.',
  },
  {
    icon: CalendarClock,
    title: 'Personal Participation Tracker',
    description:
      'Keep every registered workshop, hackathon, and seminar organized with dates, venues, and live status badges.',
  },
  {
    icon: Search,
    title: 'Smart Filtering & Search',
    description:
      'Filter opportunities by keyword, category, exact date, or upcoming vs. past timeline in milliseconds.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Admin Console',
    description:
      'Dedicated administrator portal for creating, editing, and deleting events with strict access control.',
  },
  {
    icon: BarChart3,
    title: 'Live Capacity Analytics',
    description:
      'Monitor total registrations, category engagement, seat utilization, and export participant lists to CSV.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getEvents({ timeframe: 'upcoming' })
      .then((data) => setEvents((data.events || []).slice(0, 3)))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="landing-page">
      <PublicNavbar />

      <section className="hero">
        <div className="hero-inner">
          <div className="hero-eyebrow">
            <Zap size={14} />
            One Campus. Every Opportunity. One Platform.
          </div>

          <h1 className="hero-title">
            Discover and manage every campus event <span className="accent">without the chaos.</span>
          </h1>

          <p className="hero-subtitle">
            CampusConnect brings hackathons, workshops, seminars, cultural fests, and competitions
            into a single modern platform — built for students and event organizers.
          </p>

          <div className="hero-actions">
            {isAuthenticated ? (
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="btn btn-primary btn-lg"
              >
                Open {isAdmin ? 'Admin Console' : 'Student Dashboard'}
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
            <h2 className="section-title">Featured Upcoming Events</h2>
            <p className="section-sub">
              Live opportunities straight from the CampusConnect database.
            </p>
          </div>
          <Link to={isAuthenticated ? '/events' : '/login'} className="btn btn-secondary btn-sm">
            Explore All Events
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="loading-screen" style={{ minHeight: 200 }}>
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

      <section className="landing-section" style={{ paddingTop: 12 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Built for real campus workflows</h2>
            <p className="section-sub">
              Clean architecture, secure authentication, and end-to-end event management.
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
          <span>CampusConnect — Smart Campus Event Management System</span>
          <span>Varnio Developer Internship Assessment Project</span>
        </div>
      </footer>
    </div>
  );
}
