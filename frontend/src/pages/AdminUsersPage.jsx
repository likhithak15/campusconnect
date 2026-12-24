import { useEffect, useState, useCallback } from 'react';
import { Search, Users } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/EmptyState';
import { formatDate, getRoleBadgeTone, getRoleLabel } from '../utils/eventHelpers';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminUsers({
        search: search.trim(),
        role: roleFilter,
      });
      setUsers(data.users || []);
    } catch (err) {
      showToast(err.message || 'Could not load users.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 180);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleRoleChange = async (targetUser, newRole) => {
    try {
      const res = await api.updateUserRole(targetUser.id, newRole);
      showToast(res.message || 'User role updated.', 'success');
      await loadUsers();
    } catch (err) {
      showToast(err.message || 'Could not update role.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students &amp; Administrators</h1>
          <p className="page-subtitle">
            View all registered accounts, assigned clubs, participation counts, and manage permissions.
          </p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-controls" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) 200px' }}>
          <div className="input-with-icon">
            <span className="input-icon"><Search size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search users by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="club_admin">Club Admins</option>
            <option value="super_admin">Super Admins</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
          <span>Loading users...</span>
        </div>
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" description="Try another search query or role filter." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Managed Clubs</th>
                <th>Registrations</th>
                <th>Joined</th>
                <th style={{ textAlign: 'right' }}>Change Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.name}</div>
                    <div className="text-subtle" style={{ fontSize: 12 }}>{u.email}</div>
                  </td>
                  <td>
                    <span className={`badge badge-${getRoleBadgeTone(u.role)}`}>
                      {getRoleLabel(u.role)}
                    </span>
                  </td>
                  <td>
                    {(u.managed_clubs || []).length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {u.managed_clubs.map((c) => (
                          <span key={c.id} className="admin-chip" style={{ fontSize: 11.5 }}>
                            {c.club_name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-subtle">—</span>
                    )}
                  </td>
                  <td className="tabular">{u.registration_count ?? 0}</td>
                  <td className="text-muted tabular" style={{ fontSize: 12.5 }}>{formatDate(u.created_at)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <select
                      className="select"
                      style={{ height: 34, width: 145, fontSize: 12.5 }}
                      value={u.role === 'admin' ? 'super_admin' : u.role}
                      disabled={u.id === currentUser?.id}
                      onChange={(e) => handleRoleChange(u, e.target.value)}
                      aria-label={`Role for ${u.name}`}
                    >
                      <option value="student">Student</option>
                      <option value="club_admin">Club Admin</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
