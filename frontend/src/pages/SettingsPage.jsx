import { useState } from 'react';
import { User, Lock, ShieldCheck, Building2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, setStoredToken } from '../services/api';
import { getRoleBadgeTone, getRoleLabel } from '../utils/eventHelpers';

export default function SettingsPage() {
  const { user, setUser, managedClubs } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const data = await api.updateProfile({ name: name.trim() });
      setUser(data.user);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await api.updatePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      if (res?.token) {
        setStoredToken(res.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast(res?.message || 'Password updated successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Settings</h1>
          <p className="page-subtitle">
            Manage your account information, security credentials, and role permissions.
          </p>
        </div>
        <span className={`badge badge-${getRoleBadgeTone(user?.role)}`}>
          <ShieldCheck size={13} style={{ marginRight: 4 }} />
          {getRoleLabel(user?.role)}
        </span>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={16} className="text-accent" />
                Account Details
              </h2>
              <p className="panel-subtitle">Update your display name</p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="profile-name">Full Name</label>
              <input
                id="profile-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label">Email Address</label>
              <input className="input" value={user?.email || ''} disabled />
            </div>

            <div className="field">
              <label className="field-label">Platform Role</label>
              <input className="input" value={getRoleLabel(user?.role)} disabled />
            </div>

            <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }} disabled={savingProfile}>
              <CheckCircle2 size={15} />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>

          {managedClubs?.length > 0 && (
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
              <h3 style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Building2 size={14} className="text-purple" />
                Assigned Clubs
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {managedClubs.map((club) => (
                  <span key={club.id} className="badge badge-purple">
                    {club.club_name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Lock size={16} className="text-accent" />
                Change Password
              </h2>
              <p className="panel-subtitle">Use at least 6 characters</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="cur-pass">Current Password</label>
              <input
                id="cur-pass"
                type="password"
                className="input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="new-pass">New Password</label>
              <input
                id="new-pass"
                type="password"
                className="input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="conf-pass">Confirm New Password</label>
              <input
                id="conf-pass"
                type="password"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} disabled={savingPassword}>
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
