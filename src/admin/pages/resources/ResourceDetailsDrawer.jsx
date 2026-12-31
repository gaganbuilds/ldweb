import { useEffect, useState } from 'react';
import {
  Archive,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  Save,
  Trash2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import {
  courseResourceLibraryService,
  RESOURCE_CATEGORIES,
} from '../../../services/courseResourceLibraryService';

export default function ResourceDetailsDrawer({
  resource,
  folders = [],
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [form, setForm] = useState({
    title: resource?.title || '',
    description: resource?.description || '',
    category: resource?.category || 'document',
    visibility: resource?.visibility || 'course_restricted',
    folder_id: resource?.folder_id || '',
    tags: Array.isArray(resource?.tags) ? resource.tags : [],
  });
  const [tagDraft, setTagDraft] = useState('');
  const [usage, setUsage] = useState([]);
  const [signedUrl, setSignedUrl] = useState('');
  const [textPreview, setTextPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!resource) return;
    setForm({
      title: resource.title || '',
      description: resource.description || '',
      category: resource.category || 'document',
      visibility: resource.visibility || 'course_restricted',
      folder_id: resource.folder_id || '',
      tags: Array.isArray(resource.tags) ? resource.tags : [],
    });
    setError('');
    setMsg('');
    setTextPreview('');

    let active = true;
    Promise.all([
      courseResourceLibraryService.getResourceUsage(resource.id),
      courseResourceLibraryService.getAuthorizedResourceUrl(resource),
    ]).then(async ([usageRes, urlRes]) => {
      if (!active) return;
      setUsage(usageRes.data || []);
      const url = urlRes.url || '';
      setSignedUrl(url);

      const ext = (resource.file_type || '').toLowerCase();
      if (url && (ext === 'txt' || ext === 'csv')) {
        try {
          const resp = await fetch(url);
          const txt = await resp.text();
          if (active) setTextPreview(txt.slice(0, 6000));
        } catch {
          // Ignore preview fetch failure
        }
      }
    });

    return () => {
      active = false;
    };
  }, [resource]);

  if (!resource) return null;

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setMsg('');
    const { data, error: updErr } = await courseResourceLibraryService.updateResourceMetadata(
      resource.id,
      form
    );
    setSaving(false);
    if (updErr || !data) {
      setError(updErr?.message || 'Could not update metadata.');
      return;
    }
    setMsg('Metadata saved.');
    if (onUpdated) onUpdated(data);
  };

  const handleReplace = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm(`Replace "${resource.original_filename}" with "${file.name}"?`)) return;
    setReplacing(true);
    setError('');
    const { data, error: repErr } = await courseResourceLibraryService.replaceResource(
      resource.id,
      file
    );
    setReplacing(false);
    if (repErr || !data) {
      setError(repErr?.message || 'Replacement failed.');
      return;
    }
    setMsg('File replaced safely across all linked lessons.');
    if (onUpdated) onUpdated(data);
  };

  const handleDetach = async (lessonResourceId) => {
    const { error: detErr } = await courseResourceLibraryService.detachResourceFromLesson(
      lessonResourceId
    );
    if (!detErr) {
      setUsage((prev) => prev.filter((u) => u.id !== lessonResourceId));
      setMsg('Detached from lesson.');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${resource.title}" permanently?`)) return;
    setError('');
    const res = await courseResourceLibraryService.deleteResource(resource.id);
    if (res.error) {
      setError(res.error.message);
      return;
    }
    if (onDeleted) onDeleted(resource.id);
  };

  const ext = (resource.file_type || '').toLowerCase();

  return (
    <aside
      className="admin-card"
      style={{
        padding: 18,
        position: 'sticky',
        top: 20,
        maxHeight: 'calc(100vh - 40px)',
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: 12,
          borderBottom: '1px solid #e2e8f0',
          marginBottom: 14,
        }}
      >
        <strong style={{ fontSize: 15, color: '#05192d' }}>Resource Details</strong>
        <button type="button" className="admin-action-btn" onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 12 }}>{error}</div>}
      {msg && <div className="admin-alert success" style={{ marginBottom: 12 }}>{msg}</div>}

      {/* Safe Preview */}
      <div style={{ marginBottom: 16 }}>
        {signedUrl && resource.category === 'image' && (
          <img
            src={signedUrl}
            alt={resource.title}
            style={{ width: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 8, background: '#f8fafc' }}
          />
        )}
        {signedUrl && ext === 'pdf' && (
          <iframe
            title={resource.title}
            src={signedUrl}
            style={{ width: '100%', height: 240, border: '1px solid #e2e8f0', borderRadius: 8 }}
          />
        )}
        {signedUrl && resource.category === 'audio' && (
          <audio controls src={signedUrl} style={{ width: '100%' }} />
        )}
        {signedUrl && resource.category === 'video' && (
          <video controls src={signedUrl} style={{ width: '100%', borderRadius: 8 }} />
        )}
        {textPreview && (
          <pre
            style={{
              maxHeight: 180,
              overflow: 'auto',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              padding: 10,
              fontSize: 12,
              margin: 0,
            }}
          >
            {textPreview}
          </pre>
        )}
        {!['image', 'audio', 'video'].includes(resource.category) &&
          ext !== 'pdf' &&
          !textPreview && (
            <div
              style={{
                padding: 14,
                borderRadius: 8,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                fontSize: 12.5,
                color: '#475569',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <FileText size={16} color="#046848" />
              <span>
                In-browser preview is not available for .{ext || 'file'} files. Use Download to
                inspect locally.
              </span>
            </div>
          )}

        {signedUrl && (
          <a
            href={signedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="admin-btn admin-btn-secondary"
            style={{ marginTop: 10, textDecoration: 'none', width: '100%', justifyContent: 'center' }}
          >
            <Download size={14} /> Download ({(resource.file_size_bytes / 1024 / 1024).toFixed(2)} MB)
          </a>
        )}
      </div>

      {/* Metadata Editor */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
        <div>
          <label className="admin-label">Title</label>
          <input
            className="admin-input"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          />
        </div>
        <div>
          <label className="admin-label">Description</label>
          <textarea
            className="admin-input"
            rows={2}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label className="admin-label">Category</label>
            <select
              className="admin-input"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              {RESOURCE_CATEGORIES.filter((c) => c.key !== 'all').map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">Visibility</label>
            <select
              className="admin-input"
              value={form.visibility}
              onChange={(e) => setForm((p) => ({ ...p, visibility: e.target.value }))}
            >
              <option value="course_restricted">Course Restricted</option>
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </div>
        </div>
        <div>
          <label className="admin-label">Folder</label>
          <select
            className="admin-input"
            value={form.folder_id}
            onChange={(e) => setForm((p) => ({ ...p, folder_id: e.target.value }))}
          >
            <option value="">Root Library</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        {/* Tags */}
        <div>
          <label className="admin-label">Tags</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 6 }}>
            {form.tags.map((t) => (
              <span
                key={t}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: '#ecfdf5',
                  color: '#065f46',
                  fontSize: 11.5,
                  fontWeight: 600,
                }}
              >
                {t}
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, tags: p.tags.filter((x) => x !== t) }))
                  }
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              className="admin-input"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              placeholder="Add tag..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const clean = tagDraft.trim();
                  if (clean && !form.tags.includes(clean)) {
                    setForm((p) => ({ ...p, tags: [...p.tags, clean] }));
                  }
                  setTagDraft('');
                }
              }}
            />
          </div>
        </div>

        <button
          type="button"
          className="admin-btn admin-btn-primary"
          disabled={saving}
          onClick={handleSave}
        >
          {saving ? <Loader2 className="spinner" size={14} /> : <Save size={14} />}
          <span>Save Metadata</span>
        </button>
      </div>

      {/* Lesson Usage */}
      <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14, marginBottom: 16 }}>
        <strong style={{ display: 'block', fontSize: 13, marginBottom: 8 }}>
          Used In Lessons ({usage.length})
        </strong>
        {usage.length === 0 ? (
          <div style={{ fontSize: 12.5, color: '#64748b' }}>Not attached to any lessons yet.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {usage.map((u) => (
              <div
                key={u.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 9px',
                  borderRadius: 7,
                  background: '#f8fafc',
                  fontSize: 12,
                }}
              >
                <div>
                  <strong>{u.lesson?.title || 'Lesson'}</strong>
                  <div style={{ color: '#64748b', fontSize: 11 }}>
                    {u.lesson?.module?.course?.title}
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-action-btn"
                  onClick={() => handleDetach(u.id)}
                  title="Detach from lesson"
                >
                  <Unlink size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lifecycle Actions */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
        <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer', flex: 1 }}>
          {replacing ? <Loader2 className="spinner" size={14} /> : <Upload size={14} />}
          <span>Replace File</span>
          <input type="file" hidden onChange={handleReplace} />
        </label>

        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={async () => {
            const res = resource.archived_at
              ? await courseResourceLibraryService.restoreResource(resource.id)
              : await courseResourceLibraryService.archiveResource(resource.id);
            if (!res.error && res.data && onUpdated) onUpdated(res.data);
          }}
        >
          {resource.archived_at ? <RotateCcw size={14} /> : <Archive size={14} />}
          <span>{resource.archived_at ? 'Restore' : 'Archive'}</span>
        </button>

        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          style={{ color: '#dc2626' }}
          onClick={handleDelete}
        >
          <Trash2 size={14} /> Delete
        </button>
      </div>
    </aside>
  );
}
