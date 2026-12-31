import { useEffect, useState } from 'react';
import { Loader2, RefreshCcw } from 'lucide-react';
import { paymentService } from '../../../services/paymentService';
import '../../styles/admin.css';

export default function AdminPayments() {
  const [data, setData] = useState({ stats: {}, orders: [], transactions: [] });
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await paymentService.adminGetPaymentsOverview();
    setData(res);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const orders = (data.orders || []).filter((o) => !statusFilter || o.status === statusFilter);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Orders & Payments</h1>
          <p className="admin-page-subtitle">Database-backed revenue, course orders, and payment transactions</p>
        </div>
        <button className="admin-btn admin-btn-secondary" onClick={load}><RefreshCcw size={15} /></button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
        {[
          ['Total Collected', `INR ${data.stats.totalCollected || 0}`],
          ['Course Sales', `INR ${data.stats.courseSales || 0}`],
          ['Membership Revenue', `INR ${data.stats.membershipRev || 0}`],
          ['Successful Payments', data.stats.successfulCount || 0],
          ['Pending Orders', data.stats.pendingCount || 0],
          ['Refunded Orders', data.stats.refundedCount || 0],
        ].map(([label, val]) => (
          <div className="admin-stat-card" key={label}>
            <div className="admin-stat-details">
              <div className="admin-stat-label">{label}</div>
              <div className="admin-stat-value">{val}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Course Orders</h3>
          <select className="admin-input" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Student</th>
              <th>Course</th>
              <th>Final Amount</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32 }}><Loader2 className="spinner" size={18} /></td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>No orders recorded yet.</td></tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id}>
                  <td><code>{o.razorpay_order_id || o.id.slice(0, 8)}</code></td>
                  <td>{o.student?.full_name || o.student?.email || o.user_id}</td>
                  <td>{o.course?.title || 'Course'}</td>
                  <td>{o.currency} {o.final_amount}</td>
                  <td style={{ textTransform: 'capitalize' }}>{o.status}</td>
                  <td>{new Date(o.created_at).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
