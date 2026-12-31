import { useEffect, useState } from 'react';
import { Loader2, RefreshCcw } from 'lucide-react';
import { paymentService } from '../../../services/paymentService';
import '../../styles/admin.css';

export default function AdminRefunds() {
  const [refunds, setRefunds] = useState([]);
  const [paidOrders, setPaidOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderId, setOrderId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    const [refRes, ovRes] = await Promise.all([
      paymentService.adminGetRefunds(),
      paymentService.adminGetPaymentsOverview(),
    ]);
    setRefunds(refRes.data || []);
    setPaidOrders((ovRes.orders || []).filter((o) => o.status === 'paid'));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleIssueRefund = async (e) => {
    e.preventDefault();
    if (!orderId || !reason.trim()) return;
    if (!window.confirm('Issue this refund via Razorpay? This action cannot be undone.')) return;
    setBusy(true);
    setError('');
    setMessage('');
    const { error: err } = await paymentService.adminProcessRefund({
      orderId,
      reason: reason.trim(),
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setOrderId('');
    setReason('');
    setMessage('Refund processed via Razorpay.');
    load();
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Refund Management</h1>
          <p className="admin-page-subtitle">Process gateway-verified Razorpay refunds and review refund history</p>
        </div>
        <button className="admin-btn admin-btn-secondary" onClick={load}><RefreshCcw size={15} /></button>
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 16 }}>{error}</div>}
      {message && <div className="admin-alert success" style={{ marginBottom: 16 }}>{message}</div>}

      <form onSubmit={handleIssueRefund} className="admin-card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Issue Razorpay Refund</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr auto', gap: 10, alignItems: 'end' }}>
          <div>
            <label className="admin-label">Paid Order</label>
            <select className="admin-input" value={orderId} onChange={(e) => setOrderId(e.target.value)} required>
              <option value="">Select paid order...</option>
              {paidOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.razorpay_order_id} — {o.course?.title} ({o.currency} {o.final_amount})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">Refund Reason *</label>
            <input className="admin-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for refund..." required />
          </div>
          <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto' }} disabled={busy}>
            {busy ? 'Processing...' : 'Process Refund'}
          </button>
        </div>
      </form>

      <div className="admin-card">
        <h3 style={{ marginTop: 0 }}>Refund History</h3>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Razorpay Refund ID</th>
              <th>Amount</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32 }}><Loader2 className="spinner" size={18} /></td></tr>
            ) : refunds.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>No refunds recorded.</td></tr>
            ) : (
              refunds.map((r) => (
                <tr key={r.id}>
                  <td><code>{r.razorpay_refund_id || '—'}</code></td>
                  <td>INR {r.amount}</td>
                  <td>{r.reason}</td>
                  <td style={{ textTransform: 'capitalize' }}>{r.status}</td>
                  <td>{new Date(r.requested_at).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
