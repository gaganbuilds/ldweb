import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { useAuth } from '../../../admin/hooks/useAuth';
import { getAppUrl } from '../../../utils/platformUrls';
import AuthShell from '../../components/AuthShell';

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const { error: resetErr } = await resetPassword(email);
      if (resetErr) {
        setError(resetErr.message || 'Could not send reset email.');
        return;
      }
      setSent(true);
    } catch {
      setError('Unexpected error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email address and we'll send you a secure reset link"
    >
      {error && <div className="ld-alert error">{error}</div>}

      {sent ? (
        <div>
          <div className="ld-alert success">
            If an account exists for <strong>{email.trim()}</strong>, a password reset link has
            been sent. Please check your inbox and spam folder.
          </div>
          <Link to={getAppUrl('/signin')} className="ld-primary-btn" style={{ textDecoration: 'none' }}>
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="ld-form-group">
            <label htmlFor="forgot-email">Email Address</label>
            <input
              id="forgot-email"
              type="email"
              className="ld-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="ld-primary-btn" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={16} /> Sending reset link...
              </>
            ) : (
              <>
                <Mail size={16} /> Send Reset Link
              </>
            )}
          </button>
        </form>
      )}

      <div className="ld-auth-foot">
        <Link to={getAppUrl('/signin')} className="ld-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={14} /> Back to Sign In
        </Link>
      </div>
    </AuthShell>
  );
}
