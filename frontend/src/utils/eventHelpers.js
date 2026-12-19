/**
 * Shared formatting helpers and category metadata for CampusConnect.
 */

export const EVENT_CATEGORIES = [
  'Hackathon',
  'Workshop',
  'Technical',
  'Seminar',
  'Competition',
  'Cultural',
  'Startup',
];

export const CATEGORY_META = {
  Hackathon: {
    color: '#a3e635',
    bg: 'rgba(163, 230, 53, 0.12)',
    border: 'rgba(163, 230, 53, 0.30)',
    gradient: 'linear-gradient(135deg, #1b2810 0%, #111510 55%, #0c0d0f 100%)',
  },
  Workshop: {
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.12)',
    border: 'rgba(56, 189, 248, 0.28)',
    gradient: 'linear-gradient(135deg, #0d2230 0%, #10171f 55%, #0c0d0f 100%)',
  },
  Technical: {
    color: '#818cf8',
    bg: 'rgba(129, 140, 248, 0.12)',
    border: 'rgba(129, 140, 248, 0.28)',
    gradient: 'linear-gradient(135deg, #1a1c36 0%, #121421 55%, #0c0d0f 100%)',
  },
  Seminar: {
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.12)',
    border: 'rgba(251, 191, 36, 0.28)',
    gradient: 'linear-gradient(135deg, #2b210d 0%, #17150f 55%, #0c0d0f 100%)',
  },
  Competition: {
    color: '#fb7185',
    bg: 'rgba(251, 113, 133, 0.12)',
    border: 'rgba(251, 113, 133, 0.28)',
    gradient: 'linear-gradient(135deg, #2d131a 0%, #181114 55%, #0c0d0f 100%)',
  },
  Cultural: {
    color: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.12)',
    border: 'rgba(192, 132, 252, 0.28)',
    gradient: 'linear-gradient(135deg, #241333 0%, #16111e 55%, #0c0d0f 100%)',
  },
  Startup: {
    color: '#2dd4bf',
    bg: 'rgba(45, 212, 191, 0.12)',
    border: 'rgba(45, 212, 191, 0.28)',
    gradient: 'linear-gradient(135deg, #0d2724 0%, #101918 55%, #0c0d0f 100%)',
  },
};

export function getCategoryMeta(category) {
  return (
    CATEGORY_META[category] || {
      color: '#a3e635',
      bg: 'rgba(163, 230, 53, 0.12)',
      border: 'rgba(163, 230, 53, 0.28)',
      gradient: 'linear-gradient(135deg, #1b2214 0%, #121417 55%, #0c0d0f 100%)',
    }
  );
}

export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const dateObj = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  return dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(isoDate) {
  if (!isoDate) return { day: '—', month: '' };
  const dateObj = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(dateObj.getTime())) return { day: '—', month: '' };
  return {
    day: dateObj.toLocaleDateString('en-IN', { day: '2-digit' }),
    month: dateObj.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(),
  };
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const dateObj = new Date(isoString);
  if (Number.isNaN(dateObj.getTime())) return isoString;
  return dateObj.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getFillPercent(registered, capacity) {
  if (!capacity || capacity <= 0) return 0;
  return Math.min(Math.round((registered / capacity) * 100), 100);
}

export function getEventStatusBadge(event) {
  if (event.user_registration_status === 'registered') {
    return { label: 'Registered', tone: 'accent' };
  }
  if (event.is_past) {
    return { label: 'Completed', tone: 'muted' };
  }
  if (event.is_full) {
    return { label: 'Full', tone: 'danger' };
  }
  if (event.deadline_passed) {
    return { label: 'Closed', tone: 'warning' };
  }
  if (event.available_seats <= 5) {
    return { label: `${event.available_seats} seats left`, tone: 'warning' };
  }
  return { label: 'Open', tone: 'success' };
}

export function exportRegistrationsToCsv(registrations) {
  const headers = ['Registration ID', 'Student Name', 'Student Email', 'Event Title', 'Category', 'Event Date', 'Registered On', 'Status'];
  const rows = registrations.map((reg) => [
    reg.id,
    reg.student?.name || '',
    reg.student?.email || '',
    reg.event?.title || '',
    reg.event?.category || '',
    reg.event?.event_date || '',
    reg.registration_date ? formatDateTime(reg.registration_date) : '',
    reg.status,
  ]);
  const escape = (val) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `campusconnect-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
