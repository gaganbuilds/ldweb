import { useEffect, useState } from 'react';
import { Edit, Loader2, Plus, RefreshCcw, X } from 'lucide-react';
import { membershipService } from '../../../services/membershipService';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import '../../styles/admin.css';

const toSlug = (t) =>
  String(t || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');

export default function AdminMembershipPlans() {
  const [plans, setPlans] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    slug: '',
    short_description: '',
    description: '',
    monthly_price: 0,
    yearly_price: 0,
    original_price: '',
    currency: 'INR',
    course_access_type: 'all_eligible_courses',
    benefits_text: '',
    is_active: true,
    show_on_pricing_page: true,
    is_featured: false,
    display_order: 0,
  });

  const load = async () => {
    setLoading(true);
    const [pRes, cRes] = await Promise.all([
      membershipService.adminGetPlans(),
      courseMarketplaceService.adminGetCourses(),
    ]);
    if (pRes.error) setError('Could not load membership plans. Run setup_phase5_memberships_payments.sql first.');
    setPlans(pRes.data || []);
    setCourses(cRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openEditor = (plan = null) => {
    if (!plan) {
      setEditing({ isNew: true });
      setSelectedCourses([]);
      setForm({
        name: '',
        slug: '',
        short_description: '',
        description: '',
        monthly_price: 0,
        yearly_price: 0,
        original_price: '',
        currency: 'INR',
        course_access_type: 'all_eligible_courses',
        benefits_text: '',
        is_active: true,
        show_on_pricing_page: true,
        is_featured: false,
        display_order: plans.length + 1,
      });
      return;
    }
    setEditing(plan);
    setSelectedCourses((plan.plan_courses || []).map((pc) => pc.course_id));
    setForm({
      name: plan.name || '',
      slug: plan.slug || '',
      short_description: plan.short_description || '',
      description: plan.description || '',
      monthly_price: plan.monthly_price ?? plan.price ?? 0,
      yearly_price: plan.yearly_price ?? plan.price ?? 0,
      original_price: plan.original_price ?? '',
      currency: plan.currency || 'INR',
      course_access_type: plan.course_access_type || 'all_eligible_courses',
      benefits_text: Array.isArray(plan.benefits) ? plan.benefits.join('\n') : '',
      is_active: Boolean(plan.is_active),
      show_on_pricing_page: plan.show_on_pricing_page !== false,
      is_featured: Boolean(plan.is_featured),
      display_order: plan.display_order ?? 0,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      name: form.name.trim(),
      slug: toSlug(form.slug || form.name),
      short_description: form.short_description.trim(),
      description: form.description.trim(),
      price: Number(form.monthly_price || 0),
      monthly_price: Number(form.monthly_price || 0),
      yearly_price: Number(form.yearly_price || 0),
      original_price: form.original_price !== '' ? Number(form.original_price) : null,
      currency: form.currency || 'INR',
      billing_interval: 'monthly',
      course_access_type: form.course_access_type,
      benefits: form.benefits_text.split('\n').map((s) => s.trim()).filter(Boolean),
      is_active: Boolean(form.is_active),
      show_on_pricing_page: Boolean(form.show_on_pricing_page),
      is_featured: Boolean(form.is_featured),
      display_order: Number(form.display_order || 0),
    };

    const { error: saveErr } = await membershipService.adminSavePlan(
      payload,
      selectedCourses,
      editing?.isNew ? null : editing.id
    );
    if (saveErr) {
      setError(saveErr.message);
      return;
    }
    setEditing(null);
    load();
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Membership Plans</h1>
          <p className="admin-page-subtitle">Configure pricing tiers, Razorpay Plan IDs, benefits, and course access</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="admin-btn admin-btn-primary" style={{ width: 'auto' }} onClick={() => openEditor(null)}>
            <Plus size={15} /> Create Plan
          </button>
          <button className="admin-btn admin-btn-secondary" onClick={load}><RefreshCcw size={15} /></button>
        </div>
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="admin-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Plan</th>
              <th>Monthly</th>
              <th>Yearly</th>
              <th>Course Access</th>
              <th>Pricing Page</th>
              <th>Status</th>
              <th>Edit</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32 }}><Loader2 className="spinner" size={18} /></td></tr>
            ) : plans.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>No plans created yet.</td></tr>
            ) : (
              plans.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong><div style={{ fontSize: 11, color: '#6b7280' }}>/{p.slug}</div></td>
                  <td>{Number(p.monthly_price ?? p.price) === 0 ? 'Free' : `${p.currency} ${p.monthly_price ?? p.price}`}</td>
                  <td>{Number(p.yearly_price ?? p.price) === 0 ? 'Free' : `${p.currency} ${p.yearly_price ?? p.price}`}</td>
                  <td>{p.course_access_type === 'all_eligible_courses' ? 'All Eligible' : 'Selected Courses'}</td>
                  <td>{p.show_on_pricing_page !== false ? 'Visible' : 'Hidden'}</td>
                  <td>{p.is_active ? 'Active' : 'Inactive'}</td>
                  <td><button className="admin-action-btn" onClick={() => openEditor(p)}><Edit size={15} /></button></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 2000, display: 'flex', justifyContent: 'flex-end' }}>
          <aside style={{ width: 'min(640px, 100%)', background: '#f8fafc', height: '100%', overflowY: 'auto', padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0 }}>{editing.isNew ? 'Create Plan' : 'Edit Plan'}</h2>
              <button className="admin-icon-btn" onClick={() => setEditing(null)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="admin-card">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label className="admin-label">Plan Name *</label><input className="admin-input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value, slug: editing.isNew ? toSlug(e.target.value) : p.slug }))} required /></div>
                <div><label className="admin-label">Slug *</label><input className="admin-input" value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} required /></div>
                <div><label className="admin-label">Monthly Price (Indicative)</label><input type="number" className="admin-input" value={form.monthly_price} onChange={(e) => setForm((p) => ({ ...p, monthly_price: e.target.value }))} required /></div>
                <div><label className="admin-label">Yearly Price (Indicative)</label><input type="number" className="admin-input" value={form.yearly_price} onChange={(e) => setForm((p) => ({ ...p, yearly_price: e.target.value }))} required /></div>
                <div><label className="admin-label">Course Access</label><select className="admin-input" value={form.course_access_type} onChange={(e) => setForm((p) => ({ ...p, course_access_type: e.target.value }))}><option value="all_eligible_courses">All Eligible Courses</option><option value="selected_courses">Selected Courses</option></select></div>
                <div><label className="admin-label">Display Order</label><input type="number" className="admin-input" value={form.display_order} onChange={(e) => setForm((p) => ({ ...p, display_order: e.target.value }))} /></div>
              </div>
              <div style={{ marginTop: 10 }}><label className="admin-label">Short Description</label><input className="admin-input" value={form.short_description} onChange={(e) => setForm((p) => ({ ...p, short_description: e.target.value }))} /></div>
              <div style={{ marginTop: 10 }}><label className="admin-label">Benefits (one per line)</label><textarea rows={4} className="admin-input" value={form.benefits_text} onChange={(e) => setForm((p) => ({ ...p, benefits_text: e.target.value }))} /></div>

              {form.course_access_type === 'selected_courses' && (
                <div style={{ marginTop: 12 }}>
                  <label className="admin-label">Included Courses</label>
                  <div style={{ maxHeight: 160, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 8, padding: 8, background: '#fff' }}>
                    {courses.map((c) => (
                      <label key={c.id} style={{ display: 'flex', gap: 8, fontSize: 13, marginBottom: 4 }}>
                        <input
                          type="checkbox"
                          checked={selectedCourses.includes(c.id)}
                          onChange={(e) =>
                            setSelectedCourses((prev) =>
                              e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                            )
                          }
                        />
                        <span>{c.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: 13 }}>
                <label><input type="checkbox" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} /> Active</label>
                <label><input type="checkbox" checked={form.show_on_pricing_page} onChange={(e) => setForm((p) => ({ ...p, show_on_pricing_page: e.target.checked }))} /> Show on Pricing Page</label>
                <label><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))} /> Featured</label>
              </div>
              <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto', marginTop: 14 }}>Save Plan</button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
