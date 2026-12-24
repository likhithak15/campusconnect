import { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { CLUB_CATEGORIES } from '../utils/eventHelpers';

const EMPTY_CLUB = {
  club_name: '',
  description: '',
  category: 'Coding',
  logo: '',
  contact_email: '',
  contact_phone: '',
  status: 'approved',
};

export default function ClubFormModal({
  open,
  club = null,
  mode = 'admin', // 'admin' | 'request' | 'profile'
  submitting = false,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(EMPTY_CLUB);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (club) {
        setForm({
          club_name: club.club_name || '',
          description: club.description || '',
          category: club.category || 'Coding',
          logo: club.logo || '',
          contact_email: club.contact_email || '',
          contact_phone: club.contact_phone || '',
          status: club.status || 'approved',
        });
      } else {
        setForm({ ...EMPTY_CLUB });
      }
      setError('');
    }
  }, [open, club]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode !== 'profile' && form.club_name.trim().length < 3) {
      return setError('Club name must be at least 3 characters.');
    }
    if (form.description.trim().length < 15) {
      return setError('Please provide a description (at least 15 characters).');
    }
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message || 'Could not save club.');
    }
  };

  const title =
    mode === 'request'
      ? 'Request a New Club'
      : mode === 'profile'
      ? 'Edit Club Profile'
      : club
      ? 'Edit Club'
      : 'Create New Club';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            <h3 className="modal-title">{title}</h3>
            <p className="panel-subtitle">
              {mode === 'request'
                ? 'Your request will be reviewed by the Super Admin before becoming active.'
                : mode === 'profile'
                ? 'Update your club description, logo, and contact information.'
                : 'Manage college club metadata and visibility.'}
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
              <label className="field-label" htmlFor="club_name">Club Name</label>
              <input
                id="club_name"
                name="club_name"
                className="input"
                placeholder="e.g. Astronomy & Space Society"
                value={form.club_name}
                onChange={handleChange}
                disabled={mode === 'profile'}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="club_category">Category</label>
                <select
                  id="club_category"
                  name="category"
                  className="select"
                  value={form.category}
                  onChange={handleChange}
                  disabled={mode === 'profile'}
                >
                  {CLUB_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {mode === 'admin' && (
                <div className="field">
                  <label className="field-label" htmlFor="club_status">Status</label>
                  <select
                    id="club_status"
                    name="status"
                    className="select"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="approved">Approved</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              )}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="club_description">Description</label>
              <textarea
                id="club_description"
                name="description"
                className="textarea"
                placeholder="Describe the club's mission, activities, and who can join..."
                value={form.description}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="contact_email">Contact Email</label>
                <input
                  id="contact_email"
                  name="contact_email"
                  type="email"
                  className="input"
                  placeholder="club@college.edu"
                  value={form.contact_email}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="contact_phone">Contact Phone</label>
                <input
                  id="contact_phone"
                  name="contact_phone"
                  className="input"
                  placeholder="+91 98765 00000"
                  value={form.contact_phone}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="logo">
                Club Logo / Banner URL <span className="text-subtle">(optional)</span>
              </label>
              <input
                id="logo"
                name="logo"
                className="input"
                placeholder="https://..."
                value={form.logo}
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
                : mode === 'request'
                ? 'Submit Club Request'
                : club
                ? 'Save Changes'
                : 'Create Club'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
