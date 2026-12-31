import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  RefreshCcw,
  UserX,
} from 'lucide-react';
import { FORM_CATEGORIES, getCategoryMeta, getStatusMeta } from '../../data/formRegistry';
import { formManagementService } from '../../services/formManagementService';
import '../../styles/admin.css';

const CATEGORY_ROUTES = {
  university: '/admin/form-management/university',
  'corporate-training': '/admin/form-management/corporate-training',
  'hire-with-us': '/admin/form-management/hire-with-us',
  partnership: '/admin/form-management/partnership',
  other: '/admin/form-management/other',
};

export default function FormManagementOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [missingTable, setMissingTable] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    const res = await formManagementService.getOverviewStats();
    if (res.error) {
      setMissingTable(res.missingTable);
      setError(
        res.missingTable
          ? 'Centralized table form_submissions is not created yet. Run setup_form_management.sql in Supabase SQL Editor.'
          : 'Could not load Form Management analytics.'
      );
      setStats(null);
    } else {
      setMissingTable(false);
      setStats(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const counts = stats?.counts || {
    total: 0,
    newCount: 0,
    pendingReview: 0,
    contacted: 0,
    inProgress: 0,
    converted: 0,
    rejectedClosed: 0,
    unassignedCount: 0,
  };

  const maxTrend = Math.max(1, ...(stats?.trends || []).map((t) => t.count));

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Form Management Overview</h1>
          <p className="admin-page-subtitle">
            Real-time CRM metrics, submission trends, and follow-up pipeline across all website forms
          </p>
        </div>
        <div className="admin-header-actions" style={{ display: 'flex', gap: 8 }}>
          <Link to="/admin/form-management/submissions" className="admin-btn admin-btn-primary" style={{ textDecoration: 'none', width: 'auto' }}>
            View All Submissions <ArrowRight size={15} />
          </Link>
          <button className="admin-btn admin-btn-secondary" onClick={load} title="Refresh">
            <RefreshCcw size={15} />
          </button>
        </div>
      </div>

      {error && (
        <div className={`admin-alert ${missingTable ? 'warning' : 'error'}`} style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="admin-card" style={{ textAlign: 'center', padding: 48 }}>
          <Loader2 className="spinner" size={24} /> Loading Form Management analytics...
        </div>
      ) : (
        <>
          {/* 7 Required KPI Cards */}
          <div className="crm-kpi-grid">
            {[
              { label: 'Total Submissions', value: counts.total, accent: '#111827', link: '/admin/form-management/submissions' },
              { label: 'New Submissions', value: counts.newCount, accent: '#1d4ed8', link: '/admin/form-management/submissions?status=New' },
              { label: 'Pending Review', value: counts.pendingReview, accent: '#b45309', link: '/admin/form-management/submissions?status=Under%20Review' },
              { label: 'Contacted Enquiries', value: counts.contacted, accent: '#0369a1', link: '/admin/form-management/submissions?status=Contacted' },
              { label: 'In-Progress Enquiries', value: counts.inProgress, accent: '#6d28d9', link: '/admin/form-management/submissions?status=In%20Discussion' },
              { label: 'Converted Enquiries', value: counts.converted, accent: '#15803d', link: '/admin/form-management/submissions?status=Converted' },
              { label: 'Rejected / Closed', value: counts.rejectedClosed, accent: '#b91c1c', link: '/admin/form-management/submissions?status=Closed' },
            ].map((kpi) => (
              <Link to={kpi.link} key={kpi.label} className="admin-stat-card crm-kpi-card">
                <div className="admin-stat-details">
                  <div className="admin-stat-label">{kpi.label}</div>
                  <div className="admin-stat-value" style={{ color: kpi.accent }}>
                    {kpi.value}
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Trends & Category Breakdown */}
          <div className="crm-two-col">
            <div className="admin-card">
              <div className="crm-card-head">
                <h3>Submission Trends (Last 14 Days)</h3>
                <span className="crm-muted">{counts.total} total records</span>
              </div>
              <div className="crm-trend-chart">
                {(stats?.trends || []).map((t) => {
                  const pct = Math.round((t.count / maxTrend) * 100);
                  return (
                    <div key={t.date} className="crm-trend-col" title={`${t.label}: ${t.count}`}>
                      <span className="crm-trend-val">{t.count > 0 ? t.count : ''}</span>
                      <div className="crm-trend-bar-wrap">
                        <div
                          className="crm-trend-bar"
                          style={{ height: `${Math.max(t.count > 0 ? 12 : 4, pct)}%` }}
                        />
                      </div>
                      <span className="crm-trend-lbl">{t.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="admin-card">
              <div className="crm-card-head">
                <h3>Enquiries by Category</h3>
                <span className="crm-muted">5 categories</span>
              </div>
              <div className="crm-cat-list">
                {['university', 'corporate-training', 'hire-with-us', 'partnership', 'other'].map(
                  (key) => {
                    const meta = FORM_CATEGORIES[key];
                    const count = stats?.byCategory?.[key] || 0;
                    const pct = counts.total > 0 ? Math.round((count / counts.total) * 100) : 0;
                    return (
                      <Link key={key} to={CATEGORY_ROUTES[key]} className="crm-cat-item">
                        <div className="crm-cat-top">
                          <span>{meta.label}</span>
                          <strong>
                            {count} <small>({pct}%)</small>
                          </strong>
                        </div>
                        <div className="crm-cat-track">
                          <div
                            className="crm-cat-fill"
                            style={{ width: `${pct}%`, backgroundColor: meta.color }}
                          />
                        </div>
                      </Link>
                    );
                  }
                )}
              </div>
            </div>
          </div>

          {/* Recent, Unassigned & Upcoming Follow-ups */}
          <div className="crm-three-col">
            {/* Recent Submissions */}
            <div className="admin-card">
              <div className="crm-card-head">
                <h3>
                  <Inbox size={16} /> Recent Submissions
                </h3>
                <Link to="/admin/form-management/submissions" className="crm-text-link">
                  View all
                </Link>
              </div>
              {(stats?.recent || []).length === 0 ? (
                <p className="crm-empty">No submissions yet.</p>
              ) : (
                <div className="crm-mini-list">
                  {stats.recent.map((r) => {
                    const cat = getCategoryMeta(r.form_category);
                    const st = getStatusMeta(r.status);
                    return (
                      <Link
                        key={r.id}
                        to={`/admin/form-management/submissions?id=${r.id}`}
                        className="crm-mini-item"
                      >
                        <div>
                          <strong>{r.submitter_name}</strong>
                          <small>
                            {r.organization || cat.shortLabel} ·{' '}
                            {new Date(r.created_at).toLocaleDateString()}
                          </small>
                        </div>
                        <span className="crm-mini-badge" style={{ background: st.bg, color: st.color }}>
                          {r.status}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Unassigned Submissions */}
            <div className="admin-card">
              <div className="crm-card-head">
                <h3>
                  <UserX size={16} /> Unassigned ({counts.unassignedCount})
                </h3>
                <Link
                  to="/admin/form-management/submissions?assigned=unassigned"
                  className="crm-text-link"
                >
                  Assign now
                </Link>
              </div>
              {(stats?.unassigned || []).length === 0 ? (
                <p className="crm-empty">
                  <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  All submissions are assigned.
                </p>
              ) : (
                <div className="crm-mini-list">
                  {stats.unassigned.map((r) => {
                    const cat = getCategoryMeta(r.form_category);
                    return (
                      <Link
                        key={r.id}
                        to={`/admin/form-management/submissions?id=${r.id}`}
                        className="crm-mini-item"
                      >
                        <div>
                          <strong>{r.submitter_name}</strong>
                          <small>{r.organization || r.email}</small>
                        </div>
                        <span
                          className="crm-mini-badge"
                          style={{ background: cat.bg, color: cat.color }}
                        >
                          {cat.shortLabel}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Upcoming Follow-ups */}
            <div className="admin-card">
              <div className="crm-card-head">
                <h3>
                  <CalendarClock size={16} /> Upcoming Follow-ups
                </h3>
                <Clock size={15} color="#6b7280" />
              </div>
              {(stats?.upcomingFollowUps || []).length === 0 ? (
                <p className="crm-empty">No pending follow-ups scheduled.</p>
              ) : (
                <div className="crm-mini-list">
                  {stats.upcomingFollowUps.map((r) => {
                    const overdue = new Date(r.next_follow_up_at) < new Date();
                    return (
                      <Link
                        key={r.id}
                        to={`/admin/form-management/submissions?id=${r.id}`}
                        className="crm-mini-item"
                      >
                        <div>
                          <strong>{r.submitter_name}</strong>
                          <small>{r.assigned_admin_name || 'Unassigned'}</small>
                        </div>
                        <span
                          className="crm-mini-badge"
                          style={{
                            background: overdue ? '#fee2e2' : '#ecfdf5',
                            color: overdue ? '#b91c1c' : '#047857',
                          }}
                        >
                          {new Date(r.next_follow_up_at).toLocaleDateString()}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <style>{`
        .crm-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:14px;margin-bottom:20px}
        .crm-kpi-card{text-decoration:none;transition:transform .15s,box-shadow .15s}
        .crm-kpi-card:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(0,0,0,0.06)}
        .crm-two-col{display:grid;grid-template-columns:1.35fr 1fr;gap:18px;margin-bottom:20px}
        .crm-three-col{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
        .crm-card-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
        .crm-card-head h3{margin:0;font-size:15px;display:flex;align-items:center;gap:7px}
        .crm-muted{font-size:12px;color:#6b7280}
        .crm-text-link{font-size:12px;font-weight:600;color:#e6235b;text-decoration:none}
        .crm-trend-chart{display:grid;grid-template-columns:repeat(14,1fr);gap:6px;align-items:end;height:180px;padding-top:16px}
        .crm-trend-col{display:flex;flex-direction:column;align-items:center;height:100%;gap:4px}
        .crm-trend-val{font-size:10px;color:#4b5563;height:14px}
        .crm-trend-bar-wrap{flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center}
        .crm-trend-bar{width:100%;max-width:22px;background:#e6235b;border-radius:4px 4px 0 0;transition:height .2s}
        .crm-trend-lbl{font-size:9px;color:#6b7280;white-space:nowrap;transform:rotate(-35deg);margin-top:4px}
        .crm-cat-list{display:flex;flex-direction:column;gap:12px}
        .crm-cat-item{text-decoration:none;color:inherit;display:block}
        .crm-cat-top{display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px}
        .crm-cat-top small{color:#6b7280;font-weight:400}
        .crm-cat-track{height:8px;background:#f1f5f9;border-radius:999px;overflow:hidden}
        .crm-cat-fill{height:100%;border-radius:999px}
        .crm-mini-list{display:flex;flex-direction:column;gap:8px}
        .crm-mini-item{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 10px;border:1px solid #f1f5f9;border-radius:8px;text-decoration:none;color:inherit}
        .crm-mini-item:hover{background:#f8fafc}
        .crm-mini-item strong{display:block;font-size:13px}
        .crm-mini-item small{display:block;font-size:11px;color:#6b7280}
        .crm-mini-badge{font-size:11px;font-weight:600;padding:3px 8px;border-radius:999px;white-space:nowrap}
        .crm-empty{font-size:13px;color:#6b7280;margin:8px 0}
        @media(max-width:1024px){.crm-two-col,.crm-three-col{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
