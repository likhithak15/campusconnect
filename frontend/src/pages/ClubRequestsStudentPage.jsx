import { useEffect, useState, useCallback } from 'react';
import { PlusCircle, Building2, AlertCircle, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ClubFormModal from '../components/ClubFormModal';
import EmptyState from '../components/EmptyState';
import { formatDate, getClubStatusBadge } from '../utils/eventHelpers';

export default function ClubRequestsStudentPage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getMyClubRequests();
      setRequests(data.requests || []);
    } catch (err) {
      showToast(err.message || 'Could not load club requests.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleSubmitRequest = async (payload) => {
    setSubmitting(true);
    try {
      const data = await api.requestClub(payload);
      showToast(data.message || 'Club request submitted!', 'success');
      setModalOpen(false);
      await loadRequests();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Request a New Club</h1>
          <p className="page-subtitle">
            Submit a proposal to register a new college club. Once approved by the Super Admin,
            you will become its Club Admin.
          </p>
        </div>

        <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
          <PlusCircle size={16} />
          New Club Request
        </button>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
          <span>Loading your requests...</span>
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No club requests submitted yet"
          description="Represent a campus club or want to launch a new student society? Submit a registration request for Super Admin review."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
              <PlusCircle size={15} /> Submit First Request
            </button>
          }
        />
      ) : (
        <div className="compact-list" style={{ gap: 14 }}>
          {requests.map((club) => {
            const badge = getClubStatusBadge(club.status);
            return (
              <div key={club.id} className="approval-card">
                <div className="approval-card-top">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
                      <span className="text-subtle" style={{ fontSize: 12 }}>
                        {club.category} · Submitted {formatDate(club.created_at)}
                      </span>
                    </div>
                    <h3 style={{ fontSize: 17, fontWeight: 700 }}>{club.club_name}</h3>
                    <p className="text-secondary" style={{ fontSize: 13.5, marginTop: 6, lineHeight: 1.55 }}>
                      {club.description}
                    </p>
                  </div>
                </div>

                {club.status === 'rejected' && club.rejection_reason && (
                  <div className="rejection-callout">
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Rejection Reason:</strong> {club.rejection_reason}
                    </div>
                  </div>
                )}

                {club.status === 'approved' && (
                  <div className="info-callout" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span>
                      Your club is approved and live in the directory!
                    </span>
                    <button
                      type="button"
                      className="btn btn-purple btn-sm"
                      onClick={async () => {
                        const updated = await refreshUser();
                        if (updated?.role === 'club_admin') {
                          showToast('Workspace updated! Opening Club Admin Dashboard.', 'success');
                          navigate('/club-admin');
                        } else {
                          showToast('Workspace refreshed.', 'info');
                        }
                      }}
                    >
                      <RefreshCw size={13} /> Refresh &amp; Open Club Workspace
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ClubFormModal
        open={modalOpen}
        mode="request"
        submitting={submitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitRequest}
      />
    </div>
  );
}
