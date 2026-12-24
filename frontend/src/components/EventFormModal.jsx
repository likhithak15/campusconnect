import { useEffect, useState } from 'react';
import { X, AlertCircle, Info } from 'lucide-react';
import { EVENT_CATEGORIES } from '../utils/eventHelpers';

const EMPTY_CLUBS = [];

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Workshop',
  event_date: '',
  event_time: '',
  venue: '',
  organizer: '',
  registration_deadline: '',
  capacity: 50,
  image_url: '',
  club_id: '',
  approval_status: 'approved',
};

export default function EventFormModal({
  open,
  event,
  onClose,
  onSubmit,
  submitting,
  clubs = EMPTY_CLUBS,
  lockedClub = null,
  isSuperAdmin = false,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const eventId = event?.id ?? null;
  const lockedClubId = lockedClub?.id ?? null;
  const firstClubId = clubs[0]?.id ?? null;

  useEffect(() => {
    if (!open) return;
    if (event) {
      setForm({
        title: event.title || '',
        description: event.description || '',
        category: event.category || 'Workshop',
        event_date: event.event_date || '',
        event_time: event.event_time || '',
        venue: event.venue || '',
        organizer: event.organizer || '',
        registration_deadline: event.registration_deadline || '',
        capacity: event.capacity ?? 50,
        image_url: event.image_url || '',
        club_id: event.club_id ? String(event.club_id) : '',
        approval_status: event.approval_status || 'approved',
      });
    } else {
      const defaultClub = lockedClub || (clubs.length > 0 ? clubs[0] : null);
      setForm({
        ...EMPTY_FORM,
        club_id: defaultClub ? String(defaultClub.id) : '',
        organizer: defaultClub ? defaultClub.club_name : '',
        approval_status: isSuperAdmin ? 'approved' : 'pending',
      });
    }
    setError('');
    // Only reset when the modal opens or target event/club identity changes — never on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, eventId, lockedClubId, firstClubId, isSuperAdmin]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'club_id' && value) {
        const matched = clubs.find((c) => String(c.id) === String(value));
        if (matched && (!prev.organizer || clubs.some((c) => c.club_name === prev.organizer))) {
          next.organizer = matched.club_name;
        }
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 3) {
      return setError('Event title must be at least 3 characters.');
    }
    if (form.description.trim().length < 10) {
      return setError('Description must be at least 10 characters.');
    }
    if (!form.event_date || !form.registration_deadline) {
      return setError('Please select both the event date and registration deadline.');
    }
    if (form.registration_deadline > form.event_date) {
      return setError('Registration deadline cannot be after the event date.');
    }
    if (Number(form.capacity) < 1) {
      return setError('Capacity must be at least 1 seat.');
    }

    try {
      const payload = {
        ...form,
        capacity: Number(form.capacity),
        club_id: lockedClub ? lockedClub.id : form.club_id ? Number(form.club_id) : null,
      };
      if (event?.approval_status === 'rejected' && !isSuperAdmin) {
        payload.resubmit = true;
      }
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || 'Could not save event.');
    }
  };

  const isRejectedEdit = event?.approval_status === 'rejected' && !isSuperAdmin;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            <h3 className="modal-title">
              {event
                ? isRejectedEdit
                  ? 'Edit & Resubmit Event'
                  : 'Edit Event'
                : isSuperAdmin
                ? 'Create Campus Event'
                : 'Submit New Event'}
            </h3>
            <p className="panel-subtitle">
              {isSuperAdmin
                ? 'Publish directly or assign to any approved club.'
                : 'New events are sent to the Super Admin for approval before appearing to students.'}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="form-error-banner">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            {isRejectedEdit && event?.rejection_reason && (
              <div className="rejection-callout">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Previous Rejection Reason:</strong> {event.rejection_reason}
                </div>
              </div>
            )}

            {!isSuperAdmin && !event && (
              <div className="info-callout">
                <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  This event will be created with status <strong>Pending Approval</strong> and
                  become visible to students once reviewed by the Super Admin.
                </span>
              </div>
            )}

            {lockedClub ? (
              <div className="field">
                <label className="field-label">Organizing Club</label>
                <input className="input" value={lockedClub.club_name} disabled />
              </div>
            ) : (
              isSuperAdmin &&
              clubs.length > 0 && (
                <div className="form-grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="club_id">Assign to Club</label>
                    <select
                      id="club_id"
                      name="club_id"
                      className="select"
                      value={form.club_id}
                      onChange={handleChange}
                    >
                      <option value="">College-Wide / Unassigned</option>
                      {clubs.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.club_name} ({c.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  {!event && (
                    <div className="field">
                      <label className="field-label" htmlFor="approval_status">Initial Status</label>
                      <select
                        id="approval_status"
                        name="approval_status"
                        className="select"
                        value={form.approval_status}
                        onChange={handleChange}
                      >
                        <option value="approved">Publish Immediately (Approved)</option>
                        <option value="pending">Save as Pending Approval</option>
                      </select>
                    </div>
                  )}
                </div>
              )
            )}

            <div className="field">
              <label className="field-label" htmlFor="title">Event Title</label>
              <input
                id="title"
                name="title"
                className="input"
                placeholder="e.g. Cloud Native Workshop"
                value={form.title}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                className="textarea"
                placeholder="Describe what students will learn, experience, or build..."
                value={form.description}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="category">Category</label>
                <select
                  id="category"
                  name="category"
                  className="select"
                  value={form.category}
                  onChange={handleChange}
                >
                  {EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="organizer">Organizer Label</label>
                <input
                  id="organizer"
                  name="organizer"
                  className="input"
                  placeholder="e.g. Coding Club"
                  value={form.organizer}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="event_date">Event Date</label>
                <input
                  id="event_date"
                  name="event_date"
                  type="date"
                  className="input"
                  value={form.event_date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="registration_deadline">Registration Deadline</label>
                <input
                  id="registration_deadline"
                  name="registration_deadline"
                  type="date"
                  className="input"
                  value={form.registration_deadline}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="event_time">Event Time</label>
                <input
                  id="event_time"
                  name="event_time"
                  className="input"
                  placeholder="e.g. 10:00 AM – 1:00 PM"
                  value={form.event_time}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="capacity">Seat Capacity</label>
                <input
                  id="capacity"
                  name="capacity"
                  type="number"
                  min={1}
                  className="input tabular"
                  value={form.capacity}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="venue">Venue</label>
              <input
                id="venue"
                name="venue"
                className="input"
                placeholder="e.g. Main Auditorium, Block A"
                value={form.venue}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="image_url">
                Banner Image URL <span className="text-subtle">(optional)</span>
              </label>
              <input
                id="image_url"
                name="image_url"
                className="input"
                placeholder="https://..."
                value={form.image_url}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : event
                ? isRejectedEdit
                  ? 'Save & Resubmit'
                  : 'Save Changes'
                : isSuperAdmin
                ? 'Create Event'
                : 'Submit for Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
