import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, ArrowRight, Building2 } from 'lucide-react';
import CategoryBanner from './CategoryBanner';
import {
  formatDate,
  getEventStatusBadge,
  getFillPercent,
} from '../utils/eventHelpers';

export default function EventCard({ event, detailPathPrefix = '/events' }) {
  const status = getEventStatusBadge(event);
  const fillPct = getFillPercent(event.registered_count, event.capacity);
  const barTone = fillPct >= 100 ? 'danger' : fillPct >= 75 ? 'warning' : '';

  return (
    <article className="event-card">
      <CategoryBanner event={event} />

      <div className="event-card-body">
        <div className="event-card-top">
          {event.club_id ? (
            <Link
              to={`/clubs/${event.club_id}`}
              className="text-accent"
              style={{
                fontSize: '12px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Building2 size={12} />
              {event.club_name || event.organizer}
            </Link>
          ) : (
            <span className="text-subtle" style={{ fontSize: '12px' }}>
              {event.organizer}
            </span>
          )}
          <span className={`badge badge-${status.tone}`}>{status.label}</span>
        </div>

        <h3 className="event-card-title">{event.title}</h3>
        <p className="event-card-desc">{event.description}</p>

        <div className="event-meta-list">
          <div className="event-meta-item">
            <Calendar size={14} className="text-subtle" />
            <span>{formatDate(event.event_date)}</span>
          </div>
          <div className="event-meta-item">
            <Clock size={14} className="text-subtle" />
            <span>{event.event_time}</span>
          </div>
          <div className="event-meta-item">
            <MapPin size={14} className="text-subtle" />
            <span>{event.venue}</span>
          </div>
        </div>

        <div className="event-card-footer">
          <div>
            <div className="seat-meter-header">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Users size={13} />
                <span className="tabular">
                  {event.registered_count} / {event.capacity} registered
                </span>
              </span>
              <span className="tabular">{event.available_seats} left</span>
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill ${barTone}`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>

          <Link
            to={`${detailPathPrefix}/${event.id}`}
            className="btn btn-secondary btn-sm btn-block"
          >
            View Details
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
