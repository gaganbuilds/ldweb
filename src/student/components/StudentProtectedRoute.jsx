import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../admin/hooks/useAuth';
import { getAppUrl } from '../../utils/platformUrls';
import '../styles/student.css';

export default function StudentProtectedRoute() {
  const { session, loading, isAccountActive, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f6f8f7',
          color: '#5b6b63',
          fontFamily: 'Inter, sans-serif',
        }}
      >
        <div className="admin-spinner" />
        <p>Loading your LearnDepth workspace...</p>
      </div>
    );
  }

  if (!session) {
    const nextPath = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`${getAppUrl('/signin')}?next=${nextPath}`} replace />;
  }

  if (!isAccountActive) {
    return (
      <div className="ld-auth-main" style={{ minHeight: '100vh', background: '#f6f8f7' }}>
        <div className="ld-auth-card" style={{ textAlign: 'center' }}>
          <h2>Account Deactivated</h2>
          <p className="ld-auth-sub">
            Your LearnDepth Academy account is currently inactive. Please contact support for
            assistance.
          </p>
          <button
            type="button"
            className="ld-primary-btn"
            onClick={() => signOut()}
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
