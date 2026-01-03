import { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { getMe, updateProfile, changePassword, fetchStats } from '../api';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { useToast } from '../components/Toast';

export default function Profile() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [passwordMode, setPasswordMode] = useState(false);

  const [form, setForm] = useState({
    name: '',
    org: '',
    team: ''
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false
  });

  useEffect(() => {
    loadProfile();
    loadStats();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await getMe();
      setProfile(data);
      setForm({
        name: data.name || '',
        org: data.org || '',
        team: data.team || ''
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const data = await fetchStats();
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateProfile(form);
      toast.success('Profile updated successfully');
      setEditMode(false);
      await loadProfile();
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to update profile';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Passwords do not match');
      toast.error('Passwords do not match');
      return;
    }

    if (passwordForm.newPassword.length < 4) {
      setError('Password must be at least 4 characters');
      toast.error('Password must be at least 4 characters');
      return;
    }

    setSaving(true);
    try {
      await changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      toast.success('Password changed successfully');
      setPasswordMode(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to change password';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <LoadingSkeleton type="card" count={4} />
      </div>
    );
  }

  const successRate = stats?.totalAttempts > 0
    ? ((stats.correctAttempts / stats.totalAttempts) * 100).toFixed(1)
    : 0;

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-avatar">
          <div className="avatar-circle">
            {profile?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
        </div>
        <div className="profile-info">
          <h1>{profile?.name}</h1>
          <p className="muted">{profile?.email}</p>
          <span className={`badge ${profile?.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
            {profile?.role}
          </span>
        </div>
      </div>

      <div className="profile-grid">
        {/* User Information Section */}
        <div className="profile-section">
          <h2>User Information</h2>
          {!editMode ? (
            <div className="info-display">
              <div className="info-row">
                <span className="muted">Name:</span>
                <span>{profile?.name}</span>
              </div>
              <div className="info-row">
                <span className="muted">Email:</span>
                <span>{profile?.email}</span>
              </div>
              <div className="info-row">
                <span className="muted">Role:</span>
                <span className="pill">{profile?.role}</span>
              </div>
              <div className="info-row">
                <span className="muted">Organization:</span>
                <span>{profile?.org || 'Not set'}</span>
              </div>
              <div className="info-row">
                <span className="muted">Team:</span>
                <span>{profile?.team || 'Not set'}</span>
              </div>
              <button className="primary" onClick={() => setEditMode(true)}>
                Edit Profile
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="risk-form">
              <label>
                <span className="muted">Name</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                  required
                />
              </label>
              <label>
                <span className="muted">Organization</span>
                <input
                  type="text"
                  value={form.org}
                  onChange={(e) => setForm({ ...form, org: e.target.value })}
                  placeholder="Organization"
                />
              </label>
              <label>
                <span className="muted">Team</span>
                <input
                  type="text"
                  value={form.team}
                  onChange={(e) => setForm({ ...form, team: e.target.value })}
                  placeholder="Team"
                />
              </label>
              {error && <p className="error">{error}</p>}
              <div className="button-group">
                <button type="submit" className="primary" disabled={saving}>
                  {saving ? '💾 Saving...' : '✓ Save Changes'}
                </button>
                <button type="button" onClick={() => setEditMode(false)} disabled={saving}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Performance Section */}
        <div className="profile-section">
          <h2>Overall Performance</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{profile?.awarenessScore || 0}</div>
              <div className="muted">Awareness Score</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats?.totalAttempts || 0}</div>
              <div className="muted">Total Attempts</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{successRate}%</div>
              <div className="muted">Success Rate</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats?.correctAttempts || 0}</div>
              <div className="muted">Correct Actions</div>
            </div>
          </div>
          {stats?.recentAttempts && stats.recentAttempts.length > 0 && (
            <div className="recent-activity">
              <h3 className="muted">Recent Activity</h3>
              <ul className="feature-list">
                {stats.recentAttempts.slice(0, 5).map((attempt, idx) => (
                  <li key={idx}>
                    <span className={attempt.correct ? 'token' : 'weight'}>
                      {attempt.correct ? '✓' : '✗'}
                    </span>
                    <span>{attempt.scenarioTitle || 'Scenario'}</span>
                    <span className="muted">
                      {new Date(attempt.timestamp).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Security Section */}
        <div className="profile-section">
          <h2>Security</h2>
          {!passwordMode ? (
            <div className="info-display">
              <p className="muted">Change your password to keep your account secure.</p>
              <button className="primary" onClick={() => setPasswordMode(true)}>
                Change Password
              </button>
            </div>
          ) : (
            <form onSubmit={handleChangePassword} className="risk-form">
              <label>
                <span className="muted">Current Password</span>
                <div className="password-input-wrapper">
                  <input
                    type={showPassword.current ? "text" : "password"}
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    placeholder="Current password"
                    required
                    aria-label="Current password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword({ ...showPassword, current: !showPassword.current })}
                    aria-label={showPassword.current ? "Hide password" : "Show password"}
                  >
                    {showPassword.current ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </label>
              <label>
                <span className="muted">New Password</span>
                <div className="password-input-wrapper">
                  <input
                    type={showPassword.new ? "text" : "password"}
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    placeholder="New password"
                    required
                    aria-label="New password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword({ ...showPassword, new: !showPassword.new })}
                    aria-label={showPassword.new ? "Hide password" : "Show password"}
                  >
                    {showPassword.new ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </label>
              <label>
                <span className="muted">Confirm New Password</span>
                <div className="password-input-wrapper">
                  <input
                    type={showPassword.confirm ? "text" : "password"}
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    placeholder="Confirm new password"
                    required
                    aria-label="Confirm new password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword({ ...showPassword, confirm: !showPassword.confirm })}
                    aria-label={showPassword.confirm ? "Hide password" : "Show password"}
                  >
                    {showPassword.confirm ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </label>
              {error && <p className="error">{error}</p>}
              <div className="button-group">
                <button type="submit" className="primary" disabled={saving}>
                  {saving ? '⏳ Changing...' : '🔒 Change Password'}
                </button>
                <button type="button" onClick={() => {
                  setPasswordMode(false);
                  setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  setError('');
                  setShowPassword({ current: false, new: false, confirm: false });
                }} disabled={saving}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Account Actions */}
        <div className="profile-section">
          <h2>Account Actions</h2>
          <div className="info-display">
            <p className="muted">Sign out from your account</p>
            <button onClick={logout} className="danger">
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
