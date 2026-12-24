import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail } from 'lucide-react';
import { getCategoryMeta, getClubStatusBadge } from '../utils/eventHelpers';

export default function ClubCard({ club, showStatus = false }) {
  const [imgErr, setImgErr] = useState(false);
  const meta = getCategoryMeta(club.category);
  const statusBadge = getClubStatusBadge(club.status);
  const initials = (club.club_name || 'C')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="club-card">
      <div className="club-card-header">
        <div
          className="club-logo"
          style={{
            background: meta.gradient,
            color: meta.color,
            borderColor: meta.border,
          }}
        >
          {club.logo && !imgErr ? (
            <img src={club.logo} alt={club.club_name} onError={() => setImgErr(true)} />
          ) : (
            initials
          )}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
            <span
              className="category-tag"
              style={{
                background: meta.bg,
                color: meta.color,
                borderColor: meta.border,
                fontSize: 11,
                padding: '2px 8px',
              }}
            >
              {club.category}
            </span>
            {showStatus && (
              <span className={`badge badge-${statusBadge.tone}`}>{statusBadge.label}</span>
            )}
          </div>
          <h3 className="club-card-title">{club.club_name}</h3>
        </div>
      </div>

      <p className="club-card-desc">{club.description}</p>

      <div className="club-card-stats">
        <div>
          <div className="club-stat-num">{club.upcoming_events_count ?? 0}</div>
          <div className="club-stat-label">Upcoming</div>
        </div>
        <div>
          <div className="club-stat-num">{club.approved_events_count ?? 0}</div>
          <div className="club-stat-label">Events</div>
        </div>
        <div>
          <div className="club-stat-num">{club.total_registrations ?? 0}</div>
          <div className="club-stat-label">Registrations</div>
        </div>
      </div>

      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <span
          className="text-subtle"
          style={{
            fontSize: 12,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {club.contact_email && (
            <>
              <Mail size={12} />
              {club.contact_email}
            </>
          )}
        </span>
        <Link to={`/clubs/${club.id}`} className="btn btn-secondary btn-sm">
          Explore <ArrowRight size={13} />
        </Link>
      </div>
    </article>
  );
}
