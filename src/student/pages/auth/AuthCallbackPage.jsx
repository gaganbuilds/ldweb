import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { supabase } from '../../../admin/services/supabase';
import { useAuth } from '../../../admin/hooks/useAuth';
import { getAppUrl, sanitizeRedirectTarget } from '../../../utils/platformUrls';
import AuthShell from '../../components/AuthShell';

export default function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [status, setStatus] = useState('verifying'); // 'verifying' | 'success' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;

    const completeAuth = async () => {
      const oauthError = searchParams.get('error_description') || searchParams.get('error');
      if (oauthError) {
        if (!active) return;
        setStatus('error');
        setErrorMsg(decodeURIComponent(oauthError.replace(/\+/g, ' ')));
        return;
      }

      // Check session first because detectSessionInUrl: true may already exchange PKCE code
      let { data, error: sessionErr } = await supabase.auth.getSession();

      const code = searchParams.get('code');
      if (!data?.session && code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          if (!active) return;
          setStatus('error');
          setErrorMsg(exchangeError.message || 'Could not complete authentication.');
          return;
        }
        const refreshed = await supabase.auth.getSession();
        data = refreshed.data;
        sessionErr = refreshed.error;
      }

      if (sessionErr || !data?.session) {
        if (!active) return;
        setStatus('error');
        setErrorMsg(
          sessionErr?.message ||
            'Authentication link is invalid or expired. Please sign in again.'
        );
        return;
      }

      await refreshProfile();
      if (!active) return;
      setStatus('success');

      const nextTarget = sanitizeRedirectTarget(searchParams.get('next'), '/dashboard');
      setTimeout(() => {
        if (nextTarget.startsWith('http')) {
          window.location.href = nextTarget;
        } else {
          navigate(nextTarget, { replace: true });
        }
      }, 600);
    };

    completeAuth();
    return () => {
      active = false;
    };
  }, [searchParams, navigate, refreshProfile]);

  return (
    <AuthShell
      title={
        status === 'verifying'
          ? 'Completing sign-in...'
          : status === 'success'
            ? 'You are signed in!'
            : 'Authentication could not be completed'
      }
      subtitle="LearnDepth Academy Secure Authentication"
    >
      {status === 'verifying' && (
        <div style={{ textAlign: 'center', padding: '24px 0', color: '#5b6b63' }}>
          <Loader2 size={28} style={{ marginBottom: 12 }} />
          <p style={{ margin: 0, fontSize: 14 }}>
            Verifying your credentials and syncing your account...
          </p>
        </div>
      )}

      {status === 'success' && (
        <div className="ld-alert success" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <CheckCircle2 size={20} />
          <span>Verified! Taking you to your student dashboard...</span>
        </div>
      )}

      {status === 'error' && (
        <div>
          <div className="ld-alert error" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <AlertCircle size={20} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{errorMsg}</span>
          </div>
          <Link to={getAppUrl('/signin')} className="ld-primary-btn" style={{ textDecoration: 'none' }}>
            Return to Sign In
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
