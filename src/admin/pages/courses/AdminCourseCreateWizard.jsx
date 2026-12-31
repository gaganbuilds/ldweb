import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import { courseBuilderService, toCourseSlug } from '../../../services/courseBuilderService';
import '../../styles/admin.css';

const STEPS = [
  { id: 1, title: 'Course Identity', desc: 'Title, slug, category & level' },
  { id: 2, title: 'Course Details', desc: 'Description, outcomes & skills' },
  { id: 3, title: 'Presentation', desc: 'Thumbnail, banner & highlights' },
  { id: 4, title: 'Configuration', desc: 'Access, instructor & draft setup' },
];

export default function AdminCourseCreateWizard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugStatus, setSlugStatus] = useState({ checking: false, available: true });
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    slug: '',
    short_description: '',
    category_id: '',
    difficulty_level: 'Beginner',
    language: 'English',

    full_description: '',
    learning_outcomes: [''],
    prerequisites: [''],
    target_audience: [''],
    skills_input: '',
    technologies_input: '',
    duration: '',
    course_format: 'Self-Paced',

    thumbnail_url: '',
    banner_url: '',
    intro_video_url: '',
    highlights: [''],

    visibility: 'public',
    access_type: 'free',
    price: '',
    currency: 'INR',
    instructor_name: '',
    instructor_role: '',
    certificate_available: true,
  });

  useEffect(() => {
    courseMarketplaceService.getCategories().then((res) => {
      setCategories(res.data || []);
    });
  }, []);

  const updateTitle = (val) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: slugTouched ? prev.slug : toCourseSlug(val),
    }));
  };

  useEffect(() => {
    const clean = toCourseSlug(form.slug);
    let active = true;
    const timer = setTimeout(async () => {
      if (!clean) {
        if (active) setSlugStatus({ checking: false, available: true });
        return;
      }
      if (active) setSlugStatus((prev) => ({ ...prev, checking: true }));
      const res = await courseBuilderService.checkSlugAvailable(clean);
      if (!active) return;
      setSlugStatus({ checking: false, available: res.available });
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [form.slug]);

  const updateListItem = (key, idx, val) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].map((item, i) => (i === idx ? val : item)),
    }));
  };

  const addListItem = (key) => {
    setForm((prev) => ({ ...prev, [key]: [...prev[key], ''] }));
  };

  const removeListItem = (key, idx) => {
    setForm((prev) => {
      const next = prev[key].filter((_, i) => i !== idx);
      return { ...prev, [key]: next.length ? next : [''] };
    });
  };

  const handleImageUpload = async (e, field, folder) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (folder === 'banners') setUploadingBanner(true);
    else setUploadingThumb(true);

    const { url, error: upErr } = await courseBuilderService.uploadPresentationImage(file, folder);

    if (folder === 'banners') setUploadingBanner(false);
    else setUploadingThumb(false);

    if (upErr) {
      setError(upErr.message || 'Image upload failed.');
      return;
    }
    setForm((prev) => ({ ...prev, [field]: url }));
  };

  const validateStep = (targetStep) => {
    setError('');
    if (targetStep === 1) {
      if (!form.title.trim()) {
        setError('Course title is required.');
        return false;
      }
      if (!toCourseSlug(form.slug)) {
        setError('A valid course slug is required.');
        return false;
      }
      if (!slugStatus.available) {
        setError('This course slug is already in use. Please choose another.');
        return false;
      }
    }
    if (targetStep === 4) {
      if (form.access_type === 'paid' && (form.price === '' || Number(form.price) < 0)) {
        setError('Please enter a valid price for a paid course.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const handleCreateDraft = async (e) => {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(4)) return;

    const toCleanList = (arr) => arr.map((s) => s.trim()).filter(Boolean);
    const toCsv = (txt) =>
      String(txt || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      slug: toCourseSlug(form.slug),
      short_description: form.short_description.trim(),
      full_description: form.full_description.trim(),
      category_id: form.category_id || null,
      difficulty_level: form.difficulty_level,
      language: form.language.trim() || 'English',
      learning_outcomes: toCleanList(form.learning_outcomes),
      prerequisites: toCleanList(form.prerequisites),
      target_audience: toCleanList(form.target_audience),
      skills: toCsv(form.skills_input),
      technologies: toCsv(form.technologies_input),
      duration: form.duration.trim() || null,
      course_format: form.course_format.trim() || 'Self-Paced',
      thumbnail_url: form.thumbnail_url.trim() || null,
      banner_url: form.banner_url.trim() || null,
      intro_video_url: form.intro_video_url.trim() || null,
      highlights: toCleanList(form.highlights),
      visibility: form.visibility,
      access_type: form.access_type,
      price: form.access_type === 'paid' && form.price !== '' ? Number(form.price) : null,
      currency: form.currency.trim() || 'INR',
      instructor_name: form.instructor_name.trim() || null,
      instructor_role: form.instructor_role.trim() || null,
      certificate_available: Boolean(form.certificate_available),
    };

    setSubmitting(true);
    setError('');
    const { data, error: createErr } = await courseBuilderService.createCourse(payload, user?.id);
    setSubmitting(false);

    if (createErr || !data) {
      setError(createErr?.message || 'Could not create course draft.');
      return;
    }

    navigate(`/admin/courses/${data.id}/builder`, { replace: true });
  };

  return (
    <div className="admin-page" style={{ maxWidth: 940 }}>
      <div className="admin-page-header" style={{ marginBottom: 20 }}>
        <div>
          <Link
            to="/admin/courses"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              color: '#046848',
              textDecoration: 'none',
              fontWeight: 600,
              marginBottom: 8,
            }}
          >
            <ArrowLeft size={15} /> Back to Courses
          </Link>
          <h1 className="admin-page-title">Create New Course</h1>
          <p className="admin-page-subtitle">
            Complete the initial setup to launch your Course Authoring Workspace in Draft mode.
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div
        className="admin-card"
        style={{
          marginBottom: 18,
          padding: '14px 18px',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 10,
        }}
      >
        {STEPS.map((s) => {
          const isCurrent = s.id === step;
          const isDone = s.id < step;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id < step || validateStep(step)) setStep(s.id);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 8,
                border: isCurrent ? '1px solid #046848' : '1px solid transparent',
                background: isCurrent ? '#ecfdf5' : 'transparent',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  background: isDone ? '#046848' : isCurrent ? '#05192d' : '#e2e8f0',
                  color: isDone || isCurrent ? '#ffffff' : '#475569',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {isDone ? <Check size={14} /> : s.id}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{s.title}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{s.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="admin-alert error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      <form onSubmit={handleCreateDraft} className="admin-card">
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 17 }}>Step 1: Course Identity</h2>

            <div>
              <label className="admin-label">Course Title *</label>
              <input
                className="admin-input"
                value={form.title}
                onChange={(e) => updateTitle(e.target.value)}
                placeholder="e.g. Applied Machine Learning with Python"
                required
              />
            </div>

            <div>
              <label className="admin-label">Course Slug *</label>
              <input
                className="admin-input"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((p) => ({ ...p, slug: toCourseSlug(e.target.value) }));
                }}
                placeholder="applied-machine-learning-python"
                required
              />
              <div style={{ fontSize: 12, marginTop: 5, color: slugStatus.available ? '#046848' : '#dc2626' }}>
                {slugStatus.checking
                  ? 'Checking slug availability...'
                  : form.slug
                  ? slugStatus.available
                    ? `Available: /courses/${form.slug}`
                    : `Slug "/courses/${form.slug}" is already taken.`
                  : 'Used in public and student URLs.'}
              </div>
            </div>

            <div>
              <label className="admin-label">Short Description</label>
              <textarea
                className="admin-input"
                rows={2}
                value={form.short_description}
                onChange={(e) => setForm((p) => ({ ...p, short_description: e.target.value }))}
                placeholder="Concise summary displayed in course catalogue cards..."
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              <div>
                <label className="admin-label">Category</label>
                <select
                  className="admin-input"
                  value={form.category_id}
                  onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}
                >
                  <option value="">Select category</option>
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
                  onChange={(e) => setForm((p) => ({ ...p, difficulty_level: e.target.value }))}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="admin-label">Course Language</label>
                <input
                  className="admin-input"
                  value={form.language}
                  onChange={(e) => setForm((p) => ({ ...p, language: e.target.value }))}
                  placeholder="English"
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 17 }}>Step 2: Course Details</h2>

            <div>
              <label className="admin-label">Full Description</label>
              <textarea
                className="admin-input"
                rows={4}
                value={form.full_description}
                onChange={(e) => setForm((p) => ({ ...p, full_description: e.target.value }))}
                placeholder="Comprehensive overview of what students will build and master..."
              />
            </div>

            <div>
              <label className="admin-label">Learning Outcomes</label>
              {form.learning_outcomes.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input
                    className="admin-input"
                    value={item}
                    onChange={(e) => updateListItem('learning_outcomes', idx, e.target.value)}
                    placeholder={`Outcome ${idx + 1}`}
                  />
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => removeListItem('learning_outcomes', idx)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => addListItem('learning_outcomes')}
              >
                <Plus size={14} /> Add Outcome
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label className="admin-label">Prerequisites</label>
                {form.prerequisites.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <input
                      className="admin-input"
                      value={item}
                      onChange={(e) => updateListItem('prerequisites', idx, e.target.value)}
                      placeholder="e.g. Basic Python syntax"
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => removeListItem('prerequisites', idx)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => addListItem('prerequisites')}
                >
                  <Plus size={14} /> Add Prerequisite
                </button>
              </div>

              <div>
                <label className="admin-label">Target Audience</label>
                {form.target_audience.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <input
                      className="admin-input"
                      value={item}
                      onChange={(e) => updateListItem('target_audience', idx, e.target.value)}
                      placeholder="e.g. Aspiring Data Scientists"
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => removeListItem('target_audience', idx)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => addListItem('target_audience')}
                >
                  <Plus size={14} /> Add Audience
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div>
                <label className="admin-label">Skills (comma-separated)</label>
                <input
                  className="admin-input"
                  value={form.skills_input}
                  onChange={(e) => setForm((p) => ({ ...p, skills_input: e.target.value }))}
                  placeholder="Data Cleaning, Modeling"
                />
              </div>
              <div>
                <label className="admin-label">Technologies (comma-separated)</label>
                <input
                  className="admin-input"
                  value={form.technologies_input}
                  onChange={(e) => setForm((p) => ({ ...p, technologies_input: e.target.value }))}
                  placeholder="Python, Pandas, Scikit-Learn"
                />
              </div>
              <div>
                <label className="admin-label">Estimated Duration</label>
                <input
                  className="admin-input"
                  value={form.duration}
                  onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
                  placeholder="e.g. 6 Hours"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 17 }}>Step 3: Course Presentation</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label className="admin-label">Course Thumbnail (PNG/JPG/WebP, max 3 MB)</label>
                <label
                  className="admin-btn admin-btn-secondary"
                  style={{ display: 'inline-flex', cursor: 'pointer', marginBottom: 10 }}
                >
                  {uploadingThumb ? <Loader2 className="spinner" size={14} /> : <Upload size={14} />}
                  <span>{uploadingThumb ? 'Uploading...' : 'Upload Thumbnail'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => handleImageUpload(e, 'thumbnail_url', 'thumbnails')}
                  />
                </label>
                {form.thumbnail_url && (
                  <img
                    src={form.thumbnail_url}
                    alt="Thumbnail preview"
                    style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 8 }}
                  />
                )}
              </div>

              <div>
                <label className="admin-label">Course Banner (PNG/JPG/WebP, max 5 MB)</label>
                <label
                  className="admin-btn admin-btn-secondary"
                  style={{ display: 'inline-flex', cursor: 'pointer', marginBottom: 10 }}
                >
                  {uploadingBanner ? <Loader2 className="spinner" size={14} /> : <Upload size={14} />}
                  <span>{uploadingBanner ? 'Uploading...' : 'Upload Banner'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => handleImageUpload(e, 'banner_url', 'banners')}
                  />
                </label>
                {form.banner_url && (
                  <img
                    src={form.banner_url}
                    alt="Banner preview"
                    style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 8 }}
                  />
                )}
              </div>
            </div>

            <div>
              <label className="admin-label">Introductory Video URL (Optional)</label>
              <input
                className="admin-input"
                type="url"
                value={form.intro_video_url}
                onChange={(e) => setForm((p) => ({ ...p, intro_video_url: e.target.value }))}
                placeholder="https://..."
              />
            </div>

            <div>
              <label className="admin-label">Course Highlights</label>
              {form.highlights.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input
                    className="admin-input"
                    value={item}
                    onChange={(e) => updateListItem('highlights', idx, e.target.value)}
                    placeholder={`Highlight ${idx + 1}`}
                  />
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => removeListItem('highlights', idx)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => addListItem('highlights')}
              >
                <Plus size={14} /> Add Highlight
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 17 }}>Step 4: Course Configuration</h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              <div>
                <label className="admin-label">Course Visibility</label>
                <select
                  className="admin-input"
                  value={form.visibility}
                  onChange={(e) => setForm((p) => ({ ...p, visibility: e.target.value }))}
                >
                  <option value="public">Public (Catalogue)</option>
                  <option value="unlisted">Unlisted (Direct Link)</option>
                  <option value="private">Private (Invite Only)</option>
                </select>
              </div>
              <div>
                <label className="admin-label">Access Type</label>
                <select
                  className="admin-input"
                  value={form.access_type}
                  onChange={(e) => setForm((p) => ({ ...p, access_type: e.target.value }))}
                >
                  <option value="free">Free</option>
                  <option value="paid">Paid (Enquiry)</option>
                  <option value="membership">Membership</option>
                  <option value="coming_soon">Coming Soon</option>
                </select>
              </div>
              {form.access_type === 'paid' && (
                <div>
                  <label className="admin-label">Price ({form.currency})</label>
                  <input
                    className="admin-input"
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="4999"
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="admin-label">Instructor Name</label>
                <input
                  className="admin-input"
                  value={form.instructor_name}
                  onChange={(e) => setForm((p) => ({ ...p, instructor_name: e.target.value }))}
                  placeholder="Instructor full name"
                />
              </div>
              <div>
                <label className="admin-label">Instructor Role / Designation</label>
                <input
                  className="admin-input"
                  value={form.instructor_role}
                  onChange={(e) => setForm((p) => ({ ...p, instructor_role: e.target.value }))}
                  placeholder="e.g. Senior AI Engineer"
                />
              </div>
            </div>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={form.certificate_available}
                onChange={(e) =>
                  setForm((p) => ({ ...p, certificate_available: e.target.checked }))
                }
              />
              <span>Certificate available upon course completion</span>
            </label>

            <div className="admin-alert info" style={{ margin: 0 }}>
              New courses are always created in <strong>Draft</strong> mode so you can finish
              authoring details before publishing.
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div
          style={{
            marginTop: 24,
            paddingTop: 16,
            borderTop: '1px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            <ArrowLeft size={14} /> Previous
          </button>

          {step < 4 ? (
            <button type="button" className="admin-btn admin-btn-primary" onClick={handleNext}>
              Next Step <ArrowRight size={14} />
            </button>
          ) : (
            <button type="submit" className="admin-btn admin-btn-primary" disabled={submitting}>
              {submitting ? <Loader2 className="spinner" size={15} /> : <CheckCircle2 size={15} />}
              <span>{submitting ? 'Creating Draft...' : 'Create Draft & Open Workspace'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
