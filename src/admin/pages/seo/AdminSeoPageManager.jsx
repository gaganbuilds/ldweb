import { useEffect, useState } from 'react';
import { Globe, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { seoService } from '../../../services/seoService';
import '../../styles/admin.css';

const EMPTY_PAGE = {
  route_path: '',
  page_name: '',
  seo_title: '',
  meta_description: '',
  canonical_url: '',
  primary_keyword: '',
  secondary_keywords: [],
  search_intent: 'informational',
  robots_index: true,
  robots_follow: true,
  include_in_sitemap: true,
  sitemap_priority: 0.8,
  og_title: '',
  og_description: '',
  og_image_url: '',
};

export default function AdminSeoPageManager() {
  const { user } = useAuth();
  const [pages, setPages] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    const { data, error } = await seoService.getSeoPages();
    if (error) setErr(error.message);
    setPages(data);
    if (!selected && data.length > 0) {
      setSelected(data[0]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selected?.route_path?.trim()) {
      setErr('Route path is required (e.g. /about).');
      return;
    }
    setSaving(true);
    setErr('');
    setMsg('');
    const { data, error } = await seoService.upsertSeoPage(selected, user?.id);
    setSaving(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setMsg('Page SEO configuration saved.');
    setSelected(data);
    await load();
  };

  const handleDelete = async (id) => {
    if (!id || !window.confirm('Delete this SEO page entry?')) return;
    await seoService.deleteSeoPage(id);
    setSelected(null);
    await load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title" style={{ margin: '0 0 4px' }}>SEO Page Manager</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>
            Manage titles, descriptions, canonicals, indexing, and social tags for every public route.
          </p>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={() => setSelected({ ...EMPTY_PAGE })}>
          <Plus size={15} /> Add Public Route
        </button>
      </div>

      {err && <div className="admin-alert error">{err}</div>}
      {msg && <div className="admin-alert success">{msg}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 320px) 1fr', gap: 18, alignItems: 'start' }}>
        <aside className="admin-card" style={{ padding: 12, maxHeight: '75vh', overflowY: 'auto' }}>
          {loading ? (
            <div style={{ padding: 24, textAlign: 'center' }}><Loader2 size={18} className="admin-spinner" /></div>
          ) : pages.length === 0 ? (
            <div style={{ padding: 16, fontSize: 13, color: '#64748b' }}>No SEO pages configured yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {pages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setMsg('');
                    setErr('');
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 9,
                    border: '1px solid',
                    borderColor: selected?.id === p.id ? '#046848' : '#e2e8f0',
                    background: selected?.id === p.id ? '#ecfdf5' : '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <strong style={{ display: 'block', fontSize: 13, color: '#05192d' }}>{p.page_name}</strong>
                  <span style={{ fontSize: 11.5, color: '#64748b' }}>{p.route_path}</span>
                </button>
              ))}
            </div>
          )}
        </aside>

        {selected && (
          <form onSubmit={handleSave} className="admin-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 16.5, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Globe size={16} color="#046848" /> {selected.id ? selected.page_name : 'New Public Route'}
              </h2>
              {selected.id && (
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => handleDelete(selected.id)} style={{ color: '#dc2626' }}>
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="admin-label">Route Path</label>
                <input
                  className="admin-input"
                  value={selected.route_path || ''}
                  onChange={(e) => setSelected({ ...selected, route_path: e.target.value })}
                  placeholder="/about"
                  required
                />
              </div>
              <div>
                <label className="admin-label">Page Name</label>
                <input
                  className="admin-input"
                  value={selected.page_name || ''}
                  onChange={(e) => setSelected({ ...selected, page_name: e.target.value })}
                  placeholder="About Us"
                  required
                />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <label className="admin-label">SEO Title</label>
                <span style={{ color: '#64748b' }}>{(selected.seo_title || '').length} chars</span>
              </div>
              <input
                className="admin-input"
                value={selected.seo_title || ''}
                onChange={(e) => setSelected({ ...selected, seo_title: e.target.value })}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <label className="admin-label">Meta Description</label>
                <span style={{ color: '#64748b' }}>{(selected.meta_description || '').length} chars</span>
              </div>
              <textarea
                className="admin-input"
                rows={3}
                value={selected.meta_description || ''}
                onChange={(e) => setSelected({ ...selected, meta_description: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="admin-label">Canonical URL</label>
                <input
                  className="admin-input"
                  value={selected.canonical_url || ''}
                  onChange={(e) => setSelected({ ...selected, canonical_url: e.target.value })}
                  placeholder="https://learndepthacademy.com/about"
                />
              </div>
              <div>
                <label className="admin-label">Primary Target Keyword</label>
                <input
                  className="admin-input"
                  value={selected.primary_keyword || ''}
                  onChange={(e) => setSelected({ ...selected, primary_keyword: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              <div>
                <label className="admin-label">Search Intent</label>
                <select
                  className="admin-input"
                  value={selected.search_intent || 'informational'}
                  onChange={(e) => setSelected({ ...selected, search_intent: e.target.value })}
                >
                  <option value="informational">Informational</option>
                  <option value="commercial">Commercial</option>
                  <option value="transactional">Transactional</option>
                  <option value="navigational">Navigational</option>
                  <option value="local">Local</option>
                </select>
              </div>
              <div>
                <label className="admin-label">Indexing</label>
                <select
                  className="admin-input"
                  value={selected.robots_index !== false ? 'index' : 'noindex'}
                  onChange={(e) => setSelected({ ...selected, robots_index: e.target.value === 'index' })}
                >
                  <option value="index">Index</option>
                  <option value="noindex">No Index</option>
                </select>
              </div>
              <div>
                <label className="admin-label">Follow Links</label>
                <select
                  className="admin-input"
                  value={selected.robots_follow !== false ? 'follow' : 'nofollow'}
                  onChange={(e) => setSelected({ ...selected, robots_follow: e.target.value === 'follow' })}
                >
                  <option value="follow">Follow</option>
                  <option value="nofollow">No Follow</option>
                </select>
              </div>
              <div>
                <label className="admin-label">Include in Sitemap</label>
                <select
                  className="admin-input"
                  value={selected.include_in_sitemap !== false ? 'yes' : 'no'}
                  onChange={(e) => setSelected({ ...selected, include_in_sitemap: e.target.value === 'yes' })}
                >
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                {saving ? <Loader2 size={14} className="admin-spinner" /> : <Save size={14} />}
                <span>{saving ? 'Saving...' : 'Save Page SEO'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
