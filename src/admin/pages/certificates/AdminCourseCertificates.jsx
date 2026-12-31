import { useEffect, useState } from 'react';
import { Award, Ban, Download, FileText, History, Loader2, Plus, RefreshCcw, X } from 'lucide-react';
import { phase4Service } from '../../../services/phase4Service';
import '../../styles/admin.css';

export default function AdminCourseCertificates() {
  const [tab, setTab] = useState('issued'); // 'issued' | 'awaiting' | 'templates'
  const [stats, setStats] = useState({ total: 0, valid: 0, revoked: 0, thisMonth: 0, awaitingCount: 0 });
  const [certificates, setCertificates] = useState([]);
  const [awaiting, setAwaiting] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [auditLogs, setAuditLogs] = useState(null);
  const [tplForm, setTplForm] = useState({
    id: null,
    name: '',
    heading: 'Certificate of Completion',
    description: 'has successfully fulfilled all curriculum and assessment requirements for',
    issuer_name: 'LearnDepth Academy',
    issuer_designation: 'Authorized Signatory · LearnDepth Academy',
    is_default: true,
  });

  const load = async () => {
    setLoading(true);
    setError('');
    const [ovRes, tplRes] = await Promise.all([
      phase4Service.adminGetCertificateOverview(),
      phase4Service.adminGetTemplates(),
    ]);
    if (ovRes.error) {
      setError('Could not load certificate overview. Ensure setup_phase4_certification_projects.sql has been run.');
    }
    setStats(ovRes.stats);
    setCertificates(ovRes.certificates || []);
    setAwaiting(ovRes.awaiting || []);
    setTemplates(tplRes.data || []);
    if (tplRes.data?.[0]) {
      setTplForm(tplRes.data[0]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleIssue = async (row) => {
    const { error: err } = await phase4Service.issueCourseCertificate(row.course_id, row.user_id);
    if (err) {
      setError(err.message || 'Could not issue certificate.');
      return;
    }
    load();
  };

  const handleRevoke = async (cert) => {
    const reason = window.prompt(`Enter revocation reason for ${cert.certificate_number}:`);
    if (!reason || !reason.trim()) return;
    const { error: err } = await phase4Service.adminRevokeCertificate(cert.id, reason.trim());
    if (err) {
      setError(err.message || 'Could not revoke certificate.');
      return;
    }
    load();
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    const { error: err } = await phase4Service.adminSaveTemplate(
      {
        name: tplForm.name || 'LearnDepth Standard',
        heading: tplForm.heading,
        description: tplForm.description,
        issuer_name: tplForm.issuer_name,
        issuer_designation: tplForm.issuer_designation,
        is_default: Boolean(tplForm.is_default),
      },
      tplForm.id
    );
    if (err) setError(err.message);
    else load();
  };

  const filteredCerts = certificates.filter((c) => {
    if (statusFilter && c.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        (c.certificate_number || '').toLowerCase().includes(q) ||
        (c.recipient_name || '').toLowerCase().includes(q) ||
        (c.certificate_title || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Course Certificates & Templates</h1>
          <p className="admin-page-subtitle">
            Automated course certificates, eligible student issuance, revocation, and template settings
          </p>
        </div>
        <button className="admin-btn admin-btn-secondary" onClick={load}>
          <RefreshCcw size={15} />
        </button>
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 16 }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
        {[
          ['Total Issued', stats.total],
          ['Issued This Month', stats.thisMonth],
          ['Awaiting Issuance', stats.awaitingCount],
          ['Revoked', stats.revoked],
        ].map(([label, val]) => (
          <div className="admin-stat-card" key={label}>
            <div className="admin-stat-details">
              <div className="admin-stat-label">{label}</div>
              <div className="admin-stat-value">{val}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button className={`admin-btn ${tab === 'issued' ? 'admin-btn-primary' : 'admin-btn-secondary'}`} style={{ width: 'auto' }} onClick={() => setTab('issued')}>
          <Award size={15} /> Issued ({certificates.length})
        </button>
        <button className={`admin-btn ${tab === 'awaiting' ? 'admin-btn-primary' : 'admin-btn-secondary'}`} style={{ width: 'auto' }} onClick={() => setTab('awaiting')}>
          Eligible Awaiting ({awaiting.length})
        </button>
        <button className={`admin-btn ${tab === 'templates' ? 'admin-btn-primary' : 'admin-btn-secondary'}`} style={{ width: 'auto' }} onClick={() => setTab('templates')}>
          <FileText size={15} /> Templates ({templates.length})
        </button>
      </div>

      {tab === 'issued' && (
        <div className="admin-card">
          <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <input
              className="admin-input"
              style={{ maxWidth: 280 }}
              placeholder="Search ID, student, or course..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="admin-input" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="valid">Valid</option>
              <option value="revoked">Revoked</option>
            </select>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Certificate ID</th>
                <th>Student</th>
                <th>Course / Title</th>
                <th>Issued Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32 }}><Loader2 className="spinner" size={18} /></td></tr>
              ) : filteredCerts.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>No certificates found.</td></tr>
              ) : (
                filteredCerts.map((c) => (
                  <tr key={c.id}>
                    <td><code>{c.certificate_number}</code></td>
                    <td><strong>{c.recipient_name}</strong></td>
                    <td>{c.certificate_title}</td>
                    <td>{new Date(c.issued_date).toLocaleDateString()}</td>
                    <td>
                      <span style={{ padding: '3px 9px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: c.status === 'valid' ? '#dcfce7' : '#fee2e2', color: c.status === 'valid' ? '#15803d' : '#b91c1c' }}>
                        {c.status}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: 8 }}>
                      <button className="admin-action-btn" title="Download PDF" onClick={() => phase4Service.downloadCertificatePdf(c)}>
                        <Download size={15} />
                      </button>
                      <button
                        className="admin-action-btn"
                        title="Audit history"
                        onClick={async () => {
                          const { data } = await phase4Service.adminGetAuditLogs(c.id);
                          setAuditLogs({ cert: c, logs: data || [] });
                        }}
                      >
                        <History size={15} />
                      </button>
                      {c.status === 'valid' && (
                        <button className="admin-action-btn" title="Revoke certificate" onClick={() => handleRevoke(c)}>
                          <Ban size={15} color="#dc2626" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'awaiting' && (
        <div className="admin-card">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Course</th>
                <th>Eligible Since</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {awaiting.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>No eligible students awaiting issuance.</td></tr>
              ) : (
                awaiting.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.student?.full_name || 'Student'}</strong>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{row.student?.email}</div>
                    </td>
                    <td>{row.course_title}</td>
                    <td>{row.certificate_eligible_at ? new Date(row.certificate_eligible_at).toLocaleString() : '—'}</td>
                    <td>
                      <button className="admin-btn admin-btn-primary" style={{ width: 'auto' }} onClick={() => handleIssue(row)}>
                        <Plus size={14} /> Issue Certificate
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'templates' && (
        <form onSubmit={handleSaveTemplate} className="admin-card" style={{ maxWidth: 640 }}>
          <h3 style={{ marginTop: 0 }}>Certificate Template Configuration</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="admin-label">Template Name</label>
              <input className="admin-input" value={tplForm.name} onChange={(e) => setTplForm((p) => ({ ...p, name: e.target.value }))} required />
            </div>
            <div>
              <label className="admin-label">Certificate Heading</label>
              <input className="admin-input" value={tplForm.heading} onChange={(e) => setTplForm((p) => ({ ...p, heading: e.target.value }))} required />
            </div>
            <div>
              <label className="admin-label">Description Line</label>
              <input className="admin-input" value={tplForm.description} onChange={(e) => setTplForm((p) => ({ ...p, description: e.target.value }))} required />
            </div>
            <div>
              <label className="admin-label">Issuer Display Name</label>
              <input className="admin-input" value={tplForm.issuer_name} onChange={(e) => setTplForm((p) => ({ ...p, issuer_name: e.target.value }))} required />
            </div>
            <div>
              <label className="admin-label">Issuer Designation</label>
              <input className="admin-input" value={tplForm.issuer_designation} onChange={(e) => setTplForm((p) => ({ ...p, issuer_designation: e.target.value }))} required />
            </div>
            <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto' }}>Save Template</button>
          </div>
        </form>
      )}

      {auditLogs && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 2000, display: 'flex', justifyContent: 'flex-end' }}>
          <aside style={{ width: 'min(440px, 100%)', background: '#fff', height: '100%', padding: 22, overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Audit Log · {auditLogs.cert.certificate_number}</h3>
              <button className="admin-icon-btn" onClick={() => setAuditLogs(null)}><X size={18} /></button>
            </div>
            {auditLogs.logs.map((l) => (
              <div key={l.id} style={{ padding: 10, border: '1px solid #e5e7eb', borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
                <strong style={{ textTransform: 'uppercase' }}>{l.action}</strong>
                {l.reason && <div>Reason: {l.reason}</div>}
                <div style={{ fontSize: 11, color: '#6b7280' }}>{new Date(l.created_at).toLocaleString()}</div>
              </div>
            ))}
          </aside>
        </div>
      )}
    </div>
  );
}
