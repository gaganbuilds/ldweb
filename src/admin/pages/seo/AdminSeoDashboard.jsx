import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  FileSearch,
  Globe,
  KeyRound,
  Loader2,
  RefreshCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { seoService } from '../../../services/seoService';
import '../../styles/admin.css';

export default function AdminSeoDashboard() {
  const [loading, setLoading] = useState(true);
  const [audit, setAudit] = useState(null);
  const [gscRows, setGscRows] = useState([]);

  const load = async () => {
    setLoading(true);
    const [auditRes, gscRes] = await Promise.all([
      seoService.runLocalSeoAudit(),
      seoService.getGscReports(200),
    ]);
    setAudit(auditRes);
    setGscRows(gscRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const gscTotals = gscRows.reduce(
    (acc, r) => {
      acc.clicks += Number(r.clicks || 0);
      acc.impressions += Number(r.impressions || 0);
      acc.posSum += Number(r.position || 0);
      return acc;
    },
    { clicks: 0, impressions: 0, posSum: 0 }
  );
  const avgCtr =
    gscTotals.impressions > 0
      ? ((gscTotals.clicks / gscTotals.impressions) * 100).toFixed(2)
      : null;
  const avgPos =
    gscRows.length > 0 ? (gscTotals.posSum / gscRows.length).toFixed(1) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title" style={{ margin: '0 0 4px' }}>SEO &amp; Organic Growth Dashboard</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>
            Technical SEO audit, sitemap coverage, keyword mapping, and Search Console reporting for <code>learndepthacademy.com</code>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={load} disabled={loading}>
            {loading ? <Loader2 size={14} className="admin-spinner" /> : <RefreshCcw size={14} />}
            <span>Refresh Audit</span>
          </button>
          <Link to="/admin/seo/pages" className="admin-btn admin-btn-primary" style={{ textDecoration: 'none' }}>
            <Globe size={14} /> Manage Pages
          </Link>
        </div>
      </div>

      {audit?.missingTables && (
        <div className="admin-alert error">
          SEO tables (<code>seo_pages</code>, <code>seo_keywords</code>, <code>seo_gsc_reports</code>) are not created yet. Run <code>setup_seo_engine.sql</code> in Supabase SQL Editor.
        </div>
      )}

      {/* Data Provenance Legend */}
      <div className="admin-card" style={{ padding: '12px 16px', display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12.5, alignItems: 'center' }}>
        <strong>Data Sources:</strong>
        <span style={{ padding: '3px 9px', borderRadius: 999, background: '#ecfdf5', color: '#046848', fontWeight: 600 }}>
          Locally Calculated Technical Audit
        </span>
        <span style={{ padding: '3px 9px', borderRadius: 999, background: gscRows.length > 0 ? '#eff6ff' : '#f1f5f9', color: gscRows.length > 0 ? '#1d4ed8' : '#64748b', fontWeight: 600 }}>
          {gscRows.length > 0 ? `Imported Search Console Data (${gscRows.length} rows)` : 'Search Console: Not Imported / Live API Not Connected'}
        </span>
      </div>

      {loading || !audit ? (
        <div className="admin-card" style={{ padding: 48, textAlign: 'center' }}>
          <Loader2 size={24} className="admin-spinner" />
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
            <div className="admin-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Sitemap-Eligible URLs</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#05192d', marginTop: 4 }}>{audit.stats.sitemapEligibleUrls}</div>
              <div style={{ fontSize: 11.5, color: '#046848', marginTop: 2 }}>Locally Calculated</div>
            </div>

            <div className="admin-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>SEO Validation Issues</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: audit.stats.errorCount > 0 ? '#dc2626' : '#046848', marginTop: 4 }}>
                {audit.stats.errorCount} / {audit.stats.warningCount}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>Errors / Warnings (Local Audit)</div>
            </div>

            <div className="admin-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Mapped Keywords</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#05192d', marginTop: 4 }}>{audit.stats.mappedKeywords}</div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                <Link to="/admin/seo/keywords" style={{ color: '#046848', textDecoration: 'none', fontWeight: 600 }}>Open Keyword Map →</Link>
              </div>
            </div>

            <div className="admin-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>GSC Impressions / Clicks</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#05192d', marginTop: 4 }}>
                {gscRows.length > 0 ? `${gscTotals.impressions.toLocaleString()} / ${gscTotals.clicks.toLocaleString()}` : 'Unavailable'}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                {gscRows.length > 0 ? `CTR ${avgCtr}% · Avg Pos ${avgPos}` : (
                  <Link to="/admin/seo/search-console" style={{ color: '#046848', textDecoration: 'none', fontWeight: 600 }}>Import GSC Data →</Link>
                )}
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <Link to="/admin/seo/pages" className="admin-card" style={{ padding: 16, textDecoration: 'none', color: 'inherit', display: 'flex', gap: 12, alignItems: 'center' }}>
              <FileSearch size={20} color="#046848" />
              <div>
                <strong style={{ display: 'block', fontSize: 14 }}>SEO Page Manager</strong>
                <span style={{ fontSize: 12, color: '#64748b' }}>Edit titles, descriptions, canonicals &amp; robots</span>
              </div>
            </Link>
            <Link to="/admin/seo/keywords" className="admin-card" style={{ padding: 16, textDecoration: 'none', color: 'inherit', display: 'flex', gap: 12, alignItems: 'center' }}>
              <KeyRound size={20} color="#046848" />
              <div>
                <strong style={{ display: 'block', fontSize: 14 }}>Keyword Mapping</strong>
                <span style={{ fontSize: 12, color: '#64748b' }}>Topic clusters &amp; search intent mapping</span>
              </div>
            </Link>
            <Link to="/admin/seo/search-console" className="admin-card" style={{ padding: 16, textDecoration: 'none', color: 'inherit', display: 'flex', gap: 12, alignItems: 'center' }}>
              <BarChart3 size={20} color="#046848" />
              <div>
                <strong style={{ display: 'block', fontSize: 14 }}>Google Search Console</strong>
                <span style={{ fontSize: 12, color: '#64748b' }}>Import reports &amp; configure OAuth/property</span>
              </div>
            </Link>
          </div>

          {/* Technical Audit Issues */}
          <section className="admin-card" style={{ padding: 20 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 16, color: '#05192d', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Search size={16} color="#046848" /> Locally Calculated SEO Audit Findings ({audit.issues.length})
            </h2>

            {audit.issues.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 14, borderRadius: 10, background: '#ecfdf5', color: '#065f46', fontWeight: 600, fontSize: 13.5 }}>
                <CheckCircle2 size={18} />
                <span>All audited public pages, courses, blogs, and jobs pass metadata checks!</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {audit.issues.map((issue, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: issue.severity === 'error' ? '#fef2f2' : issue.severity === 'warning' ? '#fffbeb' : '#f8fafc',
                      border: `1px solid ${issue.severity === 'error' ? '#fecaca' : issue.severity === 'warning' ? '#fde68a' : '#e2e8f0'}`,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                      {issue.severity === 'error' ? (
                        <XCircle size={16} color="#dc2626" />
                      ) : (
                        <AlertTriangle size={16} color={issue.severity === 'warning' ? '#d97706' : '#64748b'} />
                      )}
                      <div>
                        <strong>[{issue.kind}] {issue.url}</strong> — <span>{issue.message}</span>
                      </div>
                    </div>
                    <Link to={issue.editLink} style={{ fontSize: 12.5, fontWeight: 600, color: '#046848', textDecoration: 'none' }}>
                      Fix →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
