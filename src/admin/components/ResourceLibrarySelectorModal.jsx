import { useEffect, useState } from 'react';
import { Check, FileText, Loader2, Search, X } from 'lucide-react';
import {
  courseResourceLibraryService,
  RESOURCE_CATEGORIES,
} from '../../services/courseResourceLibraryService';

export default function ResourceLibrarySelectorModal({
  lessonId,
  onClose,
  onAttached,
}) {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [attaching, setAttaching] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const run = async () => {
      const { data, error: err } = await courseResourceLibraryService.getResources(
        { search, category },
        { page: 1, pageSize: 30 }
      );
      if (!active) return;
      if (err) setError(err.message || 'Could not load Resource Library.');
      else setResources(data || []);
      setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [search, category]);

  const toggleId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAttachSelected = async () => {
    if (!selectedIds.length) return;
    setAttaching(true);
    setError('');
    const attached = [];
    for (const assetId of selectedIds) {
      const { data, error: attErr } = await courseResourceLibraryService.attachResourceToLesson(
        assetId,
        lessonId
      );
      if (attErr) {
        setError(attErr.message || 'Could not attach resource.');
      } else if (data) {
        attached.push(data);
      }
    }
    setAttaching(false);
    if (attached.length > 0 && onAttached) {
      onAttached(attached);
    }
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 25, 45, 0.5)',
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="admin-card"
        style={{ width: '100%', maxWidth: 680, maxHeight: '88vh', display: 'flex', flexDirection: 'column', padding: 20 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17 }}>Attach From Resource Library</h3>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
              Select existing assets to reuse in this lesson without duplicating storage files.
            </p>
          </div>
          <button type="button" className="admin-action-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
            <input
              className="admin-input"
              style={{ paddingLeft: 30 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resources..."
            />
          </div>
          <select
            className="admin-input"
            style={{ width: 170 }}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {RESOURCE_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {error && <div className="admin-alert error" style={{ marginBottom: 10 }}>{error}</div>}

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
          {loading ? (
            <div style={{ padding: 24, textAlign: 'center' }}>
              <Loader2 className="spinner" size={18} /> Loading library...
            </div>
          ) : resources.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
              No matching resources found.
            </div>
          ) : (
            resources.map((res) => {
              const selected = selectedIds.includes(res.id);
              return (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => toggleId(res.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: selected ? '1px solid #046848' : '1px solid #e2e8f0',
                    background: selected ? '#ecfdf5' : '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <FileText size={16} color="#046848" />
                    <div>
                      <strong style={{ display: 'block', fontSize: 13.5, color: '#05192d' }}>
                        {res.title}
                      </strong>
                      <small style={{ color: '#64748b' }}>
                        .{(res.file_type || 'file').toUpperCase()} · {(res.file_size_bytes / 1024 / 1024).toFixed(2)} MB
                      </small>
                    </div>
                  </div>
                  {selected && <Check size={16} color="#046848" />}
                </button>
              );
            })
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12.5, color: '#64748b' }}>
            {selectedIds.length} resource(s) selected
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={attaching || selectedIds.length === 0}
              onClick={handleAttachSelected}
            >
              {attaching ? <Loader2 className="spinner" size={14} /> : null}
              <span>Attach Selected</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
