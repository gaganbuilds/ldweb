import { useEffect, useState } from 'react';
import { Loader2, RefreshCcw } from 'lucide-react';
import { membershipService } from '../../../services/membershipService';
import '../../styles/admin.css';

export default function AdminSubscriptions() {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await membershipService.adminGetSubscriptions();
    setSubs(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Subscriptions</h1>
          <p className="admin-page-subtitle">Active, cancelled, and expired student memberships</p>
        </div>
        <button className="admin-btn admin-btn-secondary" onClick={load}><RefreshCcw size={15} /></button>
      </div>

      <div className="admin-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Plan</th>
              <th>Status</th>
              <th>Period End</th>
              <th>Razorpay Sub ID</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32 }}><Loader2 className="spinner" size={18} /></td></tr>
            ) : subs.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>No subscriptions found.</td></tr>
            ) : (
              subs.map((s) => (
                <tr key={s.id}>
                  <td>{s.student?.full_name || s.student?.email || s.user_id}</td>
                  <td>{s.plan?.name || 'Plan'}</td>
                  <td style={{ textTransform: 'capitalize' }}>{s.status}</td>
                  <td>{s.current_period_end ? new Date(s.current_period_end).toLocaleDateString() : '—'}</td>
                  <td><code>{s.razorpay_subscription_id || 'Free'}</code></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
