import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  ExternalLink,
  CalendarX2,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import EventFormModal from '../components/EventFormModal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import {
  formatDate,
  getApprovalBadge,
  getCategoryMeta,
  getFillPercent,
} from '../utils/eventHelpers';

export default function AdminEventsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [search, setSearch] = useState('');
  const [clubId, setClubId] = useState('all');
  const [approvalStatus, setApprovalStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api
      .getAdminClubs()
      .then((res) => setClubs(res.clubs || []))
      .catch((err) => showToast(err.message || 'Could not load club list for filters.', 'error'));
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminEvents({
        search: search.trim(),
        club_id: clubId === 'all' ? '' : clubId,
        approval_status: approvalStatus,
      });
      setEvents(data.events || []);
    } catch (err) {
      showToast(err.message || 'Could not load events.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, clubId, approvalStatus, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadEvents, 180);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingEvent) {
        await api.updateEvent(editingEvent.id, payload);
        showToast('Event updated successfully.', 'success');
      } else {
        await api.createEvent(payload);
        showToast('New event created.', 'success');
      }
      setFormOpen(false);
      await loadEvents();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingEvent) return;
    setDeleting(true);
    try {
      await api.deleteEvent(deletingEvent.id);
      showToast(`Deleted "${deletingEvent.title}".`, 'info');
      setDeletingEvent(null);
      await loadEvents();
    } catch (err) {
      showToast(err.message || 'Could not delete event.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Events</h1>
          <p className="page-subtitle">
            Manage events across every club, monitor seats, and publish college-wide activities.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
        >
          <Plus size={16} /> Create Event
        </button>
      </div>

      <div className="filter-bar">
        <div className="filter-controls" style={{ gridTemplateColumns: 'minmax(0, 1.4fr) 210px 190px' }}>
          <div className="input-with-icon">
            <span className="input-icon"><Search size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search events by title, club, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="select" value={clubId} onChange={(e) => setClubId(e.target.value)}>
            <option value="all">All Clubs</option>
            {clubs.map((c) => (
              <option key={c.id} value={String(c.id)}>{c.club_name}</option>
            ))}
          </select>

          <select className="select" value={approvalStatus} onChange={(e) => setApprovalStatus(e.target.value)}>
            <option value="all">All Approval States</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending Approval</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
          <span>Loading events...</span>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title="No events found"
          description="Create a campus event or adjust your filters."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Event &amp; Club</th>
                <th>Category</th>
                <th>Date</th>
                <th>Capacity</th>
                <th>Approval</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => {
                const catMeta = getCategoryMeta(event.category);
                const appBadge = getApprovalBadge(event.approval_status);
                const fillPct = getFillPercent(event.registered_count, event.capacity);
                const barTone = fillPct >= 100 ? 'danger' : fillPct >= 75 ? 'warning' : '';

                return (
                  <tr key={event.id}>
                    <td style={{ maxWidth: 280 }}>
                      <div style={{ fontWeight: 600 }}>{event.title}</div>
                      <div className="text-accent" style={{ fontSize: 12 }}>
                        {event.club_name || event.organizer}
                      </div>
                    </td>
                    <td>
                      <span className="category-tag" style={{ background: catMeta.bg, color: catMeta.color, borderColor: catMeta.border }}>
                        {event.category}
                      </span>
                    </td>
                    <td className="tabular">
                      <div>{formatDate(event.event_date)}</div>
                      <div className="text-subtle" style={{ fontSize: 11.5 }}>{event.venue}</div>
                    </td>
                    <td style={{ minWidth: 150 }}>
                      <div className="seat-meter-header" style={{ marginBottom: 4 }}>
                        <span className="tabular">{event.registered_count}/{event.capacity}</span>
                        <span className="tabular">{fillPct}%</span>
                      </div>
                      <div className="progress-track">
                        <div className={`progress-fill ${barTone}`} style={{ width: `${fillPct}%` }} />
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-${appBadge.tone}`}>{appBadge.label}</span>
                    </td>
                    <td>
                      <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                        <Link to={`/admin/registrations?event_id=${event.id}`} className="icon-btn" title="Participants">
                          <Users size={15} />
                        </Link>
                        <Link to={`/events/${event.id}`} className="icon-btn" title="View Event">
                          <ExternalLink size={15} />
                        </Link>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit Event"
                          onClick={() => {
                            setEditingEvent(event);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="Delete Event"
                          onClick={() => setDeletingEvent(event)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <EventFormModal
        open={formOpen}
        event={editingEvent}
        clubs={clubs}
        isSuperAdmin
        submitting={saving}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
      />

      <ConfirmModal
        open={Boolean(deletingEvent)}
        title="Delete Event?"
        description={`Permanently delete "${deletingEvent?.title}" and its ${deletingEvent?.registered_count || 0} active registrations?`}
        confirmLabel="Delete Event"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeletingEvent(null)}
      />
    </div>
  );
}
