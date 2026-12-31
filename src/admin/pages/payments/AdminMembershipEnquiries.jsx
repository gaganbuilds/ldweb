import { useEffect, useState } from 'react';
import { Clock, Eye, Loader2, RefreshCcw, Save, Search, X } from 'lucide-react';
import {
  ENQUIRY_STATUSES,
  ENQUIRY_STATUS_META,
  membershipService,
} from '../../../services/membershipService';
import { formManagementService } from '../../services/formManagementService';
import '../../styles/admin.css';

export default function AdminMembershipEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [plans, setPlans] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [planId, setPlanId] = useState('');
  const [status, setStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [editStatus, setEditStatus] = useState('new');
  const [editNotes, setEditNotes] = useState('');
  const [editAssignedTo, setEditAssignedTo] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    const [enqRes, planRes, adminRes] = await Promise.all([
      membershipService.adminGetEnquiries({ search, planId, status, fromDate, toDate }),
      membershipService.adminGetPlans(),
      formManagementService.getAdminUsers(),
    ]);
    if (enqRes.error) {
      setError('Could not load membership enquiries. Ensure setup_phase5_membership_enquiries.sql has been executed.');
    }
    setEnquiries(enqRes.data || []);
    setPlans(planRes.data || []);
    setAdminUsers(adminRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [planId, status, fromDate, toDate]);

  const openDetail = async (enq) => {
    setSelected(enq);
    setEditStatus(enq.status);
    setEditNotes(enq.admin_notes || '');
    setEditAssignedTo(enq.assigned_to || '');
    setStatusNote('');
    const { data } = await membershipService.adminGetEnquiryHistory(enq.id);
    setHistory(data || []);
  };

  const handleSaveUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    const targetAdmin = adminUsers.find((a) => a.id === editAssignedTo);
    const { data, error: upErr } = await membershipService.adminUpdateEnquiry({
      enquiryId: selected.id,
      status: editStatus,
      adminNotes: editNotes,
      assignedTo: editAssignedTo || null,
      assignedToName: targetAdmin ? targetAdmin.full_name || targetAdmin.email : null,
      note: statusNote,
    });
    setSaving(false);
    if (upErr) {
      setError(upErr.message || 'Could not update enquiry.');
      return;
    }
    setSelected(data);
    setStatusNote('');
    const { data: histData } = await membershipService.adminGetEnquiryHistory(selected.id);
    setHistory(histData || []);
    load();
  };

  const summary = {
    total: enquiries.length,
    newCount: enquiries.filter((e) => e.status === 'new').length,
    reviewing: enquiries.filter((e) => e.status === 'reviewing').length,
    contacted: enquiries.filter((e) => e.status === 'contacted').length,
    interested: enquiries.filter((e) => e.status === 'interested').length,
    converted: enquiries.filter((e) => e.status === 'converted').length,
    closed: enquiries.filter((e) => ['closed', 'not_interested'].includes(e.status)).length,
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Membership Enquiries</h1>
          <p className="admin-page-subtitle">
            Track student plan enquiries, assign counsellors, add private notes, and update status
          </p>
        </div>
        <button className="admin-btn admin-btn-secondary" onClick={load}>
          <RefreshCcw size={15} />
        </button>
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 16 }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 12, marginBottom: 20 }}>
        {[
          ['Total Enquiries', summary.total],
          ['New', summary.newCount],
          ['Reviewing', summary.reviewing],
          ['Contacted', summary.contacted],
          ['Interested', summary.interested],
          ['Converted', summary.converted],
          ['Closed', summary.closed],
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16, alignItems: 'flex-end' }}
        >
          <div style={{ flex: 1.4, minWidth: 210, position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#9ca3af' }} />
            <input
              className="admin-input"
              style={{ paddingLeft: 32 }}
              placeholder="Search ref, name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="admin-input" style={{ width: 170 }} value={planId} onChange={(e) => setPlanId(e.target.value)}>
            <option value="">All Plans</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <select className="admin-input" style={{ width: 155 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>{ENQUIRY_STATUS_META[s]?.label || s}</option>
            ))}
          </select>

          <input type="date" className="admin-input" style={{ width: 145 }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <input type="date" className="admin-input" style={{ width: 145 }} value={toDate} onChange={(e) => setToDate(e.target.value)} />

          <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto' }}>
            Search
          </button>
        </form>

        <div className="admin-table-container" style={{ overflowX: 'auto' }}>
          <table className="admin-table" style={{ minWidth: 940 }}>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Student</th>
                <th>Plan</th>
                <th>Billing</th>
                <th>Status</th>
                <th>Assigned</th>
                <th>Submitted</th>
                <th>View</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32 }}><Loader2 className="spinner" size={18} /></td></tr>
              ) : enquiries.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>No membership enquiries found.</td></tr>
              ) : (
                enquiries.map((enq) => {
                  const st = ENQUIRY_STATUS_META[enq.status] || ENQUIRY_STATUS_META.new;
                  return (
                    <tr key={enq.id} onClick={() => openDetail(enq)} style={{ cursor: 'pointer' }}>
                      <td><code>{enq.enquiry_ref}</code></td>
                      <td>
                        <strong>{enq.full_name}</strong>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{enq.email} · {enq.phone}</div>
                      </td>
                      <td>
                        <strong>{enq.plan_name_snapshot}</strong>
                        {enq.plan_price_snapshot !== null && (
                          <div style={{ fontSize: 11, color: '#6b7280' }}>
                            {enq.plan_currency_snapshot} {enq.plan_price_snapshot}
                          </div>
                        )}
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>{enq.billing_preference}</td>
                      <td>
                        <span style={{ padding: '3px 9px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: st.bg, color: st.color }}>
                          {st.label}
                        </span>
                      </td>
                      <td>{enq.assigned_to_name || <span style={{ color: '#9ca3af' }}>Unassigned</span>}</td>
                      <td>{new Date(enq.created_at).toLocaleDateString()}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button className="admin-action-btn" onClick={() => openDetail(enq)}><Eye size={16} /></button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 2000, display: 'flex', justifyContent: 'flex-end' }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <aside style={{ width: 'min(620px, 100%)', background: '#f8fafc', height: '100%', overflowY: 'auto', padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <code style={{ fontSize: 12, fontWeight: 700 }}>{selected.enquiry_ref}</code>
                <h2 style={{ margin: '4px 0 0' }}>{selected.full_name}</h2>
              </div>
              <button className="admin-icon-btn" onClick={() => setSelected(null)}><X size={20} /></button>
            </div>

            <div className="admin-card" style={{ marginBottom: 14, fontSize: 13, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div><strong>Email:</strong> {selected.email}</div>
              <div><strong>Phone:</strong> {selected.phone}</div>
              <div><strong>College / Company:</strong> {selected.college_or_company || '—'}</div>
              <div><strong>Plan:</strong> {selected.plan_name_snapshot} ({selected.billing_preference})</div>
              <div><strong>Price Snapshot:</strong> {selected.plan_currency_snapshot} {selected.plan_price_snapshot ?? '—'}</div>
              <div><strong>Submitted:</strong> {new Date(selected.created_at).toLocaleString()}</div>
              {selected.contacted_at && <div><strong>Contacted:</strong> {new Date(selected.contacted_at).toLocaleString()}</div>}
              {selected.resolved_at && <div><strong>Resolved:</strong> {new Date(selected.resolved_at).toLocaleString()}</div>}
              {selected.message && (
                <div style={{ gridColumn: '1 / -1', marginTop: 6 }}>
                  <strong>Student Message:</strong>
                  <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{selected.message}</p>
                </div>
              )}
            </div>

            <form onSubmit={handleSaveUpdate} className="admin-card" style={{ marginBottom: 14 }}>
              <h3 style={{ marginTop: 0 }}>Workflow & Internal Notes</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="admin-label">Status</label>
                  <select className="admin-input" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                    {ENQUIRY_STATUSES.map((s) => (
                      <option key={s} value={s}>{ENQUIRY_STATUS_META[s]?.label || s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="admin-label">Assign Administrator</label>
                  <select className="admin-input" value={editAssignedTo} onChange={(e) => setEditAssignedTo(e.target.value)}>
                    <option value="">Unassigned</option>
                    {adminUsers.map((a) => (
                      <option key={a.id} value={a.id}>{a.full_name || a.email}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <label className="admin-label">Status Change Note (optional)</label>
                <input className="admin-input" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} placeholder="e.g., Called student, shared fee structure..." />
              </div>
              <div style={{ marginTop: 10 }}>
                <label className="admin-label">Private Admin Notes</label>
                <textarea rows={4} className="admin-input" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} placeholder="Internal notes (never visible to students)..." />
              </div>
              <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto', marginTop: 12 }} disabled={saving}>
                <Save size={15} /> {saving ? 'Saving...' : 'Save Update'}
              </button>
            </form>

            <div className="admin-card">
              <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={15} /> Status History
              </h3>
              {history.length === 0 ? (
                <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>No status changes recorded yet.</p>
              ) : (
                history.map((h) => (
                  <div key={h.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
                    <strong>{h.previous_status ? `${h.previous_status} → ${h.new_status}` : h.new_status}</strong>
                    {h.note && <div style={{ color: '#374151', marginTop: 2 }}>{h.note}</div>}
                    <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                      {h.changed_by_name || 'System'} · {new Date(h.created_at).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
