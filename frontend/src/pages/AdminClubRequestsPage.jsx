import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, Building2, Mail } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import RejectReasonModal from '../components/RejectReasonModal';
import EmptyState from '../components/EmptyState';
import { formatDate, getCategoryMeta, getClubStatusBadge } from '../utils/eventHelpers';

export default function AdminClubRequestsPage() {
  const { showToast } = useToast();
  const [clubs, setClubs] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [processing, setProcessing] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminClubs({ status: filter === 'all' ? '' : filter });
      setClubs(data.clubs || []);
    } catch (err) {
      showToast(err.message || 'Could not load club requests.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, showToast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleApprove = async (club) => {
    setProcessing(true);
    try {
      const res = await api.reviewClubRequest(club.id, 'approve');
      showToast(res.message || 'Club approved!', 'success');
      await loadRequests();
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
      const res = await api.reviewClubRequest(rejectTarget.id, 'reject', reason);
      showToast(res.message || 'Club request rejected.', 'info');
      setRejectTarget(null);
      await loadRequests();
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
          <h1 className="page-title">Club Creation Requests</h1>
          <p className="page-subtitle">
            Review student proposals to register new clubs. Approving automatically promotes the requester to Club Admin.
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
          <span>Loading club requests...</span>
        </div>
      ) : clubs.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={`No ${filter} club requests`}
          description="You are all caught up on club registration reviews."
        />
      ) : (
        <div className="compact-list" style={{ gap: 14 }}>
          {clubs.map((club) => {
            const meta = getCategoryMeta(club.category);
            const badge = getClubStatusBadge(club.status);
            return (
              <div key={club.id} className="approval-card">
                <div className="approval-card-top">
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      <span className="category-tag" style={{ background: meta.bg, color: meta.color, borderColor: meta.border }}>
                        {club.category}
                      </span>
                      <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
                      <span className="text-subtle" style={{ fontSize: 12 }}>
                        Submitted {formatDate(club.created_at)}
                      </span>
                    </div>
                    <h3 style={{ fontSize: 18, fontWeight: 700 }}>{club.club_name}</h3>
                    <p className="text-secondary" style={{ fontSize: 13.5, marginTop: 6, lineHeight: 1.55 }}>
                      {club.description}
                    </p>
                    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 10, fontSize: 12.5, color: 'var(--text-muted)' }}>
                      {club.requested_by_name && (
                        <span>Requested by <strong style={{ color: 'var(--text-primary)' }}>{club.requested_by_name}</strong> ({club.requested_by_email})</span>
                      )}
                      {club.contact_email && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Mail size={12} /> {club.contact_email}
                        </span>
                      )}
                    </div>
                  </div>

                  {club.status === 'pending' && (
                    <div className="approval-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={processing}
                        onClick={() => handleApprove(club)}
                      >
                        <CheckCircle2 size={15} /> Approve Club
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={processing}
                        onClick={() => setRejectTarget(club)}
                      >
                        <XCircle size={15} /> Reject
                      </button>
                    </div>
                  )}
                </div>

                {club.status === 'rejected' && club.rejection_reason && (
                  <div className="rejection-callout">
                    <strong>Rejection Reason:</strong> {club.rejection_reason}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <RejectReasonModal
        open={Boolean(rejectTarget)}
        title="Reject Club Request?"
        description={`Provide feedback for "${rejectTarget?.club_name}" so the requester understands why it was rejected.`}
        confirmLabel="Reject Club"
        loading={processing}
        onConfirm={handleReject}
        onCancel={() => setRejectTarget(null)}
      />
    </div>
  );
}
