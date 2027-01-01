import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { useAuth } from '../../../admin/hooks/useAuth';
import { getAppUrl, getPublicUrl } from '../../../utils/platformUrls';
import AuthShell from '../../components/AuthShell';

export default function SignUpPage() {
  const { session, signUp, signInWithGoogle, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [resendInfo, setResendInfo] = useState('');

  useEffect(() => {
    if (session) {
      navigate(getAppUrl('/dashboard'), { replace: true });
    }
  }, [session, navigate]);

  const validate = () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      return 'Please enter your full name.';
    }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (phone.trim() && !/^[+\d\s()-]{8,16}$/.test(phone.trim())) {
      return 'Please enter a valid mobile number or leave it blank.';
    }
    if (password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return 'Password must include at least one letter and one number.';
    }
    if (password !== confirmPassword) {
      return 'Password and Confirm Password do not match.';
    }
    if (!acceptedTerms) {
      return 'Please accept the Terms of Service and Privacy Policy.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResendInfo('');

    const validationErr = validate();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setLoading(true);
    try {
      const { data, error: signUpError } = await signUp({
        fullName,
        email,
        phone,
        password,
      });

      if (signUpError) {
        setError(signUpError.message || 'Could not create account.');
        return;
      }

      // Supabase returns identities: [] if the email is already registered with obfuscated response
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setError('An account with this email already exists. Please sign in instead.');
        return;
      }

      if (data?.session) {
        navigate(getAppUrl('/dashboard'), { replace: true });
      } else {
        setVerificationSent(true);
      }
    } catch {
      setError('Unexpected error while creating your account.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const { error: oauthError } = await signInWithGoogle('/dashboard');
      if (oauthError) {
        setError(oauthError.message || 'Could not start Google sign-up.');
        setGoogleLoading(false);
      }
    } catch {
      setError('Could not connect to Google sign-up.');
      setGoogleLoading(false);
    }
  };

  const handleResend = async () => {
    setResendInfo('');
    const { error: resendErr } = await resendVerificationEmail(email);
    if (resendErr) {
      setError(resendErr.message || 'Failed to resend verification email.');
    } else {
      setResendInfo(`Verification email resent to ${email.trim()}.`);
    }
  };

  if (verificationSent) {
    return (
      <AuthShell
        title="Verify your email"
        subtitle="One quick step before entering your LearnDepth dashboard"
      >
        <div className="ld-alert success" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            We&apos;ve sent a verification link to <strong>{email.trim()}</strong>. Click the link
            in your inbox to activate your account and sign in.
          </div>
        </div>
        {resendInfo && <div className="ld-alert info">{resendInfo}</div>}
        {error && <div className="ld-alert error">{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
          <button type="button" className="ld-secondary-btn" onClick={handleResend}>
            Resend Verification Email
          </button>
          <Link to={getAppUrl('/signin')} className="ld-primary-btn" style={{ textDecoration: 'none' }}>
            Back to Sign In
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start learning with LearnDepth Academy"
    >
      {error && <div className="ld-alert error">{error}</div>}

      <button
        type="button"
        className="ld-auth-google-btn"
        onClick={handleGoogleSignUp}
        disabled={googleLoading || loading}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
          <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
        </svg>
        <span>Continue with Google</span>
      </button>

      <div className="ld-auth-divider">or register with email</div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="ld-form-group">
          <label htmlFor="signup-name">Full Name</label>
          <input
            id="signup-name"
            type="text"
            className="ld-input"
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            required
          />
        </div>

        <div className="ld-form-group">
          <label htmlFor="signup-email">Email Address</label>
          <input
            id="signup-email"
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
          <label htmlFor="signup-phone">
            Mobile Number <span style={{ fontWeight: 400, color: '#6b7b73' }}>(optional)</span>
          </label>
          <input
            id="signup-phone"
            type="tel"
            className="ld-input"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
          />
        </div>

        <div className="ld-form-group">
          <label htmlFor="signup-password">Password</label>
          <div className="ld-input-wrap">
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              className="ld-input"
              placeholder="At least 8 chars, letter & number"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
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

        <div className="ld-form-group">
          <label htmlFor="signup-confirm">Confirm Password</label>
          <input
            id="signup-confirm"
            type="password"
            className="ld-input"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>

        <div style={{ margin: '10px 0 18px' }}>
          <label className="ld-checkbox-label">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
            />
            <span>
              By creating an account, you agree to our{' '}
              <a
                href={getPublicUrl('/terms-of-service')}
                target="_blank"
                rel="noopener noreferrer"
                className="ld-link"
              >
                Terms of Service
              </a>{' '}
              and acknowledge our{' '}
              <a
                href={getPublicUrl('/privacy-policy')}
                target="_blank"
                rel="noopener noreferrer"
                className="ld-link"
              >
                Privacy Policy
              </a>
              .
            </span>
          </label>
        </div>

        <button type="submit" className="ld-primary-btn" disabled={loading || googleLoading}>
          {loading ? (
            <>
              <Loader2 size={16} /> Creating Account...
            </>
          ) : (
            <>
              <UserPlus size={16} /> Create Account
            </>
          )}
        </button>
      </form>

      <div className="ld-auth-foot">
        Already have an account?{' '}
        <Link to={getAppUrl('/signin')} className="ld-link">
          Sign In
        </Link>
      </div>
    </AuthShell>
  );
}
