import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../../../admin/hooks/useAuth';
import { getAppUrl, getPublicUrl, sanitizeRedirectTarget } from '../../../utils/platformUrls';
import AuthShell from '../../components/AuthShell';

export default function SignInPage() {
  const { session, signIn, signInWithGoogle, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextParam = searchParams.get('next');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resendMsg, setResendMsg] = useState('');

  useEffect(() => {
    if (session) {
      const target = sanitizeRedirectTarget(nextParam, '/dashboard');
      if (target.startsWith('http')) {
        window.location.href = target;
      } else {
        navigate(target, { replace: true });
      }
    }
  }, [session, nextParam, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResendMsg('');
    setUnverifiedEmail('');

    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const { error: authError } = await signIn(email, password, rememberMe);
      if (authError) {
        const msg = authError.message || 'Sign in failed.';
        if (msg.toLowerCase().includes('email not confirmed')) {
          setUnverifiedEmail(email.trim());
          setError('Your email address is not verified yet. Please check your inbox or resend the verification link.');
        } else {
          setError(msg);
        }
        return;
      }

      const target = sanitizeRedirectTarget(nextParam, '/dashboard');
      if (target.startsWith('http')) {
        window.location.href = target;
      } else {
        navigate(target, { replace: true });
      }
    } catch {
      setError('Unexpected error during sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const { error: oauthError } = await signInWithGoogle(nextParam || '/dashboard');
      if (oauthError) {
        setError(oauthError.message || 'Could not start Google sign-in.');
        setGoogleLoading(false);
      }
    } catch {
      setError('Could not connect to Google sign-in.');
      setGoogleLoading(false);
    }
  };

  const handleResend = async () => {
    if (!unverifiedEmail) return;
    setResendMsg('');
    const { error: resendErr } = await resendVerificationEmail(unverifiedEmail);
    if (resendErr) {
      setError(resendErr.message || 'Could not resend verification email.');
    } else {
      setResendMsg(`Verification email resent to ${unverifiedEmail}.`);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your LearnDepth Academy student account"
    >
      {error && <div className="ld-alert error">{error}</div>}
      {resendMsg && <div className="ld-alert success">{resendMsg}</div>}
      {unverifiedEmail && (
        <div style={{ marginBottom: 14 }}>
          <button
            type="button"
            className="ld-secondary-btn"
            style={{ width: '100%' }}
            onClick={handleResend}
          >
            Resend Verification Email
          </button>
        </div>
      )}

      <button
        type="button"
        className="ld-auth-google-btn"
        onClick={handleGoogleSignIn}
        disabled={googleLoading || loading}
      >
        {googleLoading ? (
          <Loader2 size={16} className="admin-spinner" style={{ width: 16, height: 16, margin: 0 }} />
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
        )}
        <span>Continue with Google</span>
      </button>

      <div className="ld-auth-divider">or sign in with email</div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="ld-form-group">
          <label htmlFor="signin-email">Email Address</label>
          <input
            id="signin-email"
            type="email"
            className="ld-input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div className="ld-form-group">
          <label htmlFor="signin-password">Password</label>
          <div className="ld-input-wrap">
            <input
              id="signin-password"
              type={showPassword ? 'text' : 'password'}
              className="ld-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="ld-eye-btn"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="ld-auth-row">
          <label className="ld-checkbox-label">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span>Remember me</span>
          </label>

          <Link to={getAppUrl('/forgot-password')} className="ld-link">
            Forgot password?
          </Link>
        </div>

        <button type="submit" className="ld-primary-btn" disabled={loading || googleLoading}>
          {loading ? (
            <>
              <Loader2 size={16} /> Signing in...
            </>
          ) : (
            <>
              <LogIn size={16} /> Sign In
            </>
          )}
        </button>
      </form>

      <div className="ld-auth-foot">
        Don&apos;t have an account?{' '}
        <Link to={getAppUrl('/signup')} className="ld-link">
          Create Account
        </Link>
        <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
          By signing in, you agree to our{' '}
          <a href={getPublicUrl('/terms-of-service')} target="_blank" rel="noopener noreferrer" className="ld-link">
            Terms of Service
          </a>{' '}
          and{' '}
          <a href={getPublicUrl('/privacy-policy')} target="_blank" rel="noopener noreferrer" className="ld-link">
            Privacy Policy
          </a>
          .
        </div>
      </div>
    </AuthShell>
  );
}
