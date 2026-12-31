import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { courseBuilderService, toCourseSlug } from '../../../services/courseBuilderService';

function EditableStringList({ title, subtitle, items, onChange, placeholder }) {
  const safeItems = Array.isArray(items) ? items : [];
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const clean = draft.trim();
    if (!clean) return;
    onChange([...safeItems, clean]);
    setDraft('');
  };

  const handleMove = (idx, dir) => {
    const next = [...safeItems];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  const handleEdit = (idx, val) => {
    onChange(safeItems.map((it, i) => (i === idx ? val : it)));
  };

  const handleRemove = (idx) => {
    onChange(safeItems.filter((_, i) => i !== idx));
  };

  return (
    <div className="admin-card" style={{ padding: 20 }}>
      <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>{title}</h3>
      {subtitle && (
        <p style={{ margin: '0 0 14px', fontSize: 13, color: '#64748b' }}>{subtitle}</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
        {safeItems.length === 0 ? (
          <div style={{ fontSize: 13, color: '#94a3b8', padding: '8px 0' }}>
            None added yet.
          </div>
        ) : (
          safeItems.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                className="admin-input"
                value={item}
                onChange={(e) => handleEdit(idx, e.target.value)}
              />
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={idx === 0}
                onClick={() => handleMove(idx, -1)}
                title="Move up"
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={idx === safeItems.length - 1}
                onClick={() => handleMove(idx, 1)}
                title="Move down"
              >
                <ArrowDown size={14} />
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => handleRemove(idx)}
                title="Remove"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          className="admin-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
        />
        <button type="button" className="admin-btn admin-btn-secondary" onClick={handleAdd}>
          <Plus size={14} /> Add
        </button>
      </div>
    </div>
  );
}

function TagChipEditor({ label, items, onChange, placeholder }) {
  const safeItems = Array.isArray(items) ? items : [];
  const [input, setInput] = useState('');

  const addChip = () => {
    const clean = input.trim();
    if (!clean) return;
    if (!safeItems.includes(clean)) {
      onChange([...safeItems, clean]);
    }
    setInput('');
  };

  return (
    <div>
      <label className="admin-label">{label}</label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {safeItems.map((tag) => (
          <span
            key={tag}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 999,
              background: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(safeItems.filter((t) => t !== tag))}
              style={{
                background: 'none',
                border: 'none',
                color: '#065f46',
                cursor: 'pointer',
                padding: 0,
                display: 'inline-flex',
              }}
              aria-label={`Remove ${tag}`}
            >
              <X size={12} />
            </button>
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          className="admin-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addChip();
            }
          }}
        />
        <button type="button" className="admin-btn admin-btn-secondary" onClick={addChip}>
          Add
        </button>
      </div>
    </div>
  );
}

export default function CourseOverviewEditor({ form, categories, onFieldChange }) {
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleUpload = async (e, field, folder) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    if (folder === 'banners') setUploadingBanner(true);
    else setUploadingThumb(true);

    const { url, error } = await courseBuilderService.uploadPresentationImage(file, folder);

    if (folder === 'banners') setUploadingBanner(false);
    else setUploadingThumb(false);

    if (error) {
      setUploadError(error.message || 'Upload failed.');
      return;
    }
    onFieldChange(field, url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* A. Basic Information */}
      <div className="admin-card" style={{ padding: 20 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>A. Basic Information</h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
          <div>
            <label className="admin-label">Course Title *</label>
            <input
              className="admin-input"
              value={form.title}
              onChange={(e) => onFieldChange('title', e.target.value)}
              required
            />
          </div>
          <div>
            <label className="admin-label">URL Slug *</label>
            <input
              className="admin-input"
              value={form.slug}
              onChange={(e) => onFieldChange('slug', toCourseSlug(e.target.value))}
              required
            />
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label className="admin-label">Short Description</label>
          <textarea
            className="admin-input"
            rows={2}
            value={form.short_description}
            onChange={(e) => onFieldChange('short_description', e.target.value)}
            placeholder="Displayed on catalogue and preview cards..."
          />
        </div>

        <div style={{ marginBottom: 14 }}>
          <label className="admin-label">Full Description</label>
          <textarea
            className="admin-input"
            rows={5}
            value={form.full_description}
            onChange={(e) => onFieldChange('full_description', e.target.value)}
            placeholder="Detailed course overview..."
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
          <div>
            <label className="admin-label">Category</label>
            <select
              className="admin-input"
              value={form.category_id || ''}
              onChange={(e) => onFieldChange('category_id', e.target.value || null)}
            >
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">Difficulty Level</label>
            <select
              className="admin-input"
              value={form.difficulty_level}
              onChange={(e) => onFieldChange('difficulty_level', e.target.value)}
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Language</label>
            <input
              className="admin-input"
              value={form.language || ''}
              onChange={(e) => onFieldChange('language', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* B. Course Outcomes */}
      <EditableStringList
        title="B. Course Learning Outcomes"
        subtitle="Individually add, edit, reorder, or remove skills learners will achieve."
        items={form.learning_outcomes}
        onChange={(next) => onFieldChange('learning_outcomes', next)}
        placeholder="e.g. Build end-to-end REST APIs with FastAPI"
      />

      {/* C. Prerequisites */}
      <EditableStringList
        title="C. Prerequisites"
        subtitle="Text-based prerequisites (course-level dependency enforcement arrives in Phase 8)."
        items={form.prerequisites}
        onChange={(next) => onFieldChange('prerequisites', next)}
        placeholder="e.g. Basic familiarity with Python loops and functions"
      />

      {/* D. Target Audience */}
      <EditableStringList
        title="D. Target Audience"
        subtitle="Specify who will benefit most from this course."
        items={form.target_audience}
        onChange={(next) => onFieldChange('target_audience', next)}
        placeholder="e.g. Final-year computer science students"
      />

      {/* E. Skills & Technologies */}
      <div className="admin-card" style={{ padding: 20 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>E. Skills, Technologies & Highlights</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <TagChipEditor
            label="Skills Acquired"
            items={form.skills}
            onChange={(next) => onFieldChange('skills', next)}
            placeholder="Type a skill and press Enter"
          />
          <TagChipEditor
            label="Technologies Covered"
            items={form.technologies}
            onChange={(next) => onFieldChange('technologies', next)}
            placeholder="Type a technology (e.g. PostgreSQL) and press Enter"
          />
          <TagChipEditor
            label="Course Highlights"
            items={form.highlights}
            onChange={(next) => onFieldChange('highlights', next)}
            placeholder="Type a highlight and press Enter"
          />
        </div>
      </div>

      {/* F. Course Presentation */}
      <div className="admin-card" style={{ padding: 20 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>F. Course Presentation</h3>
        {uploadError && (
          <div className="admin-alert error" style={{ marginBottom: 14 }}>
            {uploadError}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 16 }}>
          {/* Thumbnail */}
          <div
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: 10,
              padding: 14,
              background: '#f8fafc',
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 8 }}>
              Course Thumbnail (PNG/JPG/WebP, max 3 MB)
            </div>
            {form.thumbnail_url ? (
              <img
                src={form.thumbnail_url}
                alt="Course thumbnail"
                style={{
                  width: '100%',
                  height: 150,
                  objectFit: 'cover',
                  borderRadius: 8,
                  marginBottom: 10,
                }}
              />
            ) : (
              <div
                style={{
                  height: 150,
                  borderRadius: 8,
                  border: '1px dashed #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94a3b8',
                  marginBottom: 10,
                }}
              >
                <ImageIcon size={28} />
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer' }}>
                {uploadingThumb ? <Loader2 className="spinner" size={14} /> : <Upload size={14} />}
                <span>{form.thumbnail_url ? 'Replace' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(e) => handleUpload(e, 'thumbnail_url', 'thumbnails')}
                />
              </label>
              {form.thumbnail_url && (
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => onFieldChange('thumbnail_url', null)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              )}
            </div>
          </div>

          {/* Banner */}
          <div
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: 10,
              padding: 14,
              background: '#f8fafc',
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 8 }}>
              Course Banner (PNG/JPG/WebP, max 5 MB)
            </div>
            {form.banner_url ? (
              <img
                src={form.banner_url}
                alt="Course banner"
                style={{
                  width: '100%',
                  height: 150,
                  objectFit: 'cover',
                  borderRadius: 8,
                  marginBottom: 10,
                }}
              />
            ) : (
              <div
                style={{
                  height: 150,
                  borderRadius: 8,
                  border: '1px dashed #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94a3b8',
                  marginBottom: 10,
                }}
              >
                <ImageIcon size={28} />
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer' }}>
                {uploadingBanner ? <Loader2 className="spinner" size={14} /> : <Upload size={14} />}
                <span>{form.banner_url ? 'Replace' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(e) => handleUpload(e, 'banner_url', 'banners')}
                />
              </label>
              {form.banner_url && (
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => onFieldChange('banner_url', null)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="admin-label">Introductory Video URL</label>
          <input
            className="admin-input"
            type="url"
            value={form.intro_video_url || ''}
            onChange={(e) => onFieldChange('intro_video_url', e.target.value)}
            placeholder="https://..."
          />
        </div>
      </div>

      {/* G. Course Duration & Access Summary */}
      <div className="admin-card" style={{ padding: 20 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>G. Course Duration & Access</h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
          <div>
            <label className="admin-label">Manually Configured Estimated Duration</label>
            <div style={{ position: 'relative' }}>
              <Clock
                size={15}
                style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }}
              />
              <input
                className="admin-input"
                style={{ paddingLeft: 32 }}
                value={form.duration || ''}
                onChange={(e) => onFieldChange('duration', e.target.value)}
                placeholder="e.g. 8 Hours"
              />
            </div>
            <small style={{ color: '#64748b', display: 'block', marginTop: 4 }}>
              Automatic lesson-level duration calculation will be added in Phase 2/3.
            </small>
          </div>

          <div>
            <label className="admin-label">Delivery Format</label>
            <input
              className="admin-input"
              value={form.course_format || ''}
              onChange={(e) => onFieldChange('course_format', e.target.value)}
              placeholder="Self-Paced"
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
          <div>
            <label className="admin-label">Visibility</label>
            <select
              className="admin-input"
              value={form.visibility || 'public'}
              onChange={(e) => onFieldChange('visibility', e.target.value)}
            >
              <option value="public">Public</option>
              <option value="unlisted">Unlisted</option>
              <option value="private">Private</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Access Type</label>
            <select
              className="admin-input"
              value={form.access_type || 'free'}
              onChange={(e) => onFieldChange('access_type', e.target.value)}
            >
              <option value="free">Free</option>
              <option value="paid">Paid</option>
              <option value="membership">Membership</option>
              <option value="coming_soon">Coming Soon</option>
            </select>
          </div>
          {form.access_type === 'paid' && (
            <div>
              <label className="admin-label">Price ({form.currency || 'INR'})</label>
              <input
                className="admin-input"
                type="number"
                min="0"
                value={form.price ?? ''}
                onChange={(e) =>
                  onFieldChange('price', e.target.value === '' ? null : Number(e.target.value))
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
