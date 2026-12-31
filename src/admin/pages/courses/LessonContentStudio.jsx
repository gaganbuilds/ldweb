import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Menu,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCourseAutosave } from '../../hooks/useCourseAutosave';
import {
  convertLegacyToHtml,
  detectVideoProvider,
  isValidHttpUrl,
  lessonContentService,
  sanitizeLessonHtml,
  validateLessonContent,
} from '../../../services/lessonContentService';
import { courseResourceLibraryService } from '../../../services/courseResourceLibraryService';
import { courseAssessmentService } from '../../../services/courseAssessmentService';
import { courseExerciseService } from '../../../services/courseExerciseService';
import { courseProjectService } from '../../../services/courseProjectService';
import WordDocumentEditor from '../../components/WordDocumentEditor';
import LessonContentRenderer from '../../../components/LessonContentRenderer';
import ResourceLibrarySelectorModal from '../../components/ResourceLibrarySelectorModal';
import '../../styles/admin.css';

export default function LessonContentStudio() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [activeModule, setActiveModule] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [resources, setResources] = useState([]);
  const [htmlContent, setHtmlContent] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(true);

  const [previewMode, setPreviewMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [libraryModalOpen, setLibraryModalOpen] = useState(false);
  const [courseQuizzes, setCourseQuizzes] = useState([]);
  const [courseExercises, setCourseExercises] = useState([]);
  const [courseProjects, setCourseProjects] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadingSub, setUploadingSub] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setLoadError('');
      setPreviewMode(false);
      const res = await lessonContentService.getStudioData(courseId, lessonId);
      if (!active) return;
      if (res.error || !res.data) {
        setLoadError(res.error?.message || 'Could not load lesson studio.');
        setLoading(false);
        return;
      }
      const { course: c, modules: mods, activeModule: mod, lesson: l, resources: r } = res.data;
      setCourse(c);
      setModules(mods);
      setActiveModule(mod);
      setLesson(l);
      setResources(r);
      courseAssessmentService.getAssessmentDashboardData({ courseId }).then((qRes) => {
        setCourseQuizzes(qRes.assessments || []);
      });
      courseExerciseService.getExerciseDashboardData({ courseId }).then((eRes) => {
        setCourseExercises(eRes.exercises || []);
      });
      courseProjectService.getProjectDashboardData({ courseId }).then((pRes) => {
        setCourseProjects(pRes.projects || []);
      });

      const converted = convertLegacyToHtml(l.rich_content);
      setHtmlContent(converted);
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [courseId, lessonId]);

  const handlePersist = useCallback(
    async (snapshot) => {
      if (!snapshot?.lesson?.id) return { error: new Error('Invalid lesson.') };
      const l = snapshot.lesson;
      const richContent = sanitizeLessonHtml(snapshot.htmlContent ?? l.rich_content ?? '');

      return lessonContentService.saveLessonContent(l.id, {
        title: l.title,
        short_description: l.short_description ?? l.description ?? '',
        estimated_duration: l.estimated_duration ?? l.duration ?? '',
        publication_status: l.publication_status || 'published',
        is_free_preview: Boolean(l.is_free_preview),
        is_required: l.is_required ?? true,
        rich_content: richContent,
        video_url: l.video_url || '',
        video_provider: l.video_provider || detectVideoProvider(l.video_url),
        video_title: l.video_title || '',
        video_chapters: Array.isArray(l.video_chapters) ? l.video_chapters : [],
        transcript_text: l.transcript_text || '',
        subtitle_path: l.subtitle_path || null,
        external_url: l.external_url || '',
        quiz_id: l.quiz_id || null,
        exercise_id: l.exercise_id || null,
        project_id: l.project_id || null,
        content_meta: l.content_meta || {},
      });
    },
    []
  );

  const autosave = useCourseAutosave({
    onSave: handlePersist,
    scopeKey: lessonId,
    debounceMs: 1600,
    enabled: Boolean(lesson),
  });

  const updateLessonField = (field, value) => {
    setLesson((prev) => {
      if (!prev) return null;
      const nextLesson = { ...prev, [field]: value };
      autosave.scheduleAutosave({ lesson: nextLesson, htmlContent });
      return nextLesson;
    });
  };

  const updateMetaField = (metaKey, value) => {
    setLesson((prev) => {
      if (!prev) return null;
      const nextLesson = {
        ...prev,
        content_meta: { ...(prev.content_meta || {}), [metaKey]: value },
      };
      autosave.scheduleAutosave({ lesson: nextLesson, htmlContent });
      return nextLesson;
    });
  };

  const handleHtmlChange = (nextHtml) => {
    setHtmlContent(nextHtml);
    setLesson((prev) => {
      if (!prev) return null;
      const nextLesson = { ...prev, rich_content: nextHtml };
      autosave.scheduleAutosave({ lesson: nextLesson, htmlContent: nextHtml });
      return nextLesson;
    });
  };

  const flatLessons = useMemo(() => modules.flatMap((m) => m.lessons || []), [modules]);
  const activeIdx = flatLessons.findIndex((l) => l.id === lessonId);
  const prevLesson = activeIdx > 0 ? flatLessons[activeIdx - 1] : null;
  const nextLesson =
    activeIdx >= 0 && activeIdx < flatLessons.length - 1 ? flatLessons[activeIdx + 1] : null;

  const navigateTo = (targetUrl) => {
    if (autosave.hasUnsavedChanges) {
      if (!window.confirm('You have unsaved changes. Leave this lesson without saving?')) {
        return;
      }
    }
    navigate(targetUrl);
  };

  const handleFileAttach = async (e, kind) => {
    const file = e.target.files?.[0];
    if (!file || !lesson) return;
    setUploadError('');
    setUploadingFile(true);
    const { data, error } = await lessonContentService.attachPrimaryFileResource(
      lesson.id,
      file,
      kind
    );
    setUploadingFile(false);
    if (error || !data) {
      setUploadError(error?.message || 'File upload failed.');
      return;
    }
    setResources((prev) => [data, ...prev]);
  };

  const handleSubtitleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !lesson) return;
    setUploadError('');
    setUploadingSub(true);
    const up = await lessonContentService.uploadPrivateAsset(lesson.id, file, 'subtitle');
    setUploadingSub(false);
    if (up.error) {
      setUploadError(up.error.message || 'Subtitle upload failed.');
      return;
    }
    updateLessonField('subtitle_path', up.storagePath);
  };

  const handleRemoveResource = async (res) => {
    const { error } = res.asset_id
      ? await courseResourceLibraryService.detachResourceFromLesson(res.id)
      : await lessonContentService.deleteResource(res);
    if (!error) {
      setResources((prev) => prev.filter((r) => r.id !== res.id));
    }
  };

  if (loading) {
    return (
      <div className="admin-page" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Loader2 className="spinner" size={18} /> Loading Lesson Content Studio...
      </div>
    );
  }

  if (loadError || !lesson || !course) {
    return (
      <div className="admin-page">
        <div className="admin-alert error" style={{ marginBottom: 14 }}>
          {loadError || 'Lesson not found.'}
        </div>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => navigate(`/admin/courses/${courseId}/builder?section=curriculum`)}
        >
          <ArrowLeft size={14} /> Back to Curriculum
        </button>
      </div>
    );
  }

  const validation = validateLessonContent(
    {
      ...lesson,
      rich_content: sanitizeLessonHtml(htmlContent),
    },
    resources
  );
  const chapters = Array.isArray(lesson.video_chapters) ? lesson.video_chapters : [];
  const contentMeta = lesson.content_meta || {};

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
      {/* Top Studio Header */}
      <header
        style={{
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          padding: '10px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle curriculum sidebar"
          >
            {sidebarOpen ? <X size={15} /> : <Menu size={15} />}
          </button>

          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() =>
              navigateTo(`/admin/courses/${courseId}/builder?section=curriculum`)
            }
          >
            <ArrowLeft size={14} /> Curriculum
          </button>

          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>
              {course.title} · {activeModule?.title}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 15.5, color: '#05192d' }}>{lesson.title}</strong>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '2px 7px',
                  borderRadius: 999,
                  background: '#ecfdf5',
                  color: '#046848',
                }}
              >
                {lesson.lesson_type.replace('_', ' ')}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: '#64748b' }}>
            {autosave.saveStatus === 'saving' && 'Saving...'}
            {autosave.saveStatus === 'dirty' && 'Unsaved changes'}
            {autosave.saveStatus === 'saved' &&
              autosave.lastSavedAt &&
              `Saved ${autosave.lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
            {autosave.saveStatus === 'error' && (
              <span style={{ color: '#dc2626' }}>
                {autosave.saveError}{' '}
                <button
                  type="button"
                  onClick={autosave.retrySave}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#046848',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                  }}
                >
                  Retry
                </button>
              </span>
            )}
          </span>

          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => setSettingsOpen((v) => !v)}
          >
            {settingsOpen ? 'Hide Settings' : 'Show Settings'}
          </button>

          <button
            type="button"
            className={`admin-btn ${previewMode ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setPreviewMode((v) => !v)}
          >
            <Eye size={14} /> {previewMode ? 'Exit Preview' : 'Preview'}
          </button>

          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={autosave.saveStatus === 'saving'}
            onClick={() => autosave.saveNow({ lesson, htmlContent })}
          >
            <Save size={14} /> Save
          </button>
        </div>
      </header>

      {/* Studio Body */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: settingsOpen ? '240px minmax(0, 1fr) 280px' : '240px minmax(0, 1fr)',
          maxWidth: 1480,
          width: '100%',
          margin: '0 auto',
        }}
      >
        {/* Left Curriculum Navigation */}
        <aside
          className={sidebarOpen ? '' : 'ld-builder-sidebar-desktop'}
          style={{
            background: '#ffffff',
            borderRight: '1px solid #e2e8f0',
            padding: 14,
            overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              style={{ flex: 1, fontSize: 12, padding: '6px 8px' }}
              disabled={!prevLesson}
              onClick={() =>
                prevLesson &&
                navigateTo(`/admin/courses/${courseId}/lessons/${prevLesson.id}/content`)
              }
            >
              <ArrowLeft size={13} /> Prev
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              style={{ flex: 1, fontSize: 12, padding: '6px 8px' }}
              disabled={!nextLesson}
              onClick={() =>
                nextLesson &&
                navigateTo(`/admin/courses/${courseId}/lessons/${nextLesson.id}/content`)
              }
            >
              Next <ArrowRight size={13} />
            </button>
          </div>

          {modules.map((mod, mIdx) => (
            <div key={mod.id} style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                M{mIdx + 1}: {mod.title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {(mod.lessons || []).map((l) => {
                  const isCurrent = l.id === lessonId;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() =>
                        navigateTo(`/admin/courses/${courseId}/lessons/${l.id}/content`)
                      }
                      style={{
                        textAlign: 'left',
                        padding: '7px 9px',
                        borderRadius: 7,
                        border: 'none',
                        background: isCurrent ? '#05192d' : 'transparent',
                        color: isCurrent ? '#ffffff' : '#334155',
                        fontSize: 12.5,
                        fontWeight: isCurrent ? 600 : 500,
                        cursor: 'pointer',
                      }}
                    >
                      {l.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        {/* Center Main Content Editor / Preview */}
        <main style={{ padding: '20px 24px 48px', minWidth: 0 }}>
          {uploadError && (
            <div className="admin-alert error" style={{ marginBottom: 14 }}>
              {uploadError}
            </div>
          )}

          {previewMode ? (
            <LessonContentRenderer
              lesson={{
                ...lesson,
                rich_content: sanitizeLessonHtml(htmlContent),
              }}
              resources={resources}
              isPreview={true}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Prominent Document Title Field */}
              <div className="admin-card" style={{ padding: '14px 18px' }}>
                <label className="admin-label" style={{ marginBottom: 4 }}>
                  Lesson Title
                </label>
                <input
                  className="admin-input"
                  style={{ fontSize: 20, fontWeight: 700, padding: '8px 12px', color: '#05192d' }}
                  value={lesson.title || ''}
                  onChange={(e) => updateLessonField('title', e.target.value)}
                  placeholder="Enter lesson title..."
                />
              </div>
              {/* Video Lesson Editor */}
              {lesson.lesson_type === 'video' && (
                <>
                  <div className="admin-card" style={{ padding: 18 }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Video Source</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px', gap: 10, marginBottom: 12 }}>
                      <div>
                        <label className="admin-label">Video URL (YouTube, Vimeo, or MP4) *</label>
                        <input
                          className="admin-input"
                          type="url"
                          value={lesson.video_url || ''}
                          onChange={(e) => {
                            const url = e.target.value;
                            updateLessonField('video_url', url);
                            updateLessonField('video_provider', detectVideoProvider(url));
                          }}
                          placeholder="https://www.youtube.com/watch?v=..."
                        />
                      </div>
                      <div>
                        <label className="admin-label">Provider</label>
                        <select
                          className="admin-input"
                          value={lesson.video_provider || 'youtube'}
                          onChange={(e) => updateLessonField('video_provider', e.target.value)}
                        >
                          <option value="youtube">YouTube</option>
                          <option value="vimeo">Vimeo</option>
                          <option value="direct">Direct MP4</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ marginBottom: 12 }}>
                      <label className="admin-label">Video Title (Optional)</label>
                      <input
                        className="admin-input"
                        value={lesson.video_title || ''}
                        onChange={(e) => updateLessonField('video_title', e.target.value)}
                      />
                    </div>

                    {lesson.video_url && (
                      <LessonContentRenderer
                        lesson={{ ...lesson, video_chapters: [], transcript_text: '', rich_content: '' }}
                        isPreview={false}
                      />
                    )}
                  </div>

                  {/* Video Chapters */}
                  <div className="admin-card" style={{ padding: 18 }}>
                    <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Video Chapters</h3>
                    {chapters.map((ch, idx) => (
                      <div
                        key={idx}
                        style={{ display: 'grid', gridTemplateColumns: '95px 1fr 1fr auto', gap: 8, marginBottom: 8 }}
                      >
                        <input
                          className="admin-input"
                          value={ch.timestamp || ''}
                          onChange={(e) => {
                            const next = chapters.map((c, i) =>
                              i === idx ? { ...c, timestamp: e.target.value } : c
                            );
                            updateLessonField('video_chapters', next);
                          }}
                          placeholder="00:00"
                        />
                        <input
                          className="admin-input"
                          value={ch.title || ''}
                          onChange={(e) => {
                            const next = chapters.map((c, i) =>
                              i === idx ? { ...c, title: e.target.value } : c
                            );
                            updateLessonField('video_chapters', next);
                          }}
                          placeholder="Chapter title"
                        />
                        <input
                          className="admin-input"
                          value={ch.description || ''}
                          onChange={(e) => {
                            const next = chapters.map((c, i) =>
                              i === idx ? { ...c, description: e.target.value } : c
                            );
                            updateLessonField('video_chapters', next);
                          }}
                          placeholder="Short description"
                        />
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() =>
                            updateLessonField(
                              'video_chapters',
                              chapters.filter((_, i) => i !== idx)
                            )
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() =>
                        updateLessonField('video_chapters', [
                          ...chapters,
                          { timestamp: '00:00', title: '', description: '' },
                        ])
                      }
                    >
                      <Plus size={14} /> Add Chapter
                    </button>
                  </div>

                  {/* Transcript & Subtitles */}
                  <div className="admin-card" style={{ padding: 18 }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Subtitles & Transcript</h3>
                    <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                      <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer' }}>
                        {uploadingSub ? <Loader2 className="spinner" size={14} /> : <Upload size={14} />}
                        <span>{lesson.subtitle_path ? 'Replace VTT/SRT' : 'Upload VTT/SRT'}</span>
                        <input type="file" accept=".vtt,.srt" hidden onChange={handleSubtitleUpload} />
                      </label>
                      {lesson.subtitle_path && (
                        <span style={{ fontSize: 12, color: '#046848' }}>Subtitle file attached</span>
                      )}
                    </div>
                    <label className="admin-label">Transcript Text</label>
                    <textarea
                      className="admin-input"
                      rows={5}
                      value={lesson.transcript_text || ''}
                      onChange={(e) => updateLessonField('transcript_text', e.target.value)}
                      placeholder="Paste full video transcript..."
                    />
                  </div>
                </>
              )}

              {/* PDF & Presentation Editor */}
              {(lesson.lesson_type === 'pdf' || lesson.lesson_type === 'presentation') && (
                <div className="admin-card" style={{ padding: 18 }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>
                    {lesson.lesson_type === 'pdf' ? 'PDF Document' : 'Presentation File'}
                  </h3>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                    <label className="admin-btn admin-btn-primary" style={{ cursor: 'pointer' }}>
                      {uploadingFile ? <Loader2 className="spinner" size={14} /> : <Upload size={14} />}
                      <span>
                        {resources.length > 0
                          ? 'Upload Replacement File'
                          : lesson.lesson_type === 'pdf'
                          ? 'Upload PDF (max 25 MB)'
                          : 'Upload PDF / PPT / PPTX'}
                      </span>
                      <input
                        type="file"
                        accept={lesson.lesson_type === 'pdf' ? '.pdf' : '.pdf,.ppt,.pptx'}
                        hidden
                        onChange={(e) => handleFileAttach(e, lesson.lesson_type)}
                      />
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={contentMeta.allow_download !== false}
                        onChange={(e) => updateMetaField('allow_download', e.target.checked)}
                      />
                      <span>Allow student download</span>
                    </label>
                  </div>

                  {resources.map((res) => (
                    <div
                      key={res.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1px solid #e2e8f0',
                        marginBottom: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FileText size={16} color="#046848" />
                        <div>
                          <strong style={{ display: 'block', fontSize: 13.5 }}>{res.title}</strong>
                          {res.file_size_bytes ? (
                            <small style={{ color: '#64748b' }}>
                              {(res.file_size_bytes / 1024 / 1024).toFixed(2)} MB · Private Storage
                            </small>
                          ) : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => handleRemoveResource(res)}
                        style={{ color: '#dc2626' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* External Resource Editor */}
              {lesson.lesson_type === 'external_resource' && (
                <div className="admin-card" style={{ padding: 18 }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>External Learning Resource</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: 10, marginBottom: 12 }}>
                    <div>
                      <label className="admin-label">Resource URL *</label>
                      <input
                        className="admin-input"
                        type="url"
                        value={lesson.external_url || ''}
                        onChange={(e) => updateLessonField('external_url', e.target.value)}
                        placeholder="https://docs.python.org/..."
                      />
                    </div>
                    <div>
                      <label className="admin-label">Category</label>
                      <select
                        className="admin-input"
                        value={contentMeta.resource_category || 'Article'}
                        onChange={(e) => updateMetaField('resource_category', e.target.value)}
                      >
                        <option value="Article">Article</option>
                        <option value="Documentation">Documentation</option>
                        <option value="Tutorial">Tutorial</option>
                        <option value="Video">Video</option>
                        <option value="Repository">Repository</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px', gap: 10, marginBottom: 12 }}>
                    <div>
                      <label className="admin-label">Resource Display Title</label>
                      <input
                        className="admin-input"
                        value={contentMeta.resource_title || ''}
                        onChange={(e) => updateMetaField('resource_title', e.target.value)}
                        placeholder={lesson.title}
                      />
                    </div>
                    <div>
                      <label className="admin-label">Est. Reading Time</label>
                      <input
                        className="admin-input"
                        value={contentMeta.reading_time || ''}
                        onChange={(e) => updateMetaField('reading_time', e.target.value)}
                        placeholder="10 min"
                      />
                    </div>
                  </div>
                  <label className="admin-label">Resource Description</label>
                  <textarea
                    className="admin-input"
                    rows={3}
                    value={contentMeta.resource_description || ''}
                    onChange={(e) => updateMetaField('resource_description', e.target.value)}
                  />
                  {lesson.external_url && isValidHttpUrl(lesson.external_url) && (
                    <div style={{ marginTop: 12 }}>
                      <a
                        href={lesson.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="admin-btn admin-btn-secondary"
                        style={{ textDecoration: 'none' }}
                      >
                        Test Link Safely
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Quiz Assessment Link */}
              {lesson.lesson_type === 'quiz' && (
                <div className="admin-card" style={{ padding: 18 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Linked Quiz / Assessment</h3>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      className="admin-input"
                      style={{ flex: 1, minWidth: 220 }}
                      value={lesson.quiz_id || ''}
                      onChange={(e) => updateLessonField('quiz_id', e.target.value || null)}
                    >
                      <option value="">Select an assessment...</option>
                      {courseQuizzes.map((qz) => (
                        <option key={qz.id} value={qz.id}>
                          {qz.title} ({qz.question_count} questions)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => navigate(`/admin/assessments/new?courseId=${courseId}`)}
                    >
                      <Plus size={14} /> Create New Assessment
                    </button>
                  </div>
                </div>
              )}

              {/* Practical Exercise Link */}
              {lesson.lesson_type === 'exercise' && (
                <div className="admin-card" style={{ padding: 18 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Linked Practical Exercise</h3>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      className="admin-input"
                      style={{ flex: 1, minWidth: 220 }}
                      value={lesson.exercise_id || ''}
                      onChange={(e) => updateLessonField('exercise_id', e.target.value || null)}
                    >
                      <option value="">Select an exercise...</option>
                      {courseExercises.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.title} ({ex.exercise_type.replace('_', ' ')})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => navigate(`/admin/exercises/new?courseId=${courseId}`)}
                    >
                      <Plus size={14} /> Create New Exercise
                    </button>
                  </div>
                </div>
              )}

              {/* Linked Project */}
              {lesson.lesson_type === 'project' && (
                <div className="admin-card" style={{ padding: 18 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Linked Course Project</h3>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      className="admin-input"
                      style={{ flex: 1, minWidth: 220 }}
                      value={lesson.project_id || ''}
                      onChange={(e) => updateLessonField('project_id', e.target.value || null)}
                    >
                      <option value="">Select a project...</option>
                      {courseProjects.map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.title} ({pr.publication_status})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => navigate(`/admin/projects/new?courseId=${courseId}`)}
                    >
                      <Plus size={14} /> Create New Project
                    </button>
                  </div>
                </div>
              )}

              {/* Word-Style WYSIWYG Document Editor (Primary for Reading/Exercise/Project, Accompanying notes for others) */}
              <div>
                <h3 style={{ margin: '0 0 10px', fontSize: 15.5, color: '#05192d' }}>
                  {['reading', 'exercise', 'project'].includes(lesson.lesson_type)
                    ? 'Lesson Document'
                    : 'Accompanying Explanation & Notes (Optional)'}
                </h3>
                <WordDocumentEditor
                  lessonId={lesson.id}
                  value={htmlContent}
                  onChange={handleHtmlChange}
                />
              </div>

              {/* Lesson Resource Attachments & Library Reuse */}
              <div className="admin-card" style={{ padding: 18 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <h3 style={{ margin: 0, fontSize: 15.5 }}>Lesson Resource Attachments</h3>
                    <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                      Reuse files from the Resource Library without duplicating storage.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => setLibraryModalOpen(true)}
                  >
                    <Plus size={14} /> Attach From Resource Library
                  </button>
                </div>

                {resources.length === 0 ? (
                  <div style={{ fontSize: 13, color: '#64748b' }}>
                    No resources attached to this lesson yet.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {resources.map((res) => (
                      <div
                        key={res.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '9px 12px',
                          borderRadius: 8,
                          border: '1px solid #e2e8f0',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <FileText size={15} color="#046848" />
                          <div>
                            <strong style={{ display: 'block', fontSize: 13 }}>{res.title}</strong>
                            <small style={{ color: '#64748b' }}>
                              {res.asset_id ? 'Shared Library Asset' : 'Direct Lesson File'}
                            </small>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="admin-action-btn"
                          onClick={() => handleRemoveResource(res)}
                          title={res.asset_id ? 'Detach from lesson' : 'Remove resource'}
                          style={{ color: '#dc2626' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        {/* Right Settings & Completeness Panel */}
        {settingsOpen && (
          <aside
          style={{
            background: '#ffffff',
            borderLeft: '1px solid #e2e8f0',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <h3 style={{ margin: 0, fontSize: 14.5, color: '#05192d' }}>Lesson Settings</h3>

          <div>
            <label className="admin-label">Lesson Title</label>
            <input
              className="admin-input"
              value={lesson.title || ''}
              onChange={(e) => updateLessonField('title', e.target.value)}
            />
          </div>

          <div>
            <label className="admin-label">Estimated Duration</label>
            <input
              className="admin-input"
              value={lesson.estimated_duration || lesson.duration || ''}
              onChange={(e) => updateLessonField('estimated_duration', e.target.value)}
              placeholder="e.g. 15 min"
            />
          </div>

          <div>
            <label className="admin-label">Publication Status</label>
            <select
              className="admin-input"
              value={lesson.publication_status || 'published'}
              onChange={(e) => updateLessonField('publication_status', e.target.value)}
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={Boolean(lesson.is_free_preview)}
              onChange={(e) => updateLessonField('is_free_preview', e.target.checked)}
            />
            <span>Free Preview</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={lesson.is_required ?? true}
              onChange={(e) => updateLessonField('is_required', e.target.checked)}
            />
            <span>Required for completion</span>
          </label>

          {/* Content Completeness */}
          <div
            style={{
              marginTop: 6,
              padding: 12,
              borderRadius: 10,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12.5,
                fontWeight: 700,
                marginBottom: 8,
              }}
            >
              <span>Content Readiness</span>
              <span style={{ color: validation.valid ? '#046848' : '#b45309' }}>
                {validation.completenessPercent}%
              </span>
            </div>
            {validation.valid ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#046848' }}>
                <CheckCircle2 size={14} /> Ready to publish
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {validation.errors.map((err, i) => (
                  <div
                    key={i}
                    style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12, color: '#991b1b' }}
                  >
                    <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
        )}
      </div>

      {libraryModalOpen && (
        <ResourceLibrarySelectorModal
          lessonId={lesson.id}
          onClose={() => setLibraryModalOpen(false)}
          onAttached={(attachedRows) => {
            setResources((prev) => [...prev, ...attachedRows]);
          }}
        />
      )}
    </div>
  );
}
