import { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { EVENT_CATEGORIES } from '../utils/eventHelpers';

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
};

export default function EventFormModal({ open, event, onClose, onSubmit, submitting }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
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
        });
      } else {
        setForm(EMPTY_FORM);
      }
      setError('');
    }
  }, [open, event]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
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
      await onSubmit({
        ...form,
        capacity: Number(form.capacity),
      });
    } catch (err) {
      setError(err.message || 'Could not save event.');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            <h3 className="modal-title">{event ? 'Edit Event' : 'Create New Event'}</h3>
            <p className="panel-subtitle">
              {event
                ? 'Update event details, schedule, or seat capacity.'
                : 'Publish a new event directly to the student portal.'}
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
                <label className="field-label" htmlFor="organizer">Organizer</label>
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
                Banner Image URL <span className="text-subtle">(optional — blank uses category artwork)</span>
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
              {submitting ? 'Saving...' : event ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
