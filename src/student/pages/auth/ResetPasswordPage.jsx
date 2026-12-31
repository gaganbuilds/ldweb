import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useAuth } from '../../../admin/hooks/useAuth';
import { getAppUrl } from '../../../utils/platformUrls';
import AuthShell from '../../components/AuthShell';

export default function ResetPasswordPage() {
  const { session, loading: authLoading, updatePassword } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must include at least one letter and one number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { error: updateErr } = await updatePassword(password);
      if (updateErr) {
        setError(updateErr.message || 'Reset link may have expired. Request a new password reset.');
        return;
      }
      setSuccess(true);
      setTimeout(() => {
        navigate(getAppUrl('/dashboard'), { replace: true });
      }, 1500);
    } catch {
      setError('Unexpected error updating password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password for your LearnDepth Academy account"
    >
      {error && <div className="ld-alert error">{error}</div>}

      {!authLoading && !session && !success ? (
        <div>
          <div className="ld-alert error">
            Your password reset link is missing or has expired. Please request a new reset link.
          </div>
          <Link to={getAppUrl('/forgot-password')} className="ld-primary-btn" style={{ textDecoration: 'none' }}>
            Request New Reset Link
          </Link>
        </div>
      ) : success ? (
        <div className="ld-alert success" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <CheckCircle2 size={18} />
          <span>Password updated successfully! Redirecting to your dashboard...</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="ld-form-group">
            <label htmlFor="reset-password">New Password</label>
            <input
              id="reset-password"
              type="password"
              className="ld-input"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="ld-form-group">
            <label htmlFor="reset-confirm">Confirm New Password</label>
            <input
              id="reset-confirm"
              type="password"
              className="ld-input"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="ld-primary-btn" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={16} /> Updating Password...
              </>
            ) : (
              <>
                <KeyRound size={16} /> Update Password
              </>
            )}
          </button>
        </form>
      )}

      <div className="ld-auth-foot">
        <Link to={getAppUrl('/signin')} className="ld-link">
          Back to Sign In
        </Link>
      </div>
    </AuthShell>
  );
}
