/**
 * Shared formatting helpers, category metadata, and status badges for CampusConnect.
 */

export const EVENT_CATEGORIES = [
  'Hackathon',
  'Workshop',
  'Technical',
  'Seminar',
  'Competition',
  'Cultural',
  'Startup',
  'Sports',
  'Music',
  'Dance',
  'Photography',
  'Literary',
];

export const CLUB_CATEGORIES = [
  'Coding',
  'Robotics',
  'AI & Data',
  'Technical',
  'Photography',
  'Dance',
  'Music',
  'Cultural',
  'Entrepreneurship',
  'Literary',
  'Sports',
  'Design',
];

export const CATEGORY_META = {
  Hackathon: {
    color: '#22d3ee',
    bg: 'rgba(34, 211, 238, 0.12)',
    border: 'rgba(34, 211, 238, 0.30)',
    gradient: 'linear-gradient(135deg, #0b2b3d 0%, #0d1a2e 55%, #080d1a 100%)',
  },
  Workshop: {
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.12)',
    border: 'rgba(56, 189, 248, 0.28)',
    gradient: 'linear-gradient(135deg, #0d2542 0%, #0f172a 55%, #080d1a 100%)',
  },
  Technical: {
    color: '#818cf8',
    bg: 'rgba(129, 140, 248, 0.12)',
    border: 'rgba(129, 140, 248, 0.28)',
    gradient: 'linear-gradient(135deg, #1b1e42 0%, #10162c 55%, #080d1a 100%)',
  },
  Coding: {
    color: '#22d3ee',
    bg: 'rgba(34, 211, 238, 0.12)',
    border: 'rgba(34, 211, 238, 0.30)',
    gradient: 'linear-gradient(135deg, #0b2b3d 0%, #0e192b 55%, #080d1a 100%)',
  },
  Robotics: {
    color: '#60a5fa',
    bg: 'rgba(96, 165, 250, 0.12)',
    border: 'rgba(96, 165, 250, 0.28)',
    gradient: 'linear-gradient(135deg, #10254a 0%, #0f172a 55%, #080d1a 100%)',
  },
  'AI & Data': {
    color: '#a78bfa',
    bg: 'rgba(167, 139, 250, 0.14)',
    border: 'rgba(167, 139, 250, 0.30)',
    gradient: 'linear-gradient(135deg, #24194a 0%, #131630 55%, #080d1a 100%)',
  },
  Seminar: {
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.12)',
    border: 'rgba(251, 191, 36, 0.28)',
    gradient: 'linear-gradient(135deg, #2d2210 0%, #14192a 55%, #080d1a 100%)',
  },
  Competition: {
    color: '#fb7185',
    bg: 'rgba(251, 113, 133, 0.12)',
    border: 'rgba(251, 113, 133, 0.28)',
    gradient: 'linear-gradient(135deg, #321526 0%, #14162c 55%, #080d1a 100%)',
  },
  Cultural: {
    color: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.12)',
    border: 'rgba(192, 132, 252, 0.28)',
    gradient: 'linear-gradient(135deg, #291645 0%, #13162d 55%, #080d1a 100%)',
  },
  Dance: {
    color: '#e879f9',
    bg: 'rgba(232, 121, 249, 0.12)',
    border: 'rgba(232, 121, 249, 0.28)',
    gradient: 'linear-gradient(135deg, #301440 0%, #14162b 55%, #080d1a 100%)',
  },
  Music: {
    color: '#a78bfa',
    bg: 'rgba(167, 139, 250, 0.12)',
    border: 'rgba(167, 139, 250, 0.28)',
    gradient: 'linear-gradient(135deg, #211645 0%, #12172b 55%, #080d1a 100%)',
  },
  Photography: {
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.12)',
    border: 'rgba(52, 211, 153, 0.28)',
    gradient: 'linear-gradient(135deg, #0d2e2b 0%, #0e1a28 55%, #080d1a 100%)',
  },
  Entrepreneurship: {
    color: '#2dd4bf',
    bg: 'rgba(45, 212, 191, 0.12)',
    border: 'rgba(45, 212, 191, 0.28)',
    gradient: 'linear-gradient(135deg, #0c2e33 0%, #0e1929 55%, #080d1a 100%)',
  },
  Startup: {
    color: '#2dd4bf',
    bg: 'rgba(45, 212, 191, 0.12)',
    border: 'rgba(45, 212, 191, 0.28)',
    gradient: 'linear-gradient(135deg, #0c2e33 0%, #0e1929 55%, #080d1a 100%)',
  },
  Literary: {
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.28)',
    gradient: 'linear-gradient(135deg, #2b2110 0%, #13182b 55%, #080d1a 100%)',
  },
  Sports: {
    color: '#4ade80',
    bg: 'rgba(74, 222, 128, 0.12)',
    border: 'rgba(74, 222, 128, 0.28)',
    gradient: 'linear-gradient(135deg, #0f2f21 0%, #0f1a28 55%, #080d1a 100%)',
  },
  Design: {
    color: '#f472b6',
    bg: 'rgba(244, 114, 182, 0.12)',
    border: 'rgba(244, 114, 182, 0.28)',
    gradient: 'linear-gradient(135deg, #32162d 0%, #12172b 55%, #080d1a 100%)',
  },
};

export function getCategoryMeta(category) {
  return (
    CATEGORY_META[category] || {
      color: '#22d3ee',
      bg: 'rgba(34, 211, 238, 0.12)',
      border: 'rgba(34, 211, 238, 0.28)',
      gradient: 'linear-gradient(135deg, #0f243a 0%, #111827 55%, #080d1a 100%)',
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
  if (event.approval_status === 'pending') {
    return { label: 'Pending Approval', tone: 'warning' };
  }
  if (event.approval_status === 'rejected') {
    return { label: 'Rejected', tone: 'danger' };
  }
  if (event.event_status === 'cancelled') {
    return { label: 'Cancelled', tone: 'danger' };
  }
  if (event.user_registration_status === 'registered') {
    return { label: 'Registered', tone: 'accent' };
  }
  if (event.is_past || event.event_status === 'completed') {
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

export function getApprovalBadge(status) {
  if (status === 'approved') return { label: 'Approved', tone: 'success' };
  if (status === 'rejected') return { label: 'Rejected', tone: 'danger' };
  return { label: 'Pending Approval', tone: 'warning' };
}

export function getClubStatusBadge(status) {
  if (status === 'approved') return { label: 'Approved', tone: 'success' };
  if (status === 'pending') return { label: 'Pending', tone: 'warning' };
  if (status === 'rejected') return { label: 'Rejected', tone: 'danger' };
  return { label: 'Inactive', tone: 'muted' };
}

export function getRoleLabel(role) {
  if (role === 'super_admin' || role === 'admin') return 'Super Admin';
  if (role === 'club_admin') return 'Club Admin';
  return 'Student';
}

export function getRoleBadgeTone(role) {
  if (role === 'super_admin' || role === 'admin') return 'purple';
  if (role === 'club_admin') return 'accent';
  return 'muted';
}
