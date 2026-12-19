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
import { formatDate, getCategoryMeta, getFillPercent } from '../utils/eventHelpers';

export default function AdminEventsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminEvents(search.trim());
      setEvents(data.events || []);
    } catch (err) {
      showToast(err.message || 'Could not load events.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadEvents, 180);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  const openCreate = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const openEdit = (event) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingEvent) {
        await api.updateEvent(editingEvent.id, payload);
        showToast('Event updated successfully.', 'success');
      } else {
        await api.createEvent(payload);
        showToast('New event created and published.', 'success');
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
          <h1 className="page-title">Manage Events</h1>
          <p className="page-subtitle">
            Create, edit, or remove campus events and monitor live seat capacity.
          </p>
        </div>

        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          <Plus size={16} />
          Create Event
        </button>
      </div>

      <div className="card" style={{ marginBottom: 20, padding: 14 }}>
        <div className="input-with-icon" style={{ maxWidth: 420 }}>
          <span className="input-icon"><Search size={16} /></span>
          <input
            type="search"
            className="input"
            placeholder="Search events by title, category, or organizer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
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
          description="Create your first campus event or adjust your search filter."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={15} /> Create Event
            </button>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Category</th>
                <th>Date &amp; Deadline</th>
                <th>Capacity</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => {
                const catMeta = getCategoryMeta(event.category);
                const fillPct = getFillPercent(event.registered_count, event.capacity);
                const barTone = fillPct >= 100 ? 'danger' : fillPct >= 75 ? 'warning' : '';

                return (
                  <tr key={event.id}>
                    <td style={{ maxWidth: 280 }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {event.title}
                      </div>
                      <div className="text-subtle" style={{ fontSize: 12 }}>
                        {event.organizer} · {event.venue}
                      </div>
                    </td>
                    <td>
                      <span
                        className="category-tag"
                        style={{
                          background: catMeta.bg,
                          color: catMeta.color,
                          borderColor: catMeta.border,
                        }}
                      >
                        {event.category}
                      </span>
                    </td>
                    <td className="tabular">
                      <div>{formatDate(event.event_date)}</div>
                      <div className="text-subtle" style={{ fontSize: 12 }}>
                        Due {formatDate(event.registration_deadline)}
                      </div>
                    </td>
                    <td style={{ minWidth: 160 }}>
                      <div className="seat-meter-header" style={{ marginBottom: 5 }}>
                        <span className="tabular">
                          {event.registered_count} / {event.capacity}
                        </span>
                        <span className="tabular">{fillPct}%</span>
                      </div>
                      <div className="progress-track">
                        <div className={`progress-fill ${barTone}`} style={{ width: `${fillPct}%` }} />
                      </div>
                    </td>
                    <td>
                      {event.is_past ? (
                        <span className="badge badge-muted">Completed</span>
                      ) : event.is_full ? (
                        <span className="badge badge-danger">Full</span>
                      ) : event.deadline_passed ? (
                        <span className="badge badge-warning">Closed</span>
                      ) : (
                        <span className="badge badge-success">Active</span>
                      )}
                    </td>
                    <td>
                      <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                        <Link
                          to={`/admin/registrations?event_id=${event.id}`}
                          className="icon-btn"
                          title="View registered students"
                        >
                          <Users size={15} />
                        </Link>
                        <Link
                          to={`/events/${event.id}`}
                          className="icon-btn"
                          title="View public event page"
                        >
                          <ExternalLink size={15} />
                        </Link>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit event"
                          onClick={() => openEdit(event)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="Delete event"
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
        submitting={saving}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
      />

      <ConfirmModal
        open={Boolean(deletingEvent)}
        title="Delete Event?"
        description={`Are you sure you want to permanently delete "${deletingEvent?.title}"? All associated student registrations (${deletingEvent?.registered_count || 0} active) will also be removed.`}
        confirmLabel="Delete Event"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeletingEvent(null)}
      />
    </div>
  );
}
