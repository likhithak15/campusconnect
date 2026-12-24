import { useEffect, useState, useCallback } from 'react';
import {
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  Calendar,
  MapPin,
  Users,
  Building2,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import RejectReasonModal from '../components/RejectReasonModal';
import EmptyState from '../components/EmptyState';
import { formatDate, getApprovalBadge, getCategoryMeta } from '../utils/eventHelpers';

export default function AdminEventApprovalsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [processing, setProcessing] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminEvents({ approval_status: filter });
      setEvents(data.events || []);
    } catch (err) {
      showToast(err.message || 'Could not load events for review.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, showToast]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleApprove = async (event) => {
    setProcessing(true);
    try {
      const res = await api.reviewEvent(event.id, 'approve');
      showToast(res.message || 'Event approved!', 'success');
      await loadEvents();
    } catch (err) {
      showToast(err.message || 'Approval failed.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (reason) => {
    if (!rejectTarget) return;
    setProcessing(true);
    try {
      const res = await api.reviewEvent(rejectTarget.id, 'reject', reason);
      showToast(res.message || 'Event rejected.', 'info');
      setRejectTarget(null);
      await loadEvents();
    } catch (err) {
      showToast(err.message || 'Rejection failed.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Event Approvals</h1>
          <p className="page-subtitle">
            Review events submitted by Club Admins before they become visible to students.
          </p>
        </div>

        <div className="tabs">
          {[
            { id: 'pending', label: 'Pending' },
            { id: 'rejected', label: 'Rejected' },
            { id: 'approved', label: 'Approved' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab-btn ${filter === t.id ? 'active' : ''}`}
              onClick={() => setFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
          <span>Loading submissions...</span>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={`No ${filter} events`}
          description="All club event submissions in this tab have been reviewed."
        />
      ) : (
        <div className="compact-list" style={{ gap: 14 }}>
          {events.map((event) => {
            const catMeta = getCategoryMeta(event.category);
            const appBadge = getApprovalBadge(event.approval_status);
            return (
              <div key={event.id} className="approval-card">
                <div className="approval-card-top">
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      <span className="category-tag" style={{ background: catMeta.bg, color: catMeta.color, borderColor: catMeta.border }}>
                        {event.category}
                      </span>
                      <span className={`badge badge-${appBadge.tone}`}>{appBadge.label}</span>
                      <span className="text-accent" style={{ fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Building2 size={12} /> {event.club_name}
                      </span>
                    </div>

                    <h3 style={{ fontSize: 18, fontWeight: 700 }}>{event.title}</h3>
                    <p className="text-secondary" style={{ fontSize: 13.5, marginTop: 6, lineHeight: 1.55 }}>
                      {event.description}
                    </p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 18px', marginTop: 10, fontSize: 12.5, color: 'var(--text-muted)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Calendar size={13} /> {formatDate(event.event_date)} ({event.event_time})
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <MapPin size={13} /> {event.venue}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Users size={13} /> Capacity: {event.capacity}
                      </span>
                      {event.created_by_name && (
                        <span>Submitted by <strong style={{ color: 'var(--text-primary)' }}>{event.created_by_name}</strong></span>
                      )}
                    </div>
                  </div>

                  <div className="approval-actions">
                    {event.approval_status !== 'approved' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={processing}
                        onClick={() => handleApprove(event)}
                      >
                        <CheckCircle2 size={15} /> Approve
                      </button>
                    )}
                    {event.approval_status !== 'rejected' && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={processing}
                        onClick={() => setRejectTarget(event)}
                      >
                        <XCircle size={15} /> Reject
                      </button>
                    )}
                  </div>
                </div>

                {event.approval_status === 'rejected' && event.rejection_reason && (
                  <div className="rejection-callout">
                    <strong>Rejection Reason:</strong> {event.rejection_reason}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <RejectReasonModal
        open={Boolean(rejectTarget)}
        title="Reject Event Submission?"
        description={`Explain what the Club Admin needs to change for "${rejectTarget?.title}" before resubmitting.`}
        confirmLabel="Reject Event"
        loading={processing}
        onConfirm={handleReject}
        onCancel={() => setRejectTarget(null)}
      />
    </div>
  );
}
