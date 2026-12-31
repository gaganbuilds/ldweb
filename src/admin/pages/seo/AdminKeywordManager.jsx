import { useEffect, useState } from 'react';
import { KeyRound, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { seoService } from '../../../services/seoService';
import '../../styles/admin.css';

const CLUSTERS = [
  'Artificial Intelligence',
  'Machine Learning',
  'Python',
  'Data Science',
  'Full Stack and Development',
  'Career and Professional Learning',
  'Local SEO',
];

const EMPTY_KW = {
  keyword: '',
  topic_cluster: 'Artificial Intelligence',
  search_intent: 'commercial',
  primary_landing_page: '/',
  supporting_pages: [],
  priority: 'high',
  research_source: 'Internal Topic Audit',
  volume_type: 'unmeasured',
  search_volume: '',
  competition: '',
  status: 'mapped',
  notes: '',
};

export default function AdminKeywordManager() {
  const { user } = useAuth();
  const [keywords, setKeywords] = useState([]);
  const [clusterFilter, setClusterFilter] = useState('All');
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    const { data, error } = await seoService.getKeywords();
    if (error) setErr(error.message);
    setKeywords(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing?.keyword?.trim()) return;
    setSaving(true);
    setErr('');
    const { error } = await seoService.upsertKeyword(editing, user?.id);
    setSaving(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setEditing(null);
    await load();
  };

  const filtered = clusterFilter === 'All'
    ? keywords
    : keywords.filter((k) => k.topic_cluster === clusterFilter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title" style={{ margin: '0 0 4px' }}>Keyword Research &amp; Topic Mapping</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>
            Assign one primary landing page per search intent across topic clusters. Volumes remain marked Unmeasured until verified data is imported.
          </p>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={() => setEditing({ ...EMPTY_KW })}>
          <Plus size={15} /> Add Keyword
        </button>
      </div>

      {err && <div className="admin-alert error">{err}</div>}

      {editing && (
        <form onSubmit={handleSave} className="admin-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15.5, display: 'flex', alignItems: 'center', gap: 7 }}>
            <KeyRound size={16} color="#046848" /> {editing.id ? 'Edit Keyword Mapping' : 'New Keyword Mapping'}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div>
              <label className="admin-label">Keyword</label>
              <input className="admin-input" value={editing.keyword} onChange={(e) => setEditing({ ...editing, keyword: e.target.value })} required />
            </div>
            <div>
              <label className="admin-label">Topic Cluster</label>
              <select className="admin-input" value={editing.topic_cluster} onChange={(e) => setEditing({ ...editing, topic_cluster: e.target.value })}>
                {CLUSTERS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label">Search Intent</label>
              <select className="admin-input" value={editing.search_intent} onChange={(e) => setEditing({ ...editing, search_intent: e.target.value })}>
                <option value="informational">Informational</option>
                <option value="commercial">Commercial</option>
                <option value="transactional">Transactional</option>
                <option value="navigational">Navigational</option>
                <option value="local">Local</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Primary Landing Page</label>
              <input className="admin-input" value={editing.primary_landing_page} onChange={(e) => setEditing({ ...editing, primary_landing_page: e.target.value })} placeholder="/courses/..." required />
            </div>
            <div>
              <label className="admin-label">Priority</label>
              <select className="admin-input" value={editing.priority} onChange={(e) => setEditing({ ...editing, priority: e.target.value })}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Volume Source</label>
              <select className="admin-input" value={editing.volume_type} onChange={(e) => setEditing({ ...editing, volume_type: e.target.value })}>
                <option value="unmeasured">Unmeasured (No guess)</option>
                <option value="measured_gsc">Measured (GSC)</option>
                <option value="external_tool">External Tool</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Verified Volume (Optional)</label>
              <input type="number" className="admin-input" value={editing.search_volume ?? ''} onChange={(e) => setEditing({ ...editing, search_volume: e.target.value })} />
            </div>
            <div>
              <label className="admin-label">Status</label>
              <select className="admin-input" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                <option value="mapped">Mapped</option>
                <option value="in_progress">In Progress</option>
                <option value="published">Published</option>
                <option value="needs_update">Needs Update</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
              <Save size={14} /> {saving ? 'Saving...' : 'Save Keyword'}
            </button>
          </div>
        </form>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {['All', ...CLUSTERS].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setClusterFilter(c)}
            className={`admin-btn ${clusterFilter === c ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="admin-card" style={{ overflowX: 'auto' }}>
        {loading ? (
          <div style={{ padding: 36, textAlign: 'center' }}><Loader2 size={20} className="admin-spinner" /></div>
        ) : (
          <table className="admin-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Keyword</th>
                <th>Cluster</th>
                <th>Intent</th>
                <th>Primary Page</th>
                <th>Priority</th>
                <th>Volume</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((kw) => (
                <tr key={kw.id}>
                  <td><strong>{kw.keyword}</strong></td>
                  <td>{kw.topic_cluster}</td>
                  <td style={{ textTransform: 'capitalize' }}>{kw.search_intent}</td>
                  <td><code>{kw.primary_landing_page}</code></td>
                  <td style={{ textTransform: 'capitalize' }}>{kw.priority}</td>
                  <td>{kw.volume_type === 'unmeasured' || kw.search_volume == null ? 'Unmeasured' : kw.search_volume.toLocaleString()}</td>
                  <td style={{ textTransform: 'capitalize' }}>{kw.status}</td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditing(kw)}>Edit</button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      style={{ color: '#dc2626' }}
                      onClick={async () => {
                        await seoService.deleteKeyword(kw.id);
                        load();
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
