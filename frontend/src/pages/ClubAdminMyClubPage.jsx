import { useEffect, useState, useCallback } from 'react';
import { Pencil, Mail, Phone, ShieldCheck, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import ClubFormModal from '../components/ClubFormModal';
import { formatDate, getCategoryMeta, getClubStatusBadge } from '../utils/eventHelpers';

export default function ClubAdminMyClubPage() {
  const { showToast } = useToast();
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingClub, setEditingClub] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadClubs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getMyManagedClubs();
      setClubs(data.clubs || []);
    } catch (err) {
      showToast(err.message || 'Could not load your club.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadClubs();
  }, [loadClubs]);

  const handleSave = async (payload) => {
    if (!editingClub) return;
    setSaving(true);
    try {
      await api.updateClubProfile(editingClub.id, {
        description: payload.description,
        logo: payload.logo,
        contact_email: payload.contact_email,
        contact_phone: payload.contact_phone,
      });
      showToast('Club profile updated successfully.', 'success');
      setEditingClub(null);
      await loadClubs();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading club profile...</span>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Club{clubs.length > 1 ? 's' : ''}</h1>
          <p className="page-subtitle">
            View and update profile details for the club{clubs.length > 1 ? 's' : ''} assigned to your account.
          </p>
        </div>
      </div>

      <div className="compact-list" style={{ gap: 18 }}>
        {clubs.map((club) => {
          const meta = getCategoryMeta(club.category);
          const status = getClubStatusBadge(club.status);
          const initials = club.club_name
            .split(' ')
            .filter(Boolean)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

          return (
            <div key={club.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 16, flex: 1, minWidth: 260 }}>
                  <div
                    className="club-logo"
                    style={{ width: 64, height: 64, fontSize: 20, background: meta.gradient, color: meta.color, borderColor: meta.border }}
                  >
                    {club.logo ? <img src={club.logo} alt={club.club_name} /> : initials}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      <span className="category-tag" style={{ background: meta.bg, color: meta.color, borderColor: meta.border }}>
                        {club.category}
                      </span>
                      <span className={`badge badge-${status.tone}`}>{status.label}</span>
                      <span className="text-subtle" style={{ fontSize: 12 }}>Created {formatDate(club.created_at)}</span>
                    </div>
                    <h2 style={{ fontSize: 21, fontWeight: 700 }}>{club.club_name}</h2>
                    <p className="text-secondary" style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 6 }}>
                      {club.description}
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px', marginTop: 12, fontSize: 13 }}>
                      <span className="text-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Mail size={14} className="text-accent" /> {club.contact_email || 'No email'}
                      </span>
                      <span className="text-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Phone size={14} className="text-accent" /> {club.contact_phone || 'No phone'}
                      </span>
                      {club.admins?.length > 0 && (
                        <span className="text-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <ShieldCheck size={14} className="text-purple" /> Admins: {club.admins.map((a) => a.name).join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to={`/clubs/${club.id}`} className="btn btn-secondary btn-sm">
                    <ExternalLink size={14} /> Public Page
                  </Link>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditingClub(club)}>
                    <Pencil size={14} /> Edit Profile
                  </button>
                </div>
              </div>

              <div className="club-card-stats" style={{ marginTop: 18 }}>
                <div>
                  <div className="club-stat-num">{club.total_events}</div>
                  <div className="club-stat-label">Total Events</div>
                </div>
                <div>
                  <div className="club-stat-num">{club.pending_events_count}</div>
                  <div className="club-stat-label">Pending Approvals</div>
                </div>
                <div>
                  <div className="club-stat-num">{club.total_registrations}</div>
                  <div className="club-stat-label">Total Registrations</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ClubFormModal
        open={Boolean(editingClub)}
        club={editingClub}
        mode="profile"
        submitting={saving}
        onClose={() => setEditingClub(null)}
        onSubmit={handleSave}
      />
    </div>
  );
}
