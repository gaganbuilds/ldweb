import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, KeyRound, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { studentService } from '../../services/studentService';
import { getAppUrl } from '../../utils/platformUrls';

export default function StudentSettings() {
  const { user, profile, updatePassword, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  const [prefs, setPrefs] = useState({
    email_updates: true,
    course_reminders: true,
    announcements: true,
  });
  const [prefSaving, setPrefSaving] = useState(false);
  const [prefMsg, setPrefMsg] = useState('');

  useEffect(() => {
    if (profile?.notification_preferences) {
      setPrefs({
        email_updates: Boolean(profile.notification_preferences.email_updates),
        course_reminders: Boolean(profile.notification_preferences.course_reminders),
        announcements: Boolean(profile.notification_preferences.announcements),
      });
    }
  }, [profile]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwMsg('');

    if (newPassword.length < 8) {
      setPwError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }

    setPwLoading(true);
    const { error } = await updatePassword(newPassword);
    setPwLoading(false);

    if (error) {
      setPwError(error.message || 'Could not update password.');
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setPwMsg('Password updated successfully.');
  };

  const handleTogglePref = async (key) => {
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    setPrefSaving(true);
    setPrefMsg('');
    await studentService.updateProfile(user.id, {
      full_name: profile?.full_name || '',
      phone: profile?.phone || '',
      college_or_company: profile?.college_or_company || '',
      learning_goal: profile?.learning_goal || '',
      bio: profile?.bio || '',
      notification_preferences: updated,
    });
    await refreshProfile();
    setPrefSaving(false);
    setPrefMsg('Preferences saved.');
  };

  const handleLogout = async () => {
    await signOut();
    navigate(getAppUrl('/signin'), { replace: true });
  };

  return (
    <div style={{ maxWidth: 780, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Account Settings</h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--ld-muted)' }}>
          Manage your security, password, and notification preferences.
        </p>
      </div>

      {/* Account & Security Info */}
      <section className="ld-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <ShieldCheck size={18} color="#046848" />
          <h3 style={{ margin: 0, fontSize: 16 }}>Account & Security</h3>
        </div>
        <div className="ld-two-col-grid" style={{ fontSize: 13 }}>
          <div>
            <span style={{ color: '#5b6b63', display: 'block' }}>Account Email</span>
            <strong>{profile?.email || user?.email}</strong>
          </div>
          <div>
            <span style={{ color: '#5b6b63', display: 'block' }}>Authentication Provider</span>
            <strong style={{ textTransform: 'capitalize' }}>
              {profile?.auth_provider || user?.app_metadata?.provider || 'Email'}
            </strong>
          </div>
          <div>
            <span style={{ color: '#5b6b63', display: 'block' }}>Email Verification</span>
            <strong style={{ color: user?.email_confirmed_at || profile?.email_verified ? '#046848' : '#b45309' }}>
              {user?.email_confirmed_at || profile?.email_verified ? 'Verified' : 'Pending'}
            </strong>
          </div>
          <div>
            <span style={{ color: '#5b6b63', display: 'block' }}>Account Status</span>
            <strong style={{ textTransform: 'capitalize', color: '#046848' }}>
              {profile?.status || 'active'}
            </strong>
          </div>
        </div>
      </section>

      {/* Change Password */}
      <section className="ld-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <KeyRound size={18} color="#046848" />
          <h3 style={{ margin: 0, fontSize: 16 }}>Change Password</h3>
        </div>

        {pwError && <div className="ld-alert error">{pwError}</div>}
        {pwMsg && <div className="ld-alert success">{pwMsg}</div>}

        <form onSubmit={handlePasswordChange}>
          <div className="ld-two-col-grid">
            <div className="ld-form-group">
              <label htmlFor="set-pw">New Password</label>
              <input
                id="set-pw"
                type="password"
                className="ld-input"
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="ld-form-group">
              <label htmlFor="set-pw-confirm">Confirm New Password</label>
              <input
                id="set-pw-confirm"
                type="password"
                className="ld-input"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>
          <button type="submit" className="ld-primary-btn" style={{ width: 'auto' }} disabled={pwLoading}>
            {pwLoading ? <Loader2 size={15} /> : <KeyRound size={15} />}
            <span>{pwLoading ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>
      </section>

      {/* Notification Preferences */}
      <section className="ld-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} color="#046848" />
            <h3 style={{ margin: 0, fontSize: 16 }}>Notification Preferences</h3>
          </div>
          {(prefSaving || prefMsg) && (
            <span style={{ fontSize: 12, color: '#046848', fontWeight: 600 }}>
              {prefSaving ? 'Saving...' : prefMsg}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            { key: 'email_updates', label: 'Course & curriculum updates' },
            { key: 'course_reminders', label: 'Learning reminders and batch schedules' },
            { key: 'announcements', label: 'Platform announcements and events' },
          ].map((item) => (
            <label key={item.key} className="ld-checkbox-label" style={{ color: '#0f1f18' }}>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={() => handleTogglePref(item.key)}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Session / Logout */}
      <section className="ld-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <strong style={{ display: 'block', fontSize: 15 }}>Sign out across platform</strong>
          <span style={{ fontSize: 13, color: '#5b6b63' }}>
            Logs you out of both app.learndepthacademy.com and learndepthacademy.com.
          </span>
        </div>
        <button
          type="button"
          className="ld-secondary-btn"
          onClick={handleLogout}
          style={{ color: '#b91c1c', borderColor: '#fecaca' }}
        >
          <LogOut size={15} /> Sign Out
        </button>
      </section>
    </div>
  );
}
