import { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Loader2, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { seoService } from '../../../services/seoService';
import '../../styles/admin.css';

function parseCsvLines(text) {
  const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const row = {};
    headers.forEach((h, i) => {
      row[h] = cols[i] || '';
    });
    const rawCtr = String(row.ctr || '0').replace('%', '');
    return {
      query: row.query || row['top queries'] || null,
      page_url: row.page || row['top pages'] || row.url || null,
      country: row.country || null,
      device: row.device || null,
      clicks: Number(row.clicks || 0),
      impressions: Number(row.impressions || 0),
      ctr: Number(rawCtr) / (String(row.ctr || '').includes('%') ? 100 : 1),
      position: Number(row.position || 0),
    };
  });
}

export default function AdminSearchConsolePage() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    const { data, error } = await seoService.getGscReports(250);
    if (error) setErr(error.message);
    setRows(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setMsg('');
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseCsvLines(text);
      if (parsed.length === 0) {
        setErr('No valid Search Console CSV rows found. Export Queries or Pages CSV from Google Search Console.');
        setImporting(false);
        return;
      }
      const { error } = await seoService.importGscRows(parsed, user?.id);
      if (error) {
        setErr(error.message);
      } else {
        setMsg(`Imported ${parsed.length} Search Console rows.`);
        await load();
      }
    } catch {
      setErr('Failed to read CSV file.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title" style={{ margin: '0 0 4px' }}>Google Search Console Integration</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>
            Import real Google Search Console CSV exports or configure a server-side OAuth integration.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <label className="admin-btn admin-btn-primary" style={{ cursor: 'pointer' }}>
            {importing ? <Loader2 size={14} className="admin-spinner" /> : <Upload size={14} />}
            <span>Import GSC CSV</span>
            <input type="file" accept=".csv" style={{ display: 'none' }} onChange={handleCsvUpload} disabled={importing} />
          </label>
          {rows.length > 0 && (
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              style={{ color: '#dc2626' }}
              onClick={async () => {
                await seoService.clearGscReports();
                load();
              }}
            >
              <Trash2 size={14} /> Clear Imported Data
            </button>
          )}
        </div>
      </div>

      {err && <div className="admin-alert error">{err}</div>}
      {msg && <div className="admin-alert success"><CheckCircle2 size={15} /> {msg}</div>}

      {/* Setup Guide */}
      <section className="admin-card" style={{ padding: 18, background: '#f8fafc' }}>
        <h3 style={{ margin: '0 0 8px', fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldAlert size={16} color="#046848" /> Google Search Console Setup &amp; Security Notes
        </h3>
        <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#475569', display: 'grid', gap: 5 }}>
          <li>Verify domain property <code>sc-domain:learndepthacademy.com</code> (or URL prefix <code>https://learndepthacademy.com/</code>) via DNS TXT record in Google Search Console.</li>
          <li>Submit <code>https://learndepthacademy.com/sitemap.xml</code> under Sitemaps in Search Console.</li>
          <li>For live API sync, store Google OAuth Client Secret and Refresh Token strictly inside a Supabase Edge Function or Vercel Serverless Function (never in <code>VITE_*</code> frontend variables).</li>
          <li>Until OAuth API sync is enabled, export <strong>Performance → Queries / Pages → Export CSV</strong> from Search Console and upload it above.</li>
        </ol>
      </section>

      {/* Imported Table */}
      <section className="admin-card" style={{ overflowX: 'auto' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={16} color="#046848" />
          <strong style={{ fontSize: 14 }}>Imported Search Console Metrics ({rows.length})</strong>
        </div>

        {loading ? (
          <div style={{ padding: 36, textAlign: 'center' }}><Loader2 size={20} className="admin-spinner" /></div>
        ) : rows.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#64748b', fontSize: 13.5 }}>
            No Search Console data imported yet. Upload a CSV export from Google Search Console above.
          </div>
        ) : (
          <table className="admin-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Query / Page</th>
                <th>Country</th>
                <th>Device</th>
                <th>Clicks</th>
                <th>Impressions</th>
                <th>CTR</th>
                <th>Avg Position</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.query || r.page_url || '—'}</strong></td>
                  <td>{r.country || 'All'}</td>
                  <td>{r.device || 'All'}</td>
                  <td>{r.clicks}</td>
                  <td>{r.impressions}</td>
                  <td>{(Number(r.ctr || 0) * 100).toFixed(2)}%</td>
                  <td>{Number(r.position || 0).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
