import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Eye,
  FileText,
  FolderKanban,
  Globe,
  Layers,
  Loader2,
  Menu,
  RefreshCcw,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCourseAutosave } from '../../hooks/useCourseAutosave';
import {
  courseBuilderService,
  validateCourseForPublish,
} from '../../../services/courseBuilderService';
import { courseQualityService } from '../../../services/courseQualityService';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import { courseCurriculumService } from '../../../services/courseCurriculumService';
import { getAppUrl } from '../../../utils/platformUrls';
import CourseOverviewEditor from './CourseOverviewEditor';
import CourseCertificationSettings from './CourseCertificationSettings';
import CourseSeoEditor from './CourseSeoEditor';
import CurriculumBuilder from './CurriculumBuilder';
import ResourceLibrary from '../resources/ResourceLibrary';
import AdminAssessmentDashboard from '../assessments/AdminAssessmentDashboard';
import AdminExerciseDashboard from '../exercises/AdminExerciseDashboard';
import AdminProjectList from '../projects/AdminProjectList';
import CourseRulesSettings from './CourseRulesSettings';
import CourseQualityDashboard from './CourseQualityDashboard';
import CourseAnalyticsDashboard from './CourseAnalyticsDashboard';
import '../../styles/admin.css';

const AUTHORING_SECTIONS = [
  { key: 'overview', label: 'Overview', icon: BookOpen, phase: 1, ready: true },
  { key: 'curriculum', label: 'Curriculum', icon: Layers, phase: 2, ready: true },
  { key: 'content', label: 'Content Studio', icon: FileText, phase: 3, ready: true },
  { key: 'resources', label: 'Resources', icon: FolderKanban, phase: 4, ready: true },
  { key: 'assessments', label: 'Assessments', icon: ClipboardCheck, phase: 5, ready: true },
  { key: 'exercises', label: 'Practical Exercises', icon: Code2, phase: 6, ready: true },
  { key: 'projects', label: 'Projects & Assignments', icon: Sparkles, phase: 7, ready: true },
  { key: 'access', label: 'Access & Settings', icon: Settings, phase: 8, ready: true },
  { key: 'certification', label: 'Certification', icon: Award, phase: 9, ready: true },
  { key: 'seo', label: 'SEO', icon: Globe, phase: 9, ready: true },
  { key: 'preview', label: 'Preview & Quality Check', icon: Eye, phase: 9, ready: true },
  { key: 'analytics', label: 'Analytics', icon: BarChart3, phase: 10, ready: true },
];

const STATUS_STYLE = {
  published: { bg: '#dcfce7', color: '#15803d', label: 'Published' },
  draft: { bg: '#fef3c7', color: '#92400e', label: 'Draft' },
  unpublished: { bg: '#e2e8f0', color: '#334155', label: 'Unpublished' },
  archived: { bg: '#fee2e2', color: '#991b1b', label: 'Archived' },
};

