import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit, Eye, Loader2, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import { lmsService } from '../../../services/lmsService';
import { getAppUrl } from '../../../utils/platformUrls';
import '../../styles/admin.css';

const toSlug = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const toLines = (arr) => (Array.isArray(arr) ? arr.join('\n') : '');
const fromLines = (text) =>
  String(text || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

const fromCsv = (text) =>
  String(text || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export default function AdminCourseForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    title: '',
    slug: '',
    short_description: '',
    full_description: '',
    thumbnail_url: '',
    category_id: '',
    difficulty_level: 'Beginner',
    access_type: 'free',
    price: '',
    currency: 'INR',
    duration: '',
    course_format: 'Self-Paced',
    language: 'English',
    instructor_name: '',
    instructor_role: '',
    learning_outcomes_text: '',
    prerequisites_text: '',
    skills_text: '',
    technologies_text: '',
    certificate_available: true,
    is_featured: false,
    publication_status: 'draft',
  });

  // Curriculum state (available when editing an existing saved course)
  const [modules, setModules] = useState([]);
  const [newModTitle, setNewModTitle] = useState('');
  const [newModDesc, setNewModDesc] = useState('');
  const [lessonDrafts, setLessonDrafts] = useState({});
  const [quizzes, setQuizzes] = useState([]);
  const [editingLesson, setEditingLesson] = useState(null); // { modId, ...lesson }
  const [lessonResources, setLessonResources] = useState([]);
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resType, setResType] = useState('pdf');
  const [resUploading, setResUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const [catRes, quizRes] = await Promise.all([
        courseMarketplaceService.getCategories(),
        lmsService.adminGetQuizzes(),
      ]);
      setCategories(catRes.data || []);
      setQuizzes(quizRes.data || []);

      if (isEdit) {
        const { data, error: fetchErr } = await courseMarketplaceService.adminGetCourseById(id);
        if (fetchErr || !data) {
          setError('Could not load course details.');
        } else {
          setForm({
            title: data.title || '',
            slug: data.slug || '',
            short_description: data.short_description || '',
            full_description: data.full_description || '',
            thumbnail_url: data.thumbnail_url || '',
            category_id: data.category_id || '',
            difficulty_level: data.difficulty_level || 'Beginner',
            access_type: data.access_type || 'free',
            price: data.price ?? '',
            currency: data.currency || 'INR',
            duration: data.duration || '',
            course_format: data.course_format || 'Self-Paced',
            language: data.language || 'English',
            instructor_name: data.instructor_name || '',
            instructor_role: data.instructor_role || '',
            learning_outcomes_text: toLines(data.learning_outcomes),
            prerequisites_text: toLines(data.prerequisites),
            skills_text: Array.isArray(data.skills) ? data.skills.join(', ') : '',
            technologies_text: Array.isArray(data.technologies) ? data.technologies.join(', ') : '',
            certificate_available: Boolean(data.certificate_available),
            is_featured: Boolean(data.is_featured),
            publication_status: data.publication_status || 'draft',
          });
          setModules(data.modules || []);
        }
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit]);

  const handleThumbUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    const { url, error: upErr } = await courseMarketplaceService.adminUploadThumbnail(file);
    setUploading(false);
    if (upErr) {
      setError(upErr.message || 'Thumbnail upload failed.');
      return;
    }
    setForm((prev) => ({ ...prev, thumbnail_url: url }));
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!form.title.trim()) {
      setError('Course title is required.');
      return;
    }
    const cleanSlug = toSlug(form.slug || form.title);
    if (!cleanSlug) {
      setError('Valid course slug is required.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      slug: cleanSlug,
      short_description: form.short_description.trim(),
      full_description: form.full_description.trim(),
      thumbnail_url: form.thumbnail_url.trim() || null,
      category_id: form.category_id || null,
      difficulty_level: form.difficulty_level,
      access_type: form.access_type,
      price: form.price !== '' ? Number(form.price) : null,
      currency: form.currency.trim() || 'INR',
      duration: form.duration.trim() || null,
      course_format: form.course_format.trim() || 'Self-Paced',
      language: form.language.trim() || 'English',
      instructor_name: form.instructor_name.trim() || null,
      instructor_role: form.instructor_role.trim() || null,
      learning_outcomes: fromLines(form.learning_outcomes_text),
      prerequisites: fromLines(form.prerequisites_text),
      skills: fromCsv(form.skills_text),
      technologies: fromCsv(form.technologies_text),
      certificate_available: Boolean(form.certificate_available),
      is_featured: Boolean(form.is_featured),
      publication_status: form.publication_status,
    };

    setSaving(true);
    const { data, error: saveErr } = await courseMarketplaceService.adminSaveCourse(
      payload,
      isEdit ? id : null
    );
    setSaving(false);

    if (saveErr) {
      setError(saveErr.message || 'Could not save course.');
      return;
    }

    setMessage('Course saved successfully.');
    if (!isEdit && data?.id) {
      navigate(`/admin/courses/${data.id}/edit`, { replace: true });
    }
  };

  const handleAddModule = async () => {
    if (!newModTitle.trim() || !isEdit) return;
    const { data, error: err } = await courseMarketplaceService.adminSaveModule({
      course_id: id,
      title: newModTitle.trim(),
      description: newModDesc.trim(),
      display_order: modules.length + 1,
    });
    if (!err && data) {
      setModules((prev) => [...prev, { ...data, lessons: [] }]);
      setNewModTitle('');
      setNewModDesc('');
    }
  };

  const handleDeleteModule = async (modId) => {
    const { error: err } = await courseMarketplaceService.adminDeleteModule(modId);
    if (!err) {
      setModules((prev) => prev.filter((m) => m.id !== modId));
    }
  };

  const handleAddLesson = async (modId) => {
    const draft = lessonDrafts[modId] || {};
    if (!draft.title?.trim()) return;
    const targetMod = modules.find((m) => m.id === modId);
    const { data, error: err } = await courseMarketplaceService.adminSaveLesson({
      module_id: modId,
      title: draft.title.trim(),
      description: (draft.description || '').trim(),
      lesson_type: draft.lesson_type || 'reading',
      duration: (draft.duration || '').trim() || null,
      display_order: (targetMod?.lessons?.length || 0) + 1,
      publication_status: 'published',
    });
    if (!err && data) {
      setModules((prev) =>
        prev.map((m) =>
          m.id === modId ? { ...m, lessons: [...(m.lessons || []), data] } : m
        )
      );
      setLessonDrafts((prev) => ({ ...prev, [modId]: {} }));
    }
  };

  const handleDeleteLesson = async (modId, lessonId) => {
    const { error: err } = await courseMarketplaceService.adminDeleteLesson(lessonId);
    if (!err) {
      setModules((prev) =>
        prev.map((m) =>
          m.id === modId
            ? { ...m, lessons: (m.lessons || []).filter((l) => l.id !== lessonId) }
            : m
        )
      );
    }
  };

  const openLessonEditor = async (modId, lesson) => {
    setEditingLesson({ modId, ...lesson });
    const { data } = await lmsService.adminGetLessonResources(lesson.id);
    setLessonResources(data || []);
  };

  const handleSaveLessonDetails = async (e) => {
    e.preventDefault();
    if (!editingLesson) return;
    const { data, error: err } = await courseMarketplaceService.adminSaveLesson(
      {
        title: editingLesson.title,
        description: editingLesson.description || '',
        lesson_type: editingLesson.lesson_type || 'reading',
        video_url: editingLesson.video_url || null,
        rich_content: editingLesson.rich_content || '',
        external_url: editingLesson.external_url || null,
        quiz_id: editingLesson.quiz_id || null,
        duration: editingLesson.duration || null,
        is_free_preview: Boolean(editingLesson.is_free_preview),
        publication_status: editingLesson.publication_status || 'published',
      },
      editingLesson.id
    );
    if (!err && data) {
      setModules((prev) =>
        prev.map((m) =>
          m.id === editingLesson.modId
            ? {
                ...m,
                lessons: (m.lessons || []).map((l) => (l.id === data.id ? data : l)),
              }
            : m
        )
      );
      setEditingLesson(null);
    }
  };

  const handleResourceUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingLesson) return;
    setResUploading(true);
    const { storagePath, fileSize, error: upErr } = await lmsService.adminUploadResourceFile(
      editingLesson.id,
      file
    );
    if (!upErr && storagePath) {
      const { data } = await lmsService.adminSaveResource({
        lesson_id: editingLesson.id,
        title: resTitle.trim() || file.name,
        resource_type: resType,
        file_url: storagePath,
        storage_path: storagePath,
        file_size_bytes: fileSize,
        display_order: lessonResources.length + 1,
        is_published: true,
      });
      if (data) setLessonResources((prev) => [...prev, data]);
      setResTitle('');
    } else if (upErr) {
      setError(upErr.message);
    }
    setResUploading(false);
  };

  const handleAddExternalResource = async () => {
    if (!resUrl.trim() || !editingLesson) return;
    const { data } = await lmsService.adminSaveResource({
      lesson_id: editingLesson.id,
      title: resTitle.trim() || 'External Resource',
      resource_type: 'link',
      file_url: resUrl.trim(),
      display_order: lessonResources.length + 1,
      is_published: true,
    });
    if (data) {
      setLessonResources((prev) => [...prev, data]);
      setResTitle('');
      setResUrl('');
    }
  };

  if (loading) {
    return (
      <div className="admin-page" style={{ textAlign: 'center', padding: 48 }}>
        <Loader2 className="spinner" size={24} /> Loading course...
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <Link to="/admin/courses" className="admin-btn admin-btn-secondary" style={{ marginBottom: 10, display: 'inline-flex', textDecoration: 'none' }}>
            <ArrowLeft size={15} /> Back to Courses
          </Link>
          <h1 className="admin-page-title">{isEdit ? 'Edit Course' : 'Create Course'}</h1>
        </div>
        {isEdit && form.slug && (
          <a
            href={getAppUrl(`/courses/${form.slug}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="admin-btn admin-btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            <Eye size={15} /> Preview as Student
          </a>
        )}
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 16 }}>{error}</div>}
      {message && <div className="admin-alert success" style={{ marginBottom: 16 }}>{message}</div>}

      <form onSubmit={handleSaveCourse} className="admin-card" style={{ marginBottom: 22 }}>
        <h3 style={{ marginTop: 0 }}>Course Details</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <label className="admin-label">Course Title *</label>
            <input
              className="admin-input"
              value={form.title}
              onChange={(e) => {
                const val = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  title: val,
                  slug: isEdit ? prev.slug : toSlug(val),
                }));
              }}
              required
            />
          </div>
          <div>
            <label className="admin-label">URL Slug *</label>
            <input
              className="admin-input"
              value={form.slug}
              onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="admin-label">Category</label>
            <select
              className="admin-input"
              value={form.category_id}
              onChange={(e) => setForm((prev) => ({ ...prev, category_id: e.target.value }))}
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">Skill Level</label>
            <select
              className="admin-input"
              value={form.difficulty_level}
              onChange={(e) => setForm((prev) => ({ ...prev, difficulty_level: e.target.value }))}
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Access Type</label>
            <select
              className="admin-input"
              value={form.access_type}
              onChange={(e) => setForm((prev) => ({ ...prev, access_type: e.target.value }))}
            >
              <option value="free">Free</option>
              <option value="paid">Paid</option>
              <option value="membership">Membership</option>
              <option value="coming_soon">Coming Soon</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 8 }}>
            <div>
              <label className="admin-label">Price (Metadata)</label>
              <input
                type="number"
                className="admin-input"
                placeholder="Optional"
                value={form.price}
                onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
              />
            </div>
            <div>
              <label className="admin-label">Currency</label>
              <input
                className="admin-input"
                value={form.currency}
                onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="admin-label">Duration</label>
            <input
              className="admin-input"
              placeholder="e.g., 2 Months"
              value={form.duration}
              onChange={(e) => setForm((prev) => ({ ...prev, duration: e.target.value }))}
            />
          </div>
          <div>
            <label className="admin-label">Publication Status</label>
            <select
              className="admin-input"
              value={form.publication_status}
              onChange={(e) => setForm((prev) => ({ ...prev, publication_status: e.target.value }))}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Instructor Name</label>
            <input
              className="admin-input"
              value={form.instructor_name}
              onChange={(e) => setForm((prev) => ({ ...prev, instructor_name: e.target.value }))}
            />
          </div>
          <div>
            <label className="admin-label">Thumbnail URL</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="admin-input"
                placeholder="https://... or upload"
                value={form.thumbnail_url}
                onChange={(e) => setForm((prev) => ({ ...prev, thumbnail_url: e.target.value }))}
              />
              <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                <Upload size={14} /> {uploading ? '...' : 'Upload'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleThumbUpload}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <label className="admin-label">Short Description</label>
          <textarea
            rows={2}
            className="admin-input"
            value={form.short_description}
            onChange={(e) => setForm((prev) => ({ ...prev, short_description: e.target.value }))}
          />
        </div>

        <div style={{ marginTop: 14 }}>
          <label className="admin-label">Full Description</label>
          <textarea
            rows={3}
            className="admin-input"
            value={form.full_description}
            onChange={(e) => setForm((prev) => ({ ...prev, full_description: e.target.value }))}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
          <div>
            <label className="admin-label">Learning Outcomes (one per line)</label>
            <textarea
              rows={4}
              className="admin-input"
              value={form.learning_outcomes_text}
              onChange={(e) => setForm((prev) => ({ ...prev, learning_outcomes_text: e.target.value }))}
            />
          </div>
          <div>
            <label className="admin-label">Prerequisites (one per line)</label>
            <textarea
              rows={4}
              className="admin-input"
              value={form.prerequisites_text}
              onChange={(e) => setForm((prev) => ({ ...prev, prerequisites_text: e.target.value }))}
            />
          </div>
          <div>
            <label className="admin-label">Skills (comma-separated)</label>
            <input
              className="admin-input"
              value={form.skills_text}
              onChange={(e) => setForm((prev) => ({ ...prev, skills_text: e.target.value }))}
            />
          </div>
          <div>
            <label className="admin-label">Technologies (comma-separated)</label>
            <input
              className="admin-input"
              value={form.technologies_text}
              onChange={(e) => setForm((prev) => ({ ...prev, technologies_text: e.target.value }))}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 20, marginTop: 14 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => setForm((prev) => ({ ...prev, is_featured: e.target.checked }))}
            />
            Featured Course
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={form.certificate_available}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, certificate_available: e.target.checked }))
              }
            />
            Certificate Available
          </label>
        </div>

        <div style={{ marginTop: 18 }}>
          <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto' }} disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : isEdit ? 'Save Course' : 'Create Course & Add Curriculum'}
          </button>
        </div>
      </form>

      {/* Curriculum Manager */}
      {isEdit && (
        <section className="admin-card">
          <h3 style={{ marginTop: 0 }}>Curriculum Modules & Lessons</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr auto', gap: 8, marginBottom: 18 }}>
            <input
              className="admin-input"
              placeholder="New module title..."
              value={newModTitle}
              onChange={(e) => setNewModTitle(e.target.value)}
            />
            <input
              className="admin-input"
              placeholder="Module description (optional)..."
              value={newModDesc}
              onChange={(e) => setNewModDesc(e.target.value)}
            />
            <button type="button" className="admin-btn admin-btn-primary" style={{ width: 'auto' }} onClick={handleAddModule}>
              <Plus size={15} /> Add Module
            </button>
          </div>

          {modules.map((mod, idx) => {
            const draft = lessonDrafts[mod.id] || {};
            return (
              <div
                key={mod.id}
                style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: 10,
                  padding: 14,
                  marginBottom: 12,
                  background: '#f9fafb',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div>
                    <strong>
                      Module {idx + 1}: {mod.title}
                    </strong>
                    {mod.description && (
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{mod.description}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="admin-action-btn"
                    onClick={() => handleDeleteModule(mod.id)}
                    title="Delete module"
                  >
                    <Trash2 size={15} color="#dc2626" />
                  </button>
                </div>

                {(mod.lessons || []).map((lesson, lIdx) => (
                  <div
                    key={lesson.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: 8,
                      padding: '8px 12px',
                      marginBottom: 6,
                      fontSize: 13,
                    }}
                  >
                    <span>
                      {lIdx + 1}. <strong>{lesson.title}</strong>{' '}
                      <small style={{ color: '#6b7280' }}>({lesson.lesson_type})</small>
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="admin-action-btn"
                        title="Edit lesson content & resources"
                        onClick={() => openLessonEditor(mod.id, lesson)}
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => handleDeleteLesson(mod.id, lesson.id)}
                      >
                        <Trash2 size={14} color="#dc2626" />
                      </button>
                    </div>
                  </div>
                ))}

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 120px auto', gap: 8, marginTop: 10 }}>
                  <input
                    className="admin-input"
                    placeholder="Lesson title..."
                    value={draft.title || ''}
                    onChange={(e) =>
                      setLessonDrafts((prev) => ({
                        ...prev,
                        [mod.id]: { ...draft, title: e.target.value },
                      }))
                    }
                  />
                  <input
                    className="admin-input"
                    placeholder="Lesson description..."
                    value={draft.description || ''}
                    onChange={(e) =>
                      setLessonDrafts((prev) => ({
                        ...prev,
                        [mod.id]: { ...draft, description: e.target.value },
                      }))
                    }
                  />
                  <select
                    className="admin-input"
                    value={draft.lesson_type || 'reading'}
                    onChange={(e) =>
                      setLessonDrafts((prev) => ({
                        ...prev,
                        [mod.id]: { ...draft, lesson_type: e.target.value },
                      }))
                    }
                  >
                    <option value="reading">Reading</option>
                    <option value="video">Video</option>
                    <option value="pdf">PDF</option>
                    <option value="presentation">Presentation</option>
                    <option value="external_resource">External Link</option>
                    <option value="quiz">Quiz</option>
                    <option value="exercise">Exercise</option>
                    <option value="project">Project</option>
                  </select>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => handleAddLesson(mod.id)}
                  >
                    <Plus size={14} /> Add Lesson
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Lesson Content & Resources Drawer */}
      {editingLesson && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.55)',
            zIndex: 2000,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setEditingLesson(null);
          }}
        >
          <aside style={{ width: 'min(680px, 100%)', background: '#f8fafc', height: '100%', overflowY: 'auto', padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0 }}>Edit Lesson Content</h2>
              <button className="admin-icon-btn" onClick={() => setEditingLesson(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveLessonDetails} className="admin-card" style={{ marginBottom: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="admin-label">Lesson Title *</label>
                  <input
                    className="admin-input"
                    value={editingLesson.title || ''}
                    onChange={(e) => setEditingLesson((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="admin-label">Lesson Type</label>
                  <select
                    className="admin-input"
                    value={editingLesson.lesson_type || 'reading'}
                    onChange={(e) => setEditingLesson((p) => ({ ...p, lesson_type: e.target.value }))}
                  >
                    <option value="reading">Text / Article</option>
                    <option value="video">Video</option>
                    <option value="pdf">PDF Document</option>
                    <option value="presentation">Presentation</option>
                    <option value="external_resource">External Resource</option>
                    <option value="quiz">Quiz Assessment</option>
                    <option value="exercise">Coding Exercise</option>
                    <option value="project">Practical Project</option>
                  </select>
                </div>
                <div>
                  <label className="admin-label">Duration</label>
                  <input
                    className="admin-input"
                    placeholder="e.g., 15 min"
                    value={editingLesson.duration || ''}
                    onChange={(e) => setEditingLesson((p) => ({ ...p, duration: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="admin-label">Status</label>
                  <select
                    className="admin-input"
                    value={editingLesson.publication_status || 'published'}
                    onChange={(e) => setEditingLesson((p) => ({ ...p, publication_status: e.target.value }))}
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              {editingLesson.lesson_type === 'video' && (
                <div style={{ marginTop: 10 }}>
                  <label className="admin-label">Video URL (YouTube, Vimeo, or MP4/WebM)</label>
                  <input
                    className="admin-input"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={editingLesson.video_url || ''}
                    onChange={(e) => setEditingLesson((p) => ({ ...p, video_url: e.target.value }))}
                  />
                </div>
              )}

              {editingLesson.lesson_type === 'quiz' && (
                <div style={{ marginTop: 10 }}>
                  <label className="admin-label">Linked Quiz</label>
                  <select
                    className="admin-input"
                    value={editingLesson.quiz_id || ''}
                    onChange={(e) => setEditingLesson((p) => ({ ...p, quiz_id: e.target.value }))}
                  >
                    <option value="">Select Quiz...</option>
                    {quizzes.map((q) => (
                      <option key={q.id} value={q.id}>{q.title}</option>
                    ))}
                  </select>
                </div>
              )}

              {['pdf', 'presentation', 'external_resource'].includes(editingLesson.lesson_type) && (
                <div style={{ marginTop: 10 }}>
                  <label className="admin-label">Document / Presentation / External URL</label>
                  <input
                    className="admin-input"
                    placeholder="https://..."
                    value={editingLesson.external_url || ''}
                    onChange={(e) => setEditingLesson((p) => ({ ...p, external_url: e.target.value }))}
                  />
                </div>
              )}

              <div style={{ marginTop: 10 }}>
                <label className="admin-label">Short Description</label>
                <input
                  className="admin-input"
                  value={editingLesson.description || ''}
                  onChange={(e) => setEditingLesson((p) => ({ ...p, description: e.target.value }))}
                />
              </div>

              <div style={{ marginTop: 10 }}>
                <label className="admin-label">Rich Lesson Content (Markdown Supported)</label>
                <textarea
                  rows={7}
                  className="admin-input"
                  value={editingLesson.rich_content || ''}
                  onChange={(e) => setEditingLesson((p) => ({ ...p, rich_content: e.target.value }))}
                />
              </div>

              <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto', marginTop: 12 }}>
                Save Lesson Content
              </button>
            </form>

            <div className="admin-card">
              <h3 style={{ marginTop: 0 }}>Lesson Resources</h3>
              {lessonResources.map((r) => (
                <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
                  <span><strong>{r.title}</strong> ({r.resource_type})</span>
                  <button
                    type="button"
                    className="admin-action-btn"
                    onClick={async () => {
                      await lmsService.adminDeleteResource(r);
                      setLessonResources((prev) => prev.filter((x) => x.id !== r.id));
                    }}
                  >
                    <Trash2 size={14} color="#dc2626" />
                  </button>
                </div>
              ))}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 8, marginTop: 12 }}>
                <input
                  className="admin-input"
                  placeholder="Resource title..."
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                />
                <select className="admin-input" value={resType} onChange={(e) => setResType(e.target.value)}>
                  <option value="pdf">PDF</option>
                  <option value="document">Document</option>
                  <option value="presentation">Slides</option>
                  <option value="zip">ZIP</option>
                  <option value="code">Code</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> {resUploading ? 'Uploading...' : 'Upload File'}
                  <input type="file" onChange={handleResourceUpload} style={{ display: 'none' }} />
                </label>
                <input
                  className="admin-input"
                  style={{ flex: 1 }}
                  placeholder="Or paste external link URL..."
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                />
                <button type="button" className="admin-btn admin-btn-secondary" onClick={handleAddExternalResource}>
                  Add Link
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
