import { useEffect, useState } from 'react';
import { Camera, Loader2, Save } from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { studentService } from '../../services/studentService';

export default function StudentProfile() {
  const { user, profile, refreshProfile } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [collegeOrCompany, setCollegeOrCompany] = useState('');
  const [learningGoal, setLearningGoal] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setCollegeOrCompany(profile.college_or_company || '');
      setLearningGoal(profile.learning_goal || '');
      setBio(profile.bio || '');
      setAvatarUrl(profile.avatar_url || '');
    }
  }, [profile]);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    setError('');
    setMessage('');
    setUploading(true);
    const { url, error: upErr } = await studentService.uploadAvatar(user.id, file);
    if (upErr) {
      setError(upErr.message || 'Could not upload profile photo.');
      setUploading(false);
      return;
    }

    const { error: saveErr } = await studentService.updateProfile(user.id, {
      full_name: fullName,
      phone,
      college_or_company: collegeOrCompany,
      learning_goal: learningGoal,
      bio,
      avatar_url: url,
    });
    setUploading(false);
    if (saveErr) {
      setError('Photo uploaded, but profile save failed.');
      return;
    }
    setAvatarUrl(url);
    await refreshProfile();
    setMessage('Profile photo updated.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    setSaving(true);
    const { error: saveErr } = await studentService.updateProfile(user.id, {
      full_name: fullName,
      phone,
      college_or_company: collegeOrCompany,
      learning_goal: learningGoal,
      bio,
    });
    setSaving(false);

    if (saveErr) {
      setError(saveErr.message || 'Could not update profile.');
      return;
    }

    await refreshProfile();
    setMessage('Profile saved successfully.');
  };

  const initial = (fullName || user?.email || 'S').charAt(0).toUpperCase();

  return (
    <div style={{ maxWidth: 780 }}>
      <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>My Profile</h1>
      <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--ld-muted)' }}>
        Manage your personal information and learning identity across LearnDepth Academy.
      </p>

      {error && <div className="ld-alert error">{error}</div>}
      {message && <div className="ld-alert success">{message}</div>}

      <div className="ld-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              style={{ width: 76, height: 76, borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                width: 76,
                height: 76,
                borderRadius: '50%',
                background: '#004E35',
                color: '#D5EE69',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              {initial}
            </div>
          )}

          <div>
            <strong style={{ display: 'block', fontSize: 16 }}>
              {fullName || 'LearnDepth Student'}
            </strong>
            <span style={{ display: 'block', fontSize: 13, color: '#5b6b63', marginBottom: 10 }}>
              {profile?.email || user?.email}
            </span>
            <label className="ld-secondary-btn" style={{ cursor: 'pointer' }}>
              <Camera size={15} />
              <span>{uploading ? 'Uploading...' : 'Change Photo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarChange}
                disabled={uploading}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="ld-card">
        <div className="ld-two-col-grid">
          <div className="ld-form-group">
            <label htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              className="ld-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="ld-form-group">
            <label htmlFor="prof-email">Email Address</label>
            <input
              id="prof-email"
              className="ld-input"
              value={profile?.email || user?.email || ''}
              disabled
              style={{ background: '#f3f6f4', color: '#5b6b63' }}
            />
          </div>

          <div className="ld-form-group">
            <label htmlFor="prof-phone">Mobile Number</label>
            <input
              id="prof-phone"
              className="ld-input"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="ld-form-group">
            <label htmlFor="prof-org">College / Company</label>
            <input
              id="prof-org"
              className="ld-input"
              placeholder="e.g., VTU / Software Engineer"
              value={collegeOrCompany}
              onChange={(e) => setCollegeOrCompany(e.target.value)}
            />
          </div>
        </div>

        <div className="ld-form-group">
          <label htmlFor="prof-goal">Learning Goal</label>
          <input
            id="prof-goal"
            className="ld-input"
            placeholder="e.g., Become a Python Full Stack / AI Engineer"
            value={learningGoal}
            onChange={(e) => setLearningGoal(e.target.value)}
          />
        </div>

        <div className="ld-form-group">
          <label htmlFor="prof-bio">Short Bio</label>
          <textarea
            id="prof-bio"
            rows={3}
            className="ld-input"
            placeholder="Tell us a little about your background..."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>

        <button type="submit" className="ld-primary-btn" style={{ width: 'auto' }} disabled={saving}>
          {saving ? <Loader2 size={16} /> : <Save size={16} />}
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </form>
    </div>
  );
}