export default function CourseBuilderWorkspace() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const activeSectionKey = searchParams.get('section') || 'overview';
  const [navOpen, setNavOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [publishErrors, setPublishErrors] = useState([]);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);
  const [publishModalAudit, setPublishModalAudit] = useState(null);
  const [publishNotes, setPublishNotes] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setLoadError('');
      const [courseRes, catRes] = await Promise.all([
        courseBuilderService.getCourseById(id),
        courseMarketplaceService.getCategories(),
      ]);
      if (!active) return;
      setCategories(catRes.data || []);
      if (courseRes.error || !courseRes.data) {
        setLoadError(courseRes.error?.message || 'Course not found.');
        setLoading(false);
        return;
      }
      const c = courseRes.data;
      setForm({
        id: c.id,
        title: c.title || '',
        slug: c.slug || '',
        short_description: c.short_description || '',
        full_description: c.full_description || '',
        category_id: c.category_id || '',
        difficulty_level: c.difficulty_level || 'Beginner',
        language: c.language || 'English',
        learning_outcomes: Array.isArray(c.learning_outcomes) ? c.learning_outcomes : [],
        prerequisites: Array.isArray(c.prerequisites) ? c.prerequisites : [],
        target_audience: Array.isArray(c.target_audience) ? c.target_audience : [],
        skills: Array.isArray(c.skills) ? c.skills : [],
        technologies: Array.isArray(c.technologies) ? c.technologies : [],
        highlights: Array.isArray(c.highlights) ? c.highlights : [],
        thumbnail_url: c.thumbnail_url || null,
        banner_url: c.banner_url || null,
        intro_video_url: c.intro_video_url || '',
        duration: c.duration || '',
        course_format: c.course_format || 'Self-Paced',
        visibility: c.visibility || 'public',
        access_type: c.access_type || 'free',
        price: c.price ?? null,
        currency: c.currency || 'INR',
        instructor_name: c.instructor_name || '',
        instructor_role: c.instructor_role || '',
        certificate_available: Boolean(c.certificate_available),
        require_project_approval: Boolean(c.require_project_approval),
        completion_rules: c.completion_rules || null,
        certificate_rules: c.certificate_rules || null,
        certificate_template_id: c.certificate_template_id || '',
        certificate_category_id: c.certificate_category_id || '',
        certificate_display_name: c.certificate_display_name || '',
        certificate_description: c.certificate_description || '',
        seo_title: c.seo_title || '',
        seo_description: c.seo_description || '',
        canonical_url: c.canonical_url || '',
        seo_index: c.seo_index !== false,
        seo_follow: c.seo_follow !== false,
        og_title: c.og_title || '',
        og_description: c.og_description || '',
        og_image_url: c.og_image_url || '',
        twitter_title: c.twitter_title || '',
        twitter_description: c.twitter_description || '',
        twitter_image_url: c.twitter_image_url || '',
        publication_status: c.publication_status || 'draft',
        modules_count: c.modules_count || 0,
      });
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const buildSavePayload = useCallback((state) => {
    if (!state) return null;
    return {
      title: state.title.trim(),
      slug: state.slug.trim(),
      short_description: state.short_description || '',
      full_description: state.full_description || '',
      category_id: state.category_id || null,
      difficulty_level: state.difficulty_level || 'Beginner',
      language: state.language || 'English',
      learning_outcomes: Array.isArray(state.learning_outcomes) ? state.learning_outcomes : [],
      prerequisites: Array.isArray(state.prerequisites) ? state.prerequisites : [],
      target_audience: Array.isArray(state.target_audience) ? state.target_audience : [],
      skills: Array.isArray(state.skills) ? state.skills : [],
      technologies: Array.isArray(state.technologies) ? state.technologies : [],
      highlights: Array.isArray(state.highlights) ? state.highlights : [],
      thumbnail_url: state.thumbnail_url || null,
      banner_url: state.banner_url || null,
      intro_video_url: state.intro_video_url?.trim() || null,
      duration: state.duration?.trim() || null,
      course_format: state.course_format?.trim() || 'Self-Paced',
      visibility: state.visibility || 'public',
      access_type: state.access_type || 'free',
      price: state.access_type === 'paid' && state.price !== '' ? state.price : null,
      currency: state.currency || 'INR',
      instructor_name: state.instructor_name?.trim() || null,
      instructor_role: state.instructor_role?.trim() || null,
      certificate_available: Boolean(state.certificate_available),
      require_project_approval: Boolean(state.require_project_approval),
      ...(state.completion_rules ? { completion_rules: state.completion_rules } : {}),
      ...(state.certificate_rules ? { certificate_rules: state.certificate_rules } : {}),
      certificate_template_id: state.certificate_template_id || null,
      certificate_category_id: state.certificate_category_id || null,
      certificate_display_name: state.certificate_display_name?.trim() || null,
      certificate_description: state.certificate_description?.trim() || null,
      seo_title: state.seo_title?.trim() || null,
      seo_description: state.seo_description?.trim() || null,
      canonical_url: state.canonical_url?.trim() || null,
      seo_index: state.seo_index !== false,
      seo_follow: state.seo_follow !== false,
      og_title: state.og_title?.trim() || null,
      og_description: state.og_description?.trim() || null,
      og_image_url: state.og_image_url?.trim() || null,
      twitter_title: state.twitter_title?.trim() || null,
      twitter_description: state.twitter_description?.trim() || null,
      twitter_image_url: state.twitter_image_url?.trim() || null,
    };
  }, []);

  const handlePersist = useCallback(
    async (snapshot) => {
      const payload = buildSavePayload(snapshot);
      if (!payload || !payload.title || !payload.slug) {
        return { error: new Error('Title and slug cannot be empty.') };
      }
      return courseBuilderService.updateCourse(id, payload, user?.id);
    },
    [buildSavePayload, id, user?.id]
  );

  const autosave = useCourseAutosave({
    onSave: handlePersist,
    scopeKey: id,
    debounceMs: 1800,
    enabled: Boolean(form),
  });

  const handleFieldChange = (field, value) => {
    setPublishErrors([]);
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      autosave.scheduleAutosave(next);
      return next;
    });
  };

  const handleFieldsPatch = (patch) => {
    setPublishErrors([]);
    setForm((prev) => {
      const next = { ...prev, ...patch };
      autosave.scheduleAutosave(next);
      return next;
    });
  };

  const handleBack = () => {
    if (autosave.hasUnsavedChanges) {
      const confirmLeave = window.confirm(
        'You have unsaved changes. Leave without finishing the save?'
      );
      if (!confirmLeave) return;
    }
    navigate('/admin/courses');
  };

  const handleManualSaveDraft = async () => {
    if (!form) return;
    setPublishErrors([]);
    const res = await autosave.saveNow(form);
    if (res.ok && form.publication_status !== 'draft') {
      const { data } = await courseBuilderService.setCourseStatus(id, 'draft', user?.id);
      if (data) setForm((p) => ({ ...p, publication_status: data.publication_status }));
    }
  };

  const handleModulesCountChange = useCallback((count) => {
    setForm((prev) => (prev ? { ...prev, modules_count: count } : prev));
  }, []);

  const handlePublish = async (precomputedAudit = null) => {
    if (!form) return;
    setPublishErrors([]);
    setLifecycleBusy(true);
    const saveRes = await autosave.saveNow(form);
    if (!saveRes.ok) {
      setLifecycleBusy(false);
      return;
    }

    const audit = precomputedAudit || (await courseQualityService.runCourseQualityAudit(id)).data;
    setLifecycleBusy(false);

    if (audit) {
      const criticals = audit.issues.filter((i) => i.severity === 'critical');
      if (criticals.length > 0) {
        setPublishErrors(criticals.map((c) => `${c.title}: ${c.message}`));
        return;
      }
      setPublishModalAudit(audit);
      return;
    }

    const check = validateCourseForPublish(form);
    const currCheck = await courseCurriculumService.validateCurriculum(id);
    const combinedErrors = [
      ...check.errors,
      ...(currCheck.issues || []).map((iss) => iss.message),
    ];
    if (combinedErrors.length > 0) {
      setPublishErrors(combinedErrors);
    }
  };

  const handleConfirmPublish = async () => {
    if (!publishModalAudit) return;
    setLifecycleBusy(true);
    const { summary } = publishModalAudit;
    const { data, error } = await courseQualityService.publishCourseValidated(
      id,
      'published',
      publishNotes.trim() || null,
      summary
    );
    setLifecycleBusy(false);
    if (error) {
      setPublishErrors([error.message || 'Could not publish course.']);
      setPublishModalAudit(null);
      return;
    }
    if (data) {
      setForm((p) => ({
        ...p,
        publication_status: data.publication_status,
        version_number: data.version_number || p.version_number,
      }));
    }
    setPublishNotes('');
    setPublishModalAudit(null);
  };

  const handleUnpublish = async () => {
    setLifecycleBusy(true);
    const { data, error } = await courseQualityService.publishCourseValidated(
      id,
      'unpublished',
      'Unpublished from Course Builder'
    );
    setLifecycleBusy(false);
    if (!error && data) {
      setForm((p) => ({ ...p, publication_status: data.publication_status }));
    }
  };

  const handleArchiveToggle = async () => {
    const action = form.publication_status === 'archived' ? 'restored' : 'archived';
    setLifecycleBusy(true);
    const { data, error } = await courseQualityService.publishCourseValidated(id, action);
    setLifecycleBusy(false);
    if (!error && data) {
      setForm((p) => ({ ...p, publication_status: data.publication_status }));
    }
  };

  if (loading) {
    return (
      <div className="admin-page" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Loader2 className="spinner" size={18} />
        <span>Loading Course Authoring Workspace...</span>
      </div>
    );
  }

  if (loadError || !form) {
    return (
      <div className="admin-page">
        <div className="admin-alert error" style={{ marginBottom: 14 }}>
          {loadError || 'Course not found.'}
        </div>
        <button type="button" className="admin-btn admin-btn-secondary" onClick={() => navigate('/admin/courses')}>
          <ArrowLeft size={14} /> Back to Courses
        </button>
      </div>
    );
  }

  const activeSection =
    AUTHORING_SECTIONS.find((s) => s.key === activeSectionKey) || AUTHORING_SECTIONS[0];
  const badge = STATUS_STYLE[form.publication_status] || STATUS_STYLE.draft;
  const previewUrl = getAppUrl(`/courses/${form.slug}`);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: '#f8fafc' }}>
      {/* Course Builder Top Header */}
      <header
        style={{
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => setNavOpen((v) => !v)}
            aria-label="Toggle authoring navigation"
          >
            {navOpen ? <X size={16} /> : <Menu size={16} />}
          </button>

          <button
            type="button"
            onClick={handleBack}
            className="admin-btn admin-btn-secondary"
            style={{ whiteSpace: 'nowrap' }}
          >
            <ArrowLeft size={14} /> Back to Courses
          </button>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1
                style={{
                  margin: 0,
                  fontSize: 16.5,
                  fontWeight: 700,
                  color: '#05192d',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: 340,
                }}
              >
                {form.title || 'Untitled Course'}
              </h1>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: badge.bg,
                  color: badge.color,
                }}
              >
                {badge.label}
              </span>
            </div>

            {/* Real Autosave Status Indicator */}
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
              {autosave.saveStatus === 'saving' && (
                <>
                  <Loader2 className="spinner" size={12} />
                  <span>Saving changes...</span>
                </>
              )}
              {autosave.saveStatus === 'dirty' && (
                <span style={{ color: '#b45309' }}>Unsaved changes (autosaving soon)</span>
              )}
              {autosave.saveStatus === 'saved' && autosave.lastSavedAt && (
                <span style={{ color: '#046848', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <CheckCircle2 size={12} />
                  Saved at {autosave.lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              {autosave.saveStatus === 'error' && (
                <span style={{ color: '#dc2626', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={12} />
                  {autosave.saveError || 'Save failed'}
                  <button
                    type="button"
                    onClick={autosave.retrySave}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#046848',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                      fontSize: 12,
                      padding: 0,
                      fontWeight: 600,
                    }}
                  >
                    Retry
                  </button>
                </span>
              )}
              {autosave.saveStatus === 'idle' && <span>Course Authoring Workspace · Phase 1</span>}
            </div>
          </div>
        </div>

        {/* Header Publishing Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="admin-btn admin-btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            <Eye size={14} /> Preview
          </a>

          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            disabled={autosave.saveStatus === 'saving' || lifecycleBusy}
            onClick={handleManualSaveDraft}
          >
            <Save size={14} /> Save Draft
          </button>

          {form.publication_status === 'published' ? (
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              disabled={lifecycleBusy}
              onClick={handleUnpublish}
            >
              Unpublish
            </button>
          ) : (
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={lifecycleBusy}
              onClick={() => handlePublish(null)}
            >
              {lifecycleBusy ? <Loader2 className="spinner" size={14} /> : <CheckCircle2 size={14} />}
              <span>Publish</span>
            </button>
          )}

          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            disabled={lifecycleBusy}
            onClick={handleArchiveToggle}
            title={form.publication_status === 'archived' ? 'Restore to Draft' : 'Archive Course'}
          >
            {form.publication_status === 'archived' ? (
              <>
                <RotateCcw size={14} /> Restore
              </>
            ) : (
              <>
                <Archive size={14} /> Archive
              </>
            )}
          </button>
        </div>
      </header>

      {/* Workspace Body */}
      <div style={{ display: 'flex', flex: 1, maxWidth: 1360, width: '100%', margin: '0 auto' }}>
        {/* Authoring Sidebar */}
        <aside
          style={{
            width: 248,
            flexShrink: 0,
            background: '#ffffff',
            borderRight: '1px solid #e2e8f0',
            padding: '16px 10px',
            display: navOpen ? 'block' : undefined,
          }}
          className={navOpen ? '' : 'ld-builder-sidebar-desktop'}
        >
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: '0.07em',
              color: '#64748b',
              textTransform: 'uppercase',
              padding: '0 10px 8px',
            }}
          >
            Course Sections
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {AUTHORING_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection.key === sec.key;
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => {
                    setSearchParams({ section: sec.key });
                    setNavOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '9px 11px',
                    borderRadius: 8,
                    border: 'none',
                    background: isActive ? '#046848' : 'transparent',
                    color: isActive ? '#ffffff' : '#334155',
                    fontSize: 13,
                    fontWeight: isActive ? 600 : 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                    <Icon size={15} />
                    <span>{sec.label}</span>
                  </span>
                  {!sec.ready && (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '1px 6px',
                        borderRadius: 999,
                        background: isActive ? 'rgba(255,255,255,0.16)' : '#f1f5f9',
                        color: isActive ? '#e2e8f0' : '#64748b',
                      }}
                    >
                      P{sec.phase}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Editing Area */}
        <main style={{ flex: 1, minWidth: 0, padding: '22px 24px 48px' }}>
          {publishErrors.length > 0 && (
            <div className="admin-alert error" style={{ marginBottom: 18 }}>
              <strong style={{ display: 'block', marginBottom: 6 }}>
                Complete the following before publishing:
              </strong>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {publishErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {activeSection.key === 'overview' ? (
            <CourseOverviewEditor
              form={form}
              categories={categories}
              onFieldChange={handleFieldChange}
            />
          ) : activeSection.key === 'curriculum' ? (
            <CurriculumBuilder
              courseId={id}
              courseTitle={form.title}
              onModulesCountChange={handleModulesCountChange}
            />
          ) : activeSection.key === 'content' ? (
            <ContentStudioLauncher courseId={id} navigate={navigate} />
          ) : activeSection.key === 'resources' ? (
            <ResourceLibrary embedded={true} />
          ) : activeSection.key === 'assessments' ? (
            <AdminAssessmentDashboard embedded={true} fixedCourseId={id} />
          ) : activeSection.key === 'exercises' ? (
            <AdminExerciseDashboard embedded={true} fixedCourseId={id} />
          ) : activeSection.key === 'projects' ? (
            <AdminProjectList embedded={true} fixedCourseId={id} />
          ) : activeSection.key === 'access' ? (
            <CourseRulesSettings
              courseId={id}
              course={form}
              onCourseUpdated={(updated) => setForm((prev) => ({ ...prev, ...updated }))}
            />
          ) : activeSection.key === 'certification' ? (
            <CourseCertificationSettings
              courseId={id}
              form={form}
              onFieldsPatch={handleFieldsPatch}
              autosave={autosave}
              onSaveNow={() => autosave.saveNow(form)}
              onNavigateSection={(secKey) => setSearchParams({ section: secKey })}
            />
          ) : activeSection.key === 'seo' ? (
            <CourseSeoEditor
              form={form}
              onFieldChange={handleFieldChange}
              autosave={autosave}
              onSaveNow={() => autosave.saveNow(form)}
            />
          ) : activeSection.key === 'preview' ? (
            <CourseQualityDashboard
              courseId={id}
              onNavigateSection={(secKey) => setSearchParams({ section: secKey })}
              onRequestPublish={(audit) => handlePublish(audit)}
              onCourseUpdated={(updated) => setForm((prev) => ({ ...prev, ...updated }))}
            />
          ) : activeSection.key === 'analytics' ? (
            <CourseAnalyticsDashboard
              courseId={id}
              embedded={true}
              onNavigateSection={(secKey) => setSearchParams({ section: secKey })}
            />
          ) : (
            <div
              className="admin-card"
              style={{
                padding: '38px 28px',
                textAlign: 'center',
                maxWidth: 640,
                margin: '24px auto',
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: '#ecfdf5',
                  color: '#046848',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <RefreshCcw size={22} />
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 19, color: '#05192d' }}>
                {activeSection.label} — Coming in Phase {activeSection.phase}
              </h2>
              <p style={{ margin: '0 0 16px', fontSize: 14, color: '#475569', lineHeight: 1.55 }}>
                This section is reserved in the Course Authoring Workspace architecture and will be
                implemented in Phase {activeSection.phase}. Use <strong>Overview</strong> to author
                course identity, outcomes, prerequisites, presentation, and lifecycle settings.
              </p>
              {activeSection.key === 'preview' && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="admin-btn admin-btn-primary"
                  style={{ textDecoration: 'none', display: 'inline-flex' }}
                >
                  <Eye size={14} /> Open Public Course Preview
                </a>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Publish Confirmation Modal */}
      {publishModalAudit && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1200,
            padding: 16,
          }}
        >
          <div className="admin-card" style={{ maxWidth: 520, width: '100%', padding: 24 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 18, color: '#05192d' }}>
              Confirm Course Publication
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#475569' }}>
              Review the publication summary before making <strong>{form.title}</strong> live.
            </p>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: 12,
                fontSize: 12.5,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                marginBottom: 14,
              }}
            >
              <div>Modules: <strong>{publishModalAudit.summary.totalModules}</strong></div>
              <div>Lessons: <strong>{publishModalAudit.summary.totalLessons}</strong></div>
              <div>Assessments: <strong>{publishModalAudit.summary.assessmentsCount}</strong></div>
              <div>Projects: <strong>{publishModalAudit.summary.projectsCount}</strong></div>
              <div>Visibility: <strong style={{ textTransform: 'capitalize' }}>{form.visibility || 'public'}</strong></div>
              <div>Enrollment: <strong>{form.enrollment_enabled === false ? 'Closed' : form.enrollment_mode || 'open'}</strong></div>
            </div>
            {publishModalAudit.summary.warningCount > 0 && (
              <div className="admin-alert" style={{ background: '#fffbeb', borderColor: '#fde68a', color: '#92400e', marginBottom: 12, fontSize: 12.5 }}>
                Publishing with {publishModalAudit.summary.warningCount} non-blocking warning(s).
              </div>
            )}
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 12 }}>
              Release Notes (optional)
              <textarea
                className="admin-input"
                rows={2}
                style={{ marginTop: 4 }}
                placeholder="e.g., Initial release or curriculum update..."
                value={publishNotes}
                onChange={(e) => setPublishNotes(e.target.value)}
              />
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={lifecycleBusy}
                onClick={() => setPublishModalAudit(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                disabled={lifecycleBusy}
                onClick={handleConfirmPublish}
              >
                {lifecycleBusy ? 'Publishing...' : 'Confirm & Publish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ContentStudioLauncher({ courseId, navigate }) {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    courseCurriculumService.getCourseCurriculum(courseId).then(({ data }) => {
      if (!active) return;
      setModules(data || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [courseId]);

  if (loading) {
    return (
      <div className="admin-card" style={{ padding: 28 }}>
        <Loader2 className="spinner" size={18} /> Loading lessons...
      </div>
    );
  }

  const totalLessons = modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0);

  if (totalLessons === 0) {
    return (
      <div className="admin-card" style={{ padding: 34, textAlign: 'center', maxWidth: 560, margin: '24px auto' }}>
        <FileText size={28} color="#046848" />
        <h2 style={{ margin: '10px 0 6px', fontSize: 18 }}>No Lessons Yet</h2>
        <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#64748b' }}>
          Create modules and lessons in the <strong>Curriculum</strong> tab first, then open any
          lesson in Content Studio.
        </p>
        <button
          type="button"
          className="admin-btn admin-btn-primary"
          onClick={() => navigate(`/admin/courses/${courseId}/builder?section=curriculum`)}
        >
          Go to Curriculum
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="admin-card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>Lesson Content Studio</h2>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Select any lesson below to author rich text blocks, videos, PDFs, presentations, or external resources.
        </p>
      </div>

      {modules.map((mod, mIdx) => (
        <div key={mod.id} className="admin-card" style={{ padding: 16 }}>
          <strong style={{ display: 'block', marginBottom: 10, fontSize: 14.5, color: '#05192d' }}>
            Module {mIdx + 1}: {mod.title}
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(mod.lessons || []).map((l, lIdx) => (
              <div
                key={l.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  gap: 10,
                }}
              >
                <div>
                  <span style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {lIdx + 1}. {l.title}
                  </span>
                  <span
                    style={{
                      marginLeft: 8,
                      fontSize: 11,
                      color: '#64748b',
                      textTransform: 'capitalize',
                    }}
                  >
                    ({l.lesson_type.replace('_', ' ')})
                  </span>
                </div>
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  style={{ padding: '6px 12px', fontSize: 12.5 }}
                  onClick={() => navigate(`/admin/courses/${courseId}/lessons/${l.id}/content`)}
                >
                  Open Studio
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
