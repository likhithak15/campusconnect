import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  UserPlus,
  X,
  Building2,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import ClubFormModal from '../components/ClubFormModal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import { getCategoryMeta, getClubStatusBadge } from '../utils/eventHelpers';

export default function AdminClubsPage() {
  const { showToast } = useToast();
  const [clubs, setClubs] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingClub, setEditingClub] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingClub, setDeletingClub] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [assignModalClub, setAssignModalClub] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [clubsRes, usersRes] = await Promise.all([
        api.getAdminClubs({ search: search.trim(), status: statusFilter }),
        api.getAdminUsers(),
      ]);
      setClubs(clubsRes.clubs || []);
      setUsers(usersRes.users || []);
    } catch (err) {
      showToast(err.message || 'Could not load clubs.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadData, 180);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingClub) {
        await api.updateClub(editingClub.id, payload);
        showToast('Club updated successfully.', 'success');
      } else {
        await api.createClub(payload);
        showToast('Club created successfully.', 'success');
      }
      setFormOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingClub) return;
    setDeleting(true);
    try {
      await api.deleteClub(deletingClub.id);
      showToast(`Deleted "${deletingClub.club_name}".`, 'info');
      setDeletingClub(null);
      await loadData();
    } catch (err) {
      showToast(err.message || 'Could not delete club.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleAssignAdmin = async (e) => {
    e.preventDefault();
    if (!assignModalClub || !selectedUserId) return;
    setAssigning(true);
    try {
      const res = await api.assignClubAdmin(assignModalClub.id, { user_id: Number(selectedUserId) });
      showToast(res.message || 'Club Admin assigned.', 'success');
      setAssignModalClub(null);
      setSelectedUserId('');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Could not assign admin.', 'error');
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveAdmin = async (clubId, userId, userName) => {
    try {
      await api.removeClubAdmin(clubId, userId);
      showToast(`Removed ${userName} from club admin role.`, 'info');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Could not remove admin.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Clubs</h1>
          <p className="page-subtitle">
            Create, edit, deactivate clubs, and assign dedicated Club Administrators.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setEditingClub(null);
            setFormOpen(true);
          }}
        >
          <Plus size={16} /> Create Club
        </button>
      </div>

      <div className="filter-bar">
        <div className="filter-controls" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) 200px' }}>
          <div className="input-with-icon">
            <span className="input-icon"><Search size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search clubs by name or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="inactive">Inactive</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
          <span>Loading clubs...</span>
        </div>
      ) : clubs.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No clubs found"
          description="Create your first club or adjust the search filter."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Club</th>
                <th>Category</th>
                <th>Assigned Admins</th>
                <th>Events</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clubs.map((club) => {
                const meta = getCategoryMeta(club.category);
                const badge = getClubStatusBadge(club.status);
                return (
                  <tr key={club.id}>
                    <td style={{ maxWidth: 260 }}>
                      <div style={{ fontWeight: 600 }}>{club.club_name}</div>
                      <div className="text-subtle" style={{ fontSize: 12 }}>
                        {club.contact_email || 'No contact email'}
                      </div>
                    </td>
                    <td>
                      <span className="category-tag" style={{ background: meta.bg, color: meta.color, borderColor: meta.border }}>
                        {club.category}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        {(club.admins || []).map((admin) => (
                          <span key={admin.id} className="admin-chip">
                            {admin.name}
                            <button
                              type="button"
                              title={`Remove ${admin.name}`}
                              onClick={() => handleRemoveAdmin(club.id, admin.id, admin.name)}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                        {(club.admins || []).length === 0 && (
                          <span className="text-subtle" style={{ fontSize: 12 }}>Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="tabular">
                      {club.approved_events_count}
                      {club.pending_events_count > 0 && (
                        <span className="text-subtle"> (+{club.pending_events_count} pending)</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
                    </td>
                    <td>
                      <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Assign Club Admin"
                          onClick={() => {
                            setAssignModalClub(club);
                            setSelectedUserId('');
                          }}
                        >
                          <UserPlus size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit Club"
                          onClick={() => {
                            setEditingClub(club);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="Delete Club"
                          onClick={() => setDeletingClub(club)}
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

      <ClubFormModal
        open={formOpen}
        club={editingClub}
        mode="admin"
        submitting={saving}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
      />

      <ConfirmModal
        open={Boolean(deletingClub)}
        title="Delete Club?"
        description={`Delete "${deletingClub?.club_name}"? Events previously linked to this club will remain preserved safely in the database.`}
        confirmLabel="Delete Club"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeletingClub(null)}
      />

      {assignModalClub && (
        <div className="modal-backdrop" onClick={() => setAssignModalClub(null)}>
          <div className="modal modal-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Assign Club Admin</h3>
                <p className="panel-subtitle">{assignModalClub.club_name}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setAssignModalClub(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAssignAdmin}>
              <div className="modal-body">
                <p className="text-muted" style={{ fontSize: 13 }}>
                  Select a registered user to grant Club Admin permissions exclusively for{' '}
                  <strong>{assignModalClub.club_name}</strong>.
                </p>
                <div className="field">
                  <label className="field-label" htmlFor="assign-user">Select User</label>
                  <select
                    id="assign-user"
                    className="select"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    required
                  >
                    <option value="">Choose a user...</option>
                    {users.map((u) => (
                      <option key={u.id} value={String(u.id)}>
                        {u.name} — {u.email} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAssignModalClub(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={assigning}>
                  {assigning ? 'Assigning...' : 'Assign Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
