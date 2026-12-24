import { useEffect, useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export default function RejectReasonModal({
  open,
  title = 'Reject Submission',
  description = 'Please share a clear reason so the submitter knows what to update.',
  confirmLabel = 'Reject',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (reason.trim().length < 5) {
      setError('Please enter at least 5 characters explaining the rejection reason.');
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal modal-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} color="var(--danger)" />
            <h3 className="modal-title">{title}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <p className="text-muted" style={{ fontSize: '13px', lineHeight: 1.55 }}>
              {description}
            </p>
            {error && <div className="form-error-banner">{error}</div>}
            <div className="field">
              <label className="field-label" htmlFor="reject-reason">Rejection Reason</label>
              <textarea
                id="reject-reason"
                className="textarea"
                placeholder="e.g. Please update the event timing or clarify the venue booking."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-danger btn-sm" disabled={loading}>
              {loading ? 'Submitting...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
