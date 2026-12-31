import { useEffect, useState } from 'react';
import { Loader2, Plus, RefreshCcw, X } from 'lucide-react';
import { paymentService } from '../../../services/paymentService';
import '../../styles/admin.css';

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    code: '',
    discount_type: 'percentage',
    discount_value: 20,
    max_discount_amount: '',
    minimum_order_amount: 0,
    applicable_to: 'both',
    usage_limit: '',
    per_user_limit: 1,
    valid_until: '',
    is_active: true,
  });

  const load = async () => {
    setLoading(true);
    const { data, error: err } = await paymentService.adminGetCoupons();
    if (err) setError('Could not load coupons.');
    setCoupons(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      code: form.code.trim().toUpperCase(),
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      max_discount_amount: form.max_discount_amount ? Number(form.max_discount_amount) : null,
      minimum_order_amount: Number(form.minimum_order_amount || 0),
      applicable_to: form.applicable_to,
      usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
      per_user_limit: Number(form.per_user_limit || 1),
      valid_until: form.valid_until ? new Date(form.valid_until).toISOString() : null,
      is_active: Boolean(form.is_active),
    };
    const { error: err } = await paymentService.adminSaveCoupon(
      payload,
      editing?.isNew ? null : editing.id
    );
    if (err) setError(err.message);
    else {
      setEditing(null);
      load();
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Coupons</h1>
          <p className="admin-page-subtitle">Create and manage server-validated promotional discount codes</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="admin-btn admin-btn-primary"
            style={{ width: 'auto' }}
            onClick={() => {
              setEditing({ isNew: true });
              setForm({
                code: '',
                discount_type: 'percentage',
                discount_value: 20,
                max_discount_amount: '',
                minimum_order_amount: 0,
                applicable_to: 'both',
                usage_limit: '',
                per_user_limit: 1,
                valid_until: '',
                is_active: true,
              });
            }}
          >
            <Plus size={15} /> Create Coupon
          </button>
          <button className="admin-btn admin-btn-secondary" onClick={load}><RefreshCcw size={15} /></button>
        </div>
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="admin-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Applicable To</th>
              <th>Used</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32 }}><Loader2 className="spinner" size={18} /></td></tr>
            ) : coupons.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>No coupons created yet.</td></tr>
            ) : (
              coupons.map((c) => (
                <tr key={c.id}>
                  <td><code>{c.code}</code></td>
                  <td>{c.discount_type === 'percentage' ? `${c.discount_value}%` : `INR ${c.discount_value}`}</td>
                  <td style={{ textTransform: 'capitalize' }}>{c.applicable_to}</td>
                  <td>{c.used_count} / {c.usage_limit || '∞'}</td>
                  <td>
                    <button
                      className="admin-btn admin-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={async () => {
                        await paymentService.adminSaveCoupon({ is_active: !c.is_active }, c.id);
                        load();
                      }}
                    >
                      {c.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 2000, display: 'flex', justifyContent: 'flex-end' }}>
          <aside style={{ width: 'min(500px, 100%)', background: '#fff', height: '100%', padding: 22, overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <h2 style={{ margin: 0 }}>Create Coupon</h2>
              <button className="admin-icon-btn" onClick={() => setEditing(null)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div><label className="admin-label">Code *</label><input className="admin-input" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} required /></div>
              <div><label className="admin-label">Type</label><select className="admin-input" value={form.discount_type} onChange={(e) => setForm((p) => ({ ...p, discount_type: e.target.value }))}><option value="percentage">Percentage</option><option value="fixed">Fixed Amount</option></select></div>
              <div><label className="admin-label">Value *</label><input type="number" className="admin-input" value={form.discount_value} onChange={(e) => setForm((p) => ({ ...p, discount_value: e.target.value }))} required /></div>
              <div><label className="admin-label">Applicable To</label><select className="admin-input" value={form.applicable_to} onChange={(e) => setForm((p) => ({ ...p, applicable_to: e.target.value }))}><option value="both">Both</option><option value="courses">Courses</option><option value="memberships">Memberships</option></select></div>
              <div><label className="admin-label">Usage Limit (optional)</label><input type="number" className="admin-input" value={form.usage_limit} onChange={(e) => setForm((p) => ({ ...p, usage_limit: e.target.value }))} /></div>
              <div><label className="admin-label">Valid Until (optional)</label><input type="datetime-local" className="admin-input" value={form.valid_until} onChange={(e) => setForm((p) => ({ ...p, valid_until: e.target.value }))} /></div>
              <button type="submit" className="admin-btn admin-btn-primary">Save Coupon</button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
