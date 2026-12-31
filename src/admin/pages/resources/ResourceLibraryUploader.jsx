import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCcw,
  Upload,
  X,
} from 'lucide-react';
import {
  courseResourceLibraryService,
  validateResourceFile,
} from '../../../services/courseResourceLibraryService';

export default function ResourceLibraryUploader({
  folders = [],
  defaultFolderId = null,
  userId = null,
  onClose,
  onUploaded,
}) {
  const [queue, setQueue] = useState([]);
  const [folderId, setFolderId] = useState(
    defaultFolderId && defaultFolderId !== 'all' && defaultFolderId !== 'root'
      ? defaultFolderId
      : ''
  );
  const [visibility, setVisibility] = useState('course_restricted');
  const [tagsInput, setTagsInput] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const enqueueFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const prepared = await Promise.all(
      files.map(async (file) => {
        const check = validateResourceFile(file);
        const dup = check.valid
          ? await courseResourceLibraryService.checkDuplicateFilename(file.name)
          : null;
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          status: check.valid ? 'queued' : 'invalid',
          error: check.valid ? '' : check.error,
          duplicateTitle: dup?.title || '',
        };
      })
    );

    setQueue((prev) => [...prev, ...prepared]);
  };

  const uploadItem = async (item) => {
    setQueue((prev) =>
      prev.map((q) => (q.id === item.id ? { ...q, status: 'uploading', error: '' } : q))
    );
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const { data, error } = await courseResourceLibraryService.uploadResource(
      item.file,
      {
        folder_id: folderId || null,
        visibility,
        tags,
      },
      userId
    );

    if (error || !data) {
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? { ...q, status: 'error', error: error?.message || 'Upload failed.' }
            : q
        )
      );
      return false;
    }

    setQueue((prev) =>
      prev.map((q) => (q.id === item.id ? { ...q, status: 'done', asset: data } : q))
    );
    return true;
  };

  const handleUploadAll = async () => {
    const pending = queue.filter((q) => q.status === 'queued' || q.status === 'error');
    if (!pending.length) return;
    setUploading(true);
    let anySuccess = false;
    for (const item of pending) {
      const ok = await uploadItem(item);
      if (ok) anySuccess = true;
    }
    setUploading(false);
    if (anySuccess && onUploaded) onUploaded();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 25, 45, 0.52)',
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="admin-card"
        style={{ width: '100%', maxWidth: 620, maxHeight: '90vh', overflowY: 'auto', padding: 22 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18 }}>Upload Resources</h3>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
              PDF, Docs, Presentations, Images, Audio, Video, Archives, and Code files (max 25 MB each).
            </p>
          </div>
          <button type="button" className="admin-action-btn" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        {/* Dropzone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            enqueueFiles(e.dataTransfer.files);
          }}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '28px 18px',
            borderRadius: 12,
            border: `2px dashed ${dragging ? '#046848' : '#cbd5e1'}`,
            background: dragging ? '#ecfdf5' : '#f8fafc',
            cursor: 'pointer',
            marginBottom: 16,
            textAlign: 'center',
          }}
        >
          <Upload size={24} color="#046848" />
          <div style={{ fontSize: 14, fontWeight: 600, color: '#05192d' }}>
            Drag & drop files here, or click to select
          </div>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            Multiple files supported · Stored in private LearnDepth resource storage
          </div>
          <input
            type="file"
            multiple
            hidden
            onChange={(e) => enqueueFiles(e.target.files)}
          />
        </label>

        {/* Batch Metadata */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 16 }}>
          <div>
            <label className="admin-label">Folder</label>
            <select
              className="admin-input"
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
            >
              <option value="">Root Library</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">Visibility</label>
            <select
              className="admin-input"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
            >
              <option value="course_restricted">Course Restricted</option>
              <option value="private">Private (Admins Only)</option>
              <option value="public">Public</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Tags (comma-separated)</label>
            <input
              className="admin-input"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Beginner, Cheat Sheet"
            />
          </div>
        </div>

        {/* Upload Queue */}
        {queue.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            {queue.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                    {item.file.name}{' '}
                    <span style={{ fontWeight: 400, color: '#64748b' }}>
                      ({(item.file.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                  </div>
                  {item.duplicateTitle && item.status === 'queued' && (
                    <div style={{ fontSize: 11.5, color: '#b45309', display: 'flex', gap: 4, alignItems: 'center' }}>
                      <AlertTriangle size={12} /> Similar file already exists (&quot;{item.duplicateTitle}&quot;)
                    </div>
                  )}
                  {item.error && (
                    <div style={{ fontSize: 11.5, color: '#dc2626' }}>{item.error}</div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {item.status === 'uploading' && <Loader2 className="spinner" size={15} />}
                  {item.status === 'done' && <CheckCircle2 size={16} color="#046848" />}
                  {item.status === 'error' && (
                    <button
                      type="button"
                      className="admin-action-btn"
                      onClick={() => uploadItem(item)}
                      title="Retry"
                    >
                      <RefreshCcw size={14} />
                    </button>
                  )}
                  {item.status !== 'uploading' && (
                    <button
                      type="button"
                      className="admin-action-btn"
                      onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))}
                      title="Remove from queue"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={
              uploading ||
              queue.filter((q) => q.status === 'queued' || q.status === 'error').length === 0
            }
            onClick={handleUploadAll}
          >
            {uploading ? <Loader2 className="spinner" size={14} /> : <Upload size={14} />}
            <span>{uploading ? 'Uploading...' : 'Start Upload'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
