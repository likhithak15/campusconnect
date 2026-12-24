import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  RefreshCw,
  AlertCircle,
  CalendarX2,
  Building2,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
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

export default function ClubAdminEventsPage() {
  const { managedClubs } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedClubId, setSelectedClubId] = useState(
    managedClubs[0]?.id ? String(managedClubs[0].id) : ''
  );
  const [events, setEvents] = useState([]);
  const [approvalFilter, setApprovalFilter] = useState(searchParams.get('status') || 'all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(searchParams.get('create') === '1');
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setEditingEvent(null);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getClubAdminEvents({
        club_id: selectedClubId || undefined,
        approval_status: approvalFilter,
        search: search.trim(),
      });
      setEvents(data.events || []);
    } catch (err) {
      showToast(err.message || 'Could not load club events.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedClubId, approvalFilter, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadEvents, 180);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  const activeClub =
    managedClubs.find((c) => String(c.id) === String(selectedClubId)) || managedClubs[0] || null;

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingEvent) {
        const res = await api.updateEvent(editingEvent.id, payload);
        showToast(res.message || 'Event updated.', 'success');
      } else {
        const res = await api.createEvent(payload);
        showToast(res.message || 'Event submitted for approval.', 'success');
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

  const handleResubmit = async (event) => {
    try {
      await api.resubmitClubEvent(event.id);
      showToast(`"${event.title}" resubmitted for Super Admin approval.`, 'success');
      await loadEvents();
    } catch (err) {
      showToast(err.message || 'Could not resubmit event.', 'error');
    }
  };

  const handleStatusChange = async (event, newStatus) => {
    try {
      await api.updateClubEventStatus(event.id, newStatus);
      showToast(`Updated status to ${newStatus}.`, 'success');
      await loadEvents();
    } catch (err) {
      showToast(err.message || 'Could not update event status.', 'error');
    }
  };

  return (
    <div>
      {managedClubs.length > 1 && (
        <div className="club-switcher">
          <Building2 size={16} className="text-accent" />
          <span className="text-muted" style={{ fontSize: 13 }}>Club:</span>
          {managedClubs.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`filter-pill ${String(c.id) === String(activeClub?.id) ? 'active' : ''}`}
              onClick={() => setSelectedClubId(String(c.id))}
            >
              {c.club_name}
            </button>
          ))}
        </div>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Club Events</h1>
          <p className="page-subtitle">
            Create events for {activeClub?.club_name || 'your club'}, track approval status, and edit rejected submissions.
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
          <Plus size={16} /> Submit New Event
        </button>
      </div>

      <div className="filter-bar">
        <div className="filter-controls" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) 220px' }}>
          <div className="input-with-icon">
            <span className="input-icon"><Search size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search your club's events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            value={approvalFilter}
            onChange={(e) => setApprovalFilter(e.target.value)}
            aria-label="Filter by approval status"
          >
            <option value="all">All Approval Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending Approval</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
          <span>Loading club events...</span>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title="No events found"
          description="Submit your first event to send it for Super Admin approval."
          action={
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingEvent(null);
                setFormOpen(true);
              }}
            >
              <Plus size={15} /> Create Event
            </button>
          }
        />
      ) : (
        <div className="compact-list" style={{ gap: 14 }}>
          {events.map((event) => {
            const catMeta = getCategoryMeta(event.category);
            const appBadge = getApprovalBadge(event.approval_status);
            const fillPct = getFillPercent(event.registered_count, event.capacity);
            return (
              <div key={event.id} className="approval-card">
                <div className="approval-card-top">
                  <div style={{ flex: 1, minWidth: 240 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      <span className="category-tag" style={{ background: catMeta.bg, color: catMeta.color, borderColor: catMeta.border }}>
                        {event.category}
                      </span>
                      <span className={`badge badge-${appBadge.tone}`}>{appBadge.label}</span>
                      <span className="text-subtle" style={{ fontSize: 12 }}>
                        {formatDate(event.event_date)} · {event.event_time} · {event.venue}
                      </span>
                    </div>
                    <h3 style={{ fontSize: 17, fontWeight: 700 }}>{event.title}</h3>
                    <p className="text-secondary" style={{ fontSize: 13, marginTop: 4 }}>
                      {event.registered_count} / {event.capacity} seats registered ({fillPct}%) · Deadline {formatDate(event.registration_deadline)}
                    </p>
                  </div>

                  <div className="approval-actions">
                    <select
                      className="select"
                      style={{ height: 34, width: 130, fontSize: 12.5 }}
                      value={event.event_status || 'active'}
                      onChange={(e) => handleStatusChange(event, e.target.value)}
                      aria-label="Event operational status"
                    >
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <Link
                      to={`/club-admin/registrations?event_id=${event.id}`}
                      className="icon-btn"
                      title="View event registrations"
                    >
                      <Users size={15} />
                    </Link>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Edit event"
                      onClick={() => {
                        setEditingEvent(event);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil size={15} />
                    </button>
                    {event.approval_status === 'rejected' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleResubmit(event)}
                      >
                        <RefreshCw size={13} /> Resubmit
                      </button>
                    )}
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="Delete event"
                      onClick={() => setDeletingEvent(event)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {event.approval_status === 'rejected' && event.rejection_reason && (
                  <div className="rejection-callout">
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Super Admin Rejection Reason:</strong> {event.rejection_reason}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <EventFormModal
        open={formOpen}
        event={editingEvent}
        lockedClub={activeClub}
        submitting={saving}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
      />

      <ConfirmModal
        open={Boolean(deletingEvent)}
        title="Delete Club Event?"
        description={`Permanently delete "${deletingEvent?.title}" and its ${deletingEvent?.registered_count || 0} active registrations?`}
        confirmLabel="Delete Event"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeletingEvent(null)}
      />
    </div>
  );
}
