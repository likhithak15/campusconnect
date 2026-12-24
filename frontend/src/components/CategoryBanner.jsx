import { useState } from 'react';
import {
  Code2,
  Cpu,
  Layers,
  Mic2,
  Trophy,
  Sparkles,
  Rocket,
  Calendar,
} from 'lucide-react';
import { formatShortDate, getCategoryMeta } from '../utils/eventHelpers';

const CATEGORY_ICONS = {
  Hackathon: Code2,
  Workshop: Layers,
  Technical: Cpu,
  Seminar: Mic2,
  Competition: Trophy,
  Cultural: Sparkles,
  Startup: Rocket,
};

export function getCategoryIcon(category) {
  return CATEGORY_ICONS[category] || Calendar;
}

export default function CategoryBanner({ event, showDatePill = true, height }) {
  const [imageError, setImageError] = useState(false);
  const meta = getCategoryMeta(event.category);
  const Icon = getCategoryIcon(event.category);
  const shortDate = formatShortDate(event.event_date);
  const hasImage = event.image_url && !imageError;

  return (
    <div
      className="event-banner"
      style={{
        background: hasImage ? 'var(--bg-input)' : meta.gradient,
        height: height || undefined,
      }}
    >
      {hasImage ? (
        <img
          src={event.image_url}
          alt={event.title}
          onError={() => setImageError(true)}
        />
      ) : (
        <>
          <div className="event-banner-grid" />
          <div
            className="event-banner-icon"
            style={{ color: meta.color, borderColor: meta.border }}
          >
            <Icon size={28} strokeWidth={1.75} />
          </div>
        </>
      )}

      <div className="event-banner-overlay">
        <span
          className="category-tag"
          style={{
            background: 'rgba(11, 13, 14, 0.78)',
            color: meta.color,
            borderColor: meta.border,
            backdropFilter: 'blur(8px)',
          }}
        >
          {event.category}
        </span>

        {showDatePill && (
          <div className="event-date-pill">
            <span className="day">{shortDate.day}</span>
            <span className="month">{shortDate.month}</span>
          </div>
        )}
      </div>
    </div>
  );
}
