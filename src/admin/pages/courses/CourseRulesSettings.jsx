import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FolderGit2,
  GitBranch,
  Layers,
  Loader2,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import {
  courseRulesService,
  normalizeCourseRules,
  simulateStudentAccess,
  validateCourseRules,
} from '../../../services/courseRulesService';
import { useCourseAutosave } from '../../hooks/useCourseAutosave';

const SETTINGS_SECTIONS = [
  { key: 'general', label: '1. General Settings', icon: Settings },
  { key: 'enrollment', label: '2. Enrollment & Access', icon: Users },
  { key: 'experience', label: '3. Learning Experience', icon: BookOpen },
  { key: 'prerequisites', label: '4. Course Prerequisites', icon: GitBranch },
  { key: 'progression', label: '5. Module & Lesson Rules', icon: Layers },
  { key: 'completion', label: '6. Assessment & Completion', icon: ClipboardCheck },
  { key: 'projects', label: '7. Project Requirements', icon: FolderGit2 },
  { key: 'certificate', label: '8. Certificate Eligibility', icon: Award },
  { key: 'schedule', label: '9. Deadlines & Scheduling', icon: Calendar },
  { key: 'notifications', label: '10. Notifications', icon: Bell },
  { key: 'advanced', label: '11. Advanced & Simulator', icon: Sliders },
];

const toLocalDatetimeInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function CourseRulesSettings({ courseId, course: initialCourse, onCourseUpdated }) {
  const [activeTab, setActiveTab] = useState('enrollment');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [courseMeta, setCourseMeta] = useState({
    title: initialCourse?.title || '',
    visibility: initialCourse?.visibility || 'public',
    difficulty_level: initialCourse?.difficulty_level || 'Beginner',
    language: initialCourse?.language || 'English',
    course_format: initialCourse?.course_format || 'Self-Paced',
  });
  const [rules, setRules] = useState(() => normalizeCourseRules(initialCourse));
  const [prerequisites, setPrerequisites] = useState([]);
  const [modules, setModules] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [overrideLogs, setOverrideLogs] = useState([]);
  const [enrolledStudents, setEnrolledStudents] = useState([]);

  // Add prerequisite form
  const [newPrereqId, setNewPrereqId] = useState('');
  const [newPrereqMandatory, setNewPrereqMandatory] = useState(true);
  const [newPrereqMinProgress, setNewPrereqMinProgress] = useState(100);
  const [newPrereqRequireCert, setNewPrereqRequireCert] = useState(false);
  const [addingPrereq, setAddingPrereq] = useState(false);

  // Simulator scenario state
  const [simScenario, setSimScenario] = useState({
    isEnrolled: true,
    completedPrereqIds: [],
    completedModuleIds: [],
    completedLessonIds: [],
    quizScore: 75,
    daysSinceEnroll: 0,
  });

  // Override form state
  const [overrideForm, setOverrideForm] = useState({
    studentId: '',
    overrideType: 'unlock_module',
    targetId: '',
    reason: '',
  });
  const [submittingOverride, setSubmittingOverride] = useState(false);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    const [{ data, error }, studentsRes] = await Promise.all([
      courseRulesService.getCourseRulesConfig(courseId),
      courseRulesService.searchEnrolledStudents(courseId),
    ]);
    if (error || !data) {
      setErrorMsg(error?.message || 'Could not load course settings.');
      setLoading(false);
      return;
    }

    setCourseMeta({
      title: data.course.title || '',
      visibility: data.course.visibility || 'public',
      difficulty_level: data.course.difficulty_level || 'Beginner',
      language: data.course.language || 'English',
      course_format: data.course.course_format || 'Self-Paced',
    });
    setRules(data.rules);
    setPrerequisites(data.prerequisites || []);
    setModules(data.modules || []);
    setAvailableCourses(data.availableCourses || []);
    setOverrideLogs(data.overrideLogs || []);
    setEnrolledStudents(studentsRes.data || []);
    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const validation = useMemo(
    () => validateCourseRules(rules, modules, prerequisites),
    [rules, modules, prerequisites]
  );

  const simulation = useMemo(
    () => simulateStudentAccess({ config: rules, modules, prerequisites, scenario: simScenario }),
    [rules, modules, prerequisites, simScenario]
  );

  const persistAll = useCallback(
    async (nextRules = rules, nextMeta = courseMeta) => {
      const check = validateCourseRules(nextRules, modules, prerequisites);
      if (!check.valid) {
        setErrorMsg(check.errors[0]);
        return { error: new Error(check.errors[0]) };
      }
      setSaving(true);
      setErrorMsg('');
      const { data, error } = await courseRulesService.saveCourseRulesConfig(
        courseId,
        nextRules,
        nextMeta
      );
      setSaving(false);
      if (error) {
        setErrorMsg(error.message || 'Failed to save course rules.');
        return { error };
      }
      setStatusMsg('Settings saved');
      if (onCourseUpdated && data) onCourseUpdated(data);
      return { data, error: null };
    },
    [courseId, rules, courseMeta, modules, prerequisites, onCourseUpdated]
  );

  const { status: autosaveStatus, markDirty, flush: flushAutosave } = useCourseAutosave({
    onSave: async (payload) => persistAll(payload.rules, payload.courseMeta),
    scopeKey: `rules-${courseId}`,
    debounceMs: 1800,
    enabled: !loading,
  });

  const updateRuleField = (key, value) => {
    setStatusMsg('');
    setRules((prev) => {
      const updated = { ...prev, [key]: value };
      markDirty({ rules: updated, courseMeta });
      return updated;
    });
  };

  const updateNestedRule = (group, key, value) => {
    setStatusMsg('');
    setRules((prev) => {
      const updated = {
        ...prev,
        [group]: { ...prev[group], [key]: value },
      };
      markDirty({ rules: updated, courseMeta });
      return updated;
    });
  };

  const updateMetaField = (key, value) => {
    setStatusMsg('');
    setCourseMeta((prev) => {
      const updated = { ...prev, [key]: value };
      markDirty({ rules, courseMeta: updated });
      return updated;
    });
  };

  const handleAddPrerequisite = async () => {
    if (!newPrereqId) return;
    setAddingPrereq(true);
    setErrorMsg('');
    const { data, error } = await courseRulesService.addPrerequisite(courseId, {
      prerequisite_course_id: newPrereqId,
      is_mandatory: newPrereqMandatory,
      min_progress_percent: newPrereqMinProgress,
      require_certificate: newPrereqRequireCert,
      display_order: prerequisites.length,
    });
    setAddingPrereq(false);
    if (error) {
      setErrorMsg(error.message || 'Could not add prerequisite.');
      return;
    }
    setPrerequisites((prev) => [...prev, data]);
    setNewPrereqId('');
    setStatusMsg('Prerequisite added');
  };

  const handleRemovePrerequisite = async (prereqId) => {
    const { error } = await courseRulesService.removePrerequisite(prereqId);
    if (error) {
      setErrorMsg(error.message || 'Failed to remove prerequisite.');
      return;
    }
    setPrerequisites((prev) => prev.filter((p) => p.id !== prereqId));
    setStatusMsg('Prerequisite removed');
  };

  const handleModuleRuleChange = async (modId, patch) => {
    setModules((prev) => prev.map((m) => (m.id === modId ? { ...m, ...patch } : m)));
    const target = modules.find((m) => m.id === modId);
    const merged = { ...target, ...patch };
    const { error } = await courseRulesService.updateModuleRules(modId, merged);
    if (error) {
      setErrorMsg(error.message || 'Failed to update module rule.');
    } else {
      setStatusMsg('Module rule updated');
    }
  };

  const handleLessonRuleChange = async (modId, lesId, patch) => {
    setModules((prev) =>
      prev.map((m) =>
        m.id === modId
          ? {
              ...m,
              lessons: (m.lessons || []).map((l) => (l.id === lesId ? { ...l, ...patch } : l)),
            }
          : m
      )
    );
    const targetMod = modules.find((m) => m.id === modId);
    const targetLes = targetMod?.lessons?.find((l) => l.id === lesId);
    const merged = { ...targetLes, ...patch };
    const { error } = await courseRulesService.updateLessonRules(lesId, merged);
    if (error) {
      setErrorMsg(error.message || 'Failed to update lesson rule.');
    } else {
      setStatusMsg('Lesson rule updated');
    }
  };

  const handleCreateOverride = async (e) => {
    e.preventDefault();
    if (!overrideForm.studentId || !overrideForm.reason.trim()) {
      setErrorMsg('Select a student and provide an audit reason for the override.');
      return;
    }
    setSubmittingOverride(true);
    setErrorMsg('');
    const { data, error } = await courseRulesService.logAdminOverride({
      courseId,
      studentId: overrideForm.studentId,
      overrideType: overrideForm.overrideType,
      targetId: overrideForm.targetId || null,
      reason: overrideForm.reason.trim(),
    });
    setSubmittingOverride(false);
    if (error) {
      setErrorMsg(error.message || 'Could not log override.');
      return;
    }
    setOverrideLogs((prev) => [data, ...prev]);
    setOverrideForm({ studentId: '', overrideType: 'unlock_module', targetId: '', reason: '' });
    setStatusMsg('Admin override recorded');
  };

  if (loading) {
    return (
      <div className="admin-card" style={{ padding: 48, textAlign: 'center' }}>
        <Loader2 size={24} className="admin-spinner" />
        <p style={{ margin: '10px 0 0', color: '#64748b' }}>Loading course rules & configuration...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Control Header */}
      <div
        className="admin-card"
        style={{
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
            Course Learning Rules & Configuration
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
            Centralized enrollment gates, prerequisites, module progression, completion, certificates, and deadlines.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: '#64748b' }}>
            {autosaveStatus === 'saving'
              ? 'Autosaving...'
              : autosaveStatus === 'saved'
                ? 'All changes saved'
                : statusMsg || 'Ready'}
          </span>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={loadConfig}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={saving || !validation.valid}
            onClick={() => flushAutosave({ rules, courseMeta })}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            {saving ? <Loader2 size={14} className="admin-spinner" /> : <Save size={14} />}
            Save Configuration
          </button>
        </div>
      </div>

      {/* Validation Banner */}
      {(errorMsg || !validation.valid || validation.warnings.length > 0) && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 10,
            border: `1px solid ${errorMsg || !validation.valid ? '#fecaca' : '#fde68a'}`,
            background: errorMsg || !validation.valid ? '#fef2f2' : '#fffbeb',
            color: errorMsg || !validation.valid ? '#991b1b' : '#92400e',
            fontSize: 13,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {errorMsg && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
              <AlertTriangle size={15} /> {errorMsg}
            </div>
          )}
          {validation.errors.map((err, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={14} /> {err}
            </div>
          ))}
          {validation.warnings.map((w, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={14} /> Warning: {w}
            </div>
          ))}
        </div>
      )}

      {/* Two-Column Settings Shell */}
      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 16, alignItems: 'start' }}>
        {/* Left Navigation */}
        <aside className="admin-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {SETTINGS_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeTab === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => setActiveTab(sec.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  background: active ? '#ecfdf5' : 'transparent',
                  color: active ? '#046848' : '#334155',
                }}
              >
                <Icon size={15} />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Right Panel Content */}
        <div className="admin-card" style={{ padding: 22 }}>
          {activeTab === 'general' && (
            <SectionBlock title="General Course Settings" subtitle="Core catalog metadata and visibility.">
              <div className="admin-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Field label="Course Title">
                  <input
                    className="admin-input"
                    value={courseMeta.title}
                    onChange={(e) => updateMetaField('title', e.target.value)}
                  />
                </Field>
                <Field label="Catalog Visibility">
                  <select
                    className="admin-input"
                    value={courseMeta.visibility}
                    onChange={(e) => updateMetaField('visibility', e.target.value)}
                  >
                    <option value="public">Public (Visible in Catalog)</option>
                    <option value="unlisted">Unlisted (Direct Link Only)</option>
                    <option value="private">Private (Enrolled & Admins Only)</option>
                  </select>
                </Field>
                <Field label="Difficulty Level">
                  <select
                    className="admin-input"
                    value={courseMeta.difficulty_level}
                    onChange={(e) => updateMetaField('difficulty_level', e.target.value)}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </Field>
                <Field label="Course Format">
                  <select
                    className="admin-input"
                    value={courseMeta.course_format}
                    onChange={(e) => updateMetaField('course_format', e.target.value)}
                  >
                    <option value="Self-Paced">Self-Paced</option>
                    <option value="Cohort-Based">Cohort-Based</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </Field>
                <Field label="Primary Language">
                  <input
                    className="admin-input"
                    value={courseMeta.language}
                    onChange={(e) => updateMetaField('language', e.target.value)}
                  />
                </Field>
              </div>
            </SectionBlock>
          )}

          {activeTab === 'enrollment' && (
            <SectionBlock
              title="Enrollment & Access Controls"
              subtitle="Control who can enroll, when enrollment opens/closes, and maximum cohort capacity."
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <ToggleRow
                  label="Enable Course Enrollment"
                  description="Master switch allowing new learners to enroll in this course."
                  checked={rules.enrollment_enabled}
                  onChange={(v) => updateRuleField('enrollment_enabled', v)}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <Field label="Enrollment Mode">
                    <select
                      className="admin-input"
                      value={rules.enrollment_mode}
                      onChange={(e) => updateRuleField('enrollment_mode', e.target.value)}
                    >
                      <option value="open">Open Enrollment</option>
                      <option value="approval_required">Approval Required</option>
                      <option value="invite_only">Invite Only (Admin Grant)</option>
                      <option value="closed">Closed</option>
                    </select>
                  </Field>
                  <Field label="Max Enrollment Capacity (Seats)">
                    <input
                      type="number"
                      min={1}
                      placeholder="Unlimited"
                      className="admin-input"
                      value={rules.max_enrollment_capacity}
                      onChange={(e) => updateRuleField('max_enrollment_capacity', e.target.value)}
                    />
                  </Field>
                  <Field label="Enrollment Opens At">
                    <input
                      type="datetime-local"
                      className="admin-input"
                      value={toLocalDatetimeInput(rules.enrollment_start_at)}
                      onChange={(e) =>
                        updateRuleField('enrollment_start_at', e.target.value ? new Date(e.target.value).toISOString() : '')
                      }
                    />
                  </Field>
                  <Field label="Enrollment Closes At">
                    <input
                      type="datetime-local"
                      className="admin-input"
                      value={toLocalDatetimeInput(rules.enrollment_end_at)}
                      onChange={(e) =>
                        updateRuleField('enrollment_end_at', e.target.value ? new Date(e.target.value).toISOString() : '')
                      }
                    />
                  </Field>
                </div>
              </div>
            </SectionBlock>
          )}

          {activeTab === 'experience' && (
            <SectionBlock
              title="Learning Experience Settings"
              subtitle="Customize player tools, previews, and learner workspace controls."
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <ToggleRow
                  label="Allow Free Preview Lessons"
                  description="Lessons marked as Free Preview remain accessible even when sequential gating is active."
                  checked={rules.experience_settings.allow_free_preview}
                  onChange={(v) => updateNestedRule('experience_settings', 'allow_free_preview', v)}
                />
                <ToggleRow
                  label="Enable Lesson Bookmarks"
                  description="Let learners bookmark key lessons for quick revision."
                  checked={rules.experience_settings.enable_bookmarks}
                  onChange={(v) => updateNestedRule('experience_settings', 'enable_bookmarks', v)}
                />
                <ToggleRow
                  label="Enable Personal Lesson Notes"
                  description="Allow learners to take timestamped notes inside the course player."
                  checked={rules.experience_settings.enable_notes}
                  onChange={(v) => updateNestedRule('experience_settings', 'enable_notes', v)}
                />
                <ToggleRow
                  label="Show Video Transcripts"
                  description="Display searchable transcripts when available."
                  checked={rules.experience_settings.enable_transcripts}
                  onChange={(v) => updateNestedRule('experience_settings', 'enable_transcripts', v)}
                />
                <ToggleRow
                  label="Show Estimated Duration"
                  description="Display module and lesson time estimates in the syllabus."
                  checked={rules.experience_settings.show_estimated_duration}
                  onChange={(v) => updateNestedRule('experience_settings', 'show_estimated_duration', v)}
                />
              </div>
            </SectionBlock>
          )}

          {activeTab === 'prerequisites' && (
            <SectionBlock
              title="Course Prerequisites"
              subtitle="Require learners to complete foundational courses before enrolling. Circular chains are blocked automatically."
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <Field label="Prerequisite Evaluation Mode">
                  <select
                    className="admin-input"
                    value={rules.prerequisite_mode}
                    onChange={(e) => updateRuleField('prerequisite_mode', e.target.value)}
                    style={{ maxWidth: 320 }}
                  >
                    <option value="all">Require ALL mandatory prerequisites</option>
                    <option value="any">Require ANY ONE mandatory prerequisite</option>
                  </select>
                </Field>

                {/* Add Prerequisite Bar */}
                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    display: 'grid',
                    gridTemplateColumns: '2fr 1fr 1fr auto',
                    gap: 10,
                    alignItems: 'end',
                  }}
                >
                  <Field label="Prerequisite Course">
                    <select
                      className="admin-input"
                      value={newPrereqId}
                      onChange={(e) => setNewPrereqId(e.target.value)}
                    >
                      <option value="">Select a course...</option>
                      {availableCourses
                        .filter((c) => !prerequisites.some((p) => p.prerequisite_course_id === c.id))
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} ({c.difficulty_level})
                          </option>
                        ))}
                    </select>
                  </Field>
                  <Field label="Min Progress %">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      className="admin-input"
                      value={newPrereqMinProgress}
                      onChange={(e) => setNewPrereqMinProgress(e.target.value)}
                    />
                  </Field>
                  <Field label="Requirement">
                    <select
                      className="admin-input"
                      value={newPrereqMandatory ? 'mandatory' : 'recommended'}
                      onChange={(e) => setNewPrereqMandatory(e.target.value === 'mandatory')}
                    >
                      <option value="mandatory">Mandatory</option>
                      <option value="recommended">Recommended</option>
                    </select>
                  </Field>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    disabled={!newPrereqId || addingPrereq}
                    onClick={handleAddPrerequisite}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 38 }}
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#334155' }}>
                  <input
                    type="checkbox"
                    checked={newPrereqRequireCert}
                    onChange={(e) => setNewPrereqRequireCert(e.target.checked)}
                  />
                  Also require earned certificate in the selected prerequisite course
                </label>

                {/* Existing Prerequisites List */}
                {prerequisites.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
                    No course prerequisites configured. Learners can enroll directly.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {prerequisites.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          border: '1px solid #e2e8f0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14, color: '#0f172a' }}>
                            {p.prerequisite_course?.title || p.prerequisite_course_id}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                            {p.is_mandatory ? 'Mandatory' : 'Recommended'} · Min {p.min_progress_percent}% progress
                            {p.require_certificate ? ' · Certificate Required' : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemovePrerequisite(p.id)}
                          className="admin-btn admin-btn-secondary"
                          style={{ color: '#b91c1c', padding: '6px 10px' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </SectionBlock>
          )}

          {activeTab === 'progression' && (
            <SectionBlock
              title="Module & Lesson Progression Rules"
              subtitle="Define how learners unlock modules and lessons as they advance."
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <Field label="Course Progression Mode">
                  <select
                    className="admin-input"
                    value={rules.progression_mode}
                    onChange={(e) => updateRuleField('progression_mode', e.target.value)}
                    style={{ maxWidth: 380 }}
                  >
                    <option value="free">Free Navigation (All published modules open)</option>
                    <option value="sequential_modules">Sequential Modules (Complete module N before N+1)</option>
                    <option value="sequential_lessons">Sequential Lessons (Strict lesson-by-lesson order)</option>
                    <option value="milestone_gated">Milestone Gated (Assessment/Prerequisite module gates)</option>
                  </select>
                </Field>

                {modules.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#64748b' }}>No modules in this course yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {modules.map((mod, idx) => (
                      <div
                        key={mod.id}
                        style={{
                          border: '1px solid #e2e8f0',
                          borderRadius: 10,
                          padding: 14,
                          background: '#fafafa',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexWrap: 'wrap',
                            marginBottom: 10,
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
                            Module {idx + 1}: {mod.title}
                          </div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                            <select
                              className="admin-input"
                              style={{ width: 130, padding: '4px 8px', fontSize: 12 }}
                              value={mod.availability_status || 'active'}
                              onChange={(e) =>
                                handleModuleRuleChange(mod.id, { availability_status: e.target.value })
                              }
                            >
                              <option value="active">Active</option>
                              <option value="locked">Locked</option>
                              <option value="scheduled">Scheduled</option>
                              <option value="hidden">Hidden</option>
                            </select>
                            <input
                              type="datetime-local"
                              className="admin-input"
                              style={{ width: 190, padding: '4px 8px', fontSize: 12 }}
                              title="Scheduled Release Date"
                              value={toLocalDatetimeInput(mod.release_at)}
                              onChange={(e) =>
                                handleModuleRuleChange(mod.id, {
                                  release_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                                })
                              }
                            />
                            <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <input
                                type="checkbox"
                                checked={Boolean(mod.unlock_after_previous)}
                                onChange={(e) =>
                                  handleModuleRuleChange(mod.id, { unlock_after_previous: e.target.checked })
                                }
                              />
                              After prev
                            </label>
                          </div>
                        </div>

                        {/* Lessons inside module */}
                        {(mod.lessons || []).length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 12 }}>
                            {mod.lessons.map((les) => (
                              <div
                                key={les.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                  padding: '6px 10px',
                                  background: '#ffffff',
                                  borderRadius: 6,
                                  border: '1px solid #e2e8f0',
                                  fontSize: 12,
                                }}
                              >
                                <span style={{ fontWeight: 500, color: '#1e293b' }}>{les.title}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <input
                                      type="checkbox"
                                      checked={Boolean(les.unlock_after_previous)}
                                      onChange={(e) =>
                                        handleLessonRuleChange(mod.id, les.id, {
                                          unlock_after_previous: e.target.checked,
                                        })
                                      }
                                    />
                                    Sequential
                                  </label>
                                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <input
                                      type="checkbox"
                                      checked={Boolean(les.is_free_preview)}
                                      onChange={(e) =>
                                        handleLessonRuleChange(mod.id, les.id, {
                                          is_free_preview: e.target.checked,
                                        })
                                      }
                                    />
                                    Preview
                                  </label>
                                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <input
                                      type="checkbox"
                                      checked={les.is_required !== false}
                                      onChange={(e) =>
                                        handleLessonRuleChange(mod.id, les.id, {
                                          is_required: e.target.checked,
                                        })
                                      }
                                    />
                                    Required
                                  </label>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </SectionBlock>
          )}

          {activeTab === 'completion' && (
            <SectionBlock
              title="Assessment & Course Completion Rules"
              subtitle="Define exact criteria evaluated server-side by recalculate_course_progress."
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field label="Minimum Lesson Progress Required (%)">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="admin-input"
                    style={{ maxWidth: 200 }}
                    value={rules.completion_rules.min_progress_percent}
                    onChange={(e) =>
                      updateNestedRule('completion_rules', 'min_progress_percent', Number(e.target.value))
                    }
                  />
                </Field>
                <ToggleRow
                  label="Require All Mandatory Lessons"
                  description="Only lessons marked as Required count toward course completion."
                  checked={rules.completion_rules.require_required_lessons}
                  onChange={(v) => updateNestedRule('completion_rules', 'require_required_lessons', v)}
                />
                <ToggleRow
                  label="Require Passing All Required Quizzes"
                  description="Students must achieve a passing attempt on required lesson quizzes."
                  checked={rules.completion_rules.require_quizzes_passed}
                  onChange={(v) => updateNestedRule('completion_rules', 'require_quizzes_passed', v)}
                />
                <ToggleRow
                  label="Require Practical Exercises Completed"
                  description="Include coding/practical exercises in completion validation."
                  checked={rules.completion_rules.require_exercises_completed}
                  onChange={(v) => updateNestedRule('completion_rules', 'require_exercises_completed', v)}
                />
              </div>
            </SectionBlock>
          )}

          {activeTab === 'projects' && (
            <SectionBlock
              title="Project & Assignment Requirements"
              subtitle="Configure whether project approvals block course completion and certification."
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <ToggleRow
                  label="Require Approved Capstone / Course Projects"
                  description="Course status remains In Progress until all required course projects are approved."
                  checked={rules.completion_rules.require_projects_approved}
                  onChange={(v) => updateNestedRule('completion_rules', 'require_projects_approved', v)}
                />
                <ToggleRow
                  label="Require Project Approval for Certificate"
                  description="Enforce project submission approval before certificate eligibility is unlocked."
                  checked={rules.certificate_rules.require_project_approval}
                  onChange={(v) => updateNestedRule('certificate_rules', 'require_project_approval', v)}
                />
              </div>
            </SectionBlock>
          )}

          {activeTab === 'certificate' && (
            <SectionBlock
              title="Certificate Eligibility Rules"
              subtitle="Control when learners earn their verifiable LearnDepth Academy certificate."
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <ToggleRow
                  label="Issue Certificates for This Course"
                  description="Enable verifiable completion certificates."
                  checked={rules.certificate_rules.enabled}
                  onChange={(v) => updateNestedRule('certificate_rules', 'enabled', v)}
                />
                <ToggleRow
                  label="Auto-Unlock Certificate Eligibility Upon Completion"
                  description="Automatically mark student_enrollments.certificate_eligible = true when requirements are met."
                  checked={rules.certificate_rules.auto_issue}
                  onChange={(v) => updateNestedRule('certificate_rules', 'auto_issue', v)}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <Field label="Minimum Progress for Certificate (%)">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      className="admin-input"
                      value={rules.certificate_rules.min_progress_percent}
                      onChange={(e) =>
                        updateNestedRule('certificate_rules', 'min_progress_percent', Number(e.target.value))
                      }
                    />
                  </Field>
                  <Field label="Minimum Assessment Score (%)">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className="admin-input"
                      value={rules.certificate_rules.min_score_percent}
                      onChange={(e) =>
                        updateNestedRule('certificate_rules', 'min_score_percent', Number(e.target.value))
                      }
                    />
                  </Field>
                </div>
              </div>
            </SectionBlock>
          )}

          {activeTab === 'schedule' && (
            <SectionBlock
              title="Deadlines, Drip Schedule & Cohort Dates"
              subtitle="Automate time-based module releases and access windows."
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <ToggleRow
                  label="Enable Drip Content Schedule"
                  description="Release subsequent modules automatically at fixed day intervals after enrollment."
                  checked={rules.schedule_config.drip_enabled}
                  onChange={(v) => updateNestedRule('schedule_config', 'drip_enabled', v)}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <Field label="Drip Interval (Days per Module)">
                    <input
                      type="number"
                      min={1}
                      className="admin-input"
                      value={rules.schedule_config.drip_interval_days}
                      onChange={(e) =>
                        updateNestedRule('schedule_config', 'drip_interval_days', Number(e.target.value))
                      }
                    />
                  </Field>
                  <Field label="Access Duration (Days, blank = lifetime)">
                    <input
                      type="number"
                      min={1}
                      placeholder="Lifetime"
                      className="admin-input"
                      value={rules.schedule_config.access_duration_days ?? ''}
                      onChange={(e) =>
                        updateNestedRule(
                          'schedule_config',
                          'access_duration_days',
                          e.target.value ? Number(e.target.value) : null
                        )
                      }
                    />
                  </Field>
                  <Field label="Cohort Start Date">
                    <input
                      type="datetime-local"
                      className="admin-input"
                      value={toLocalDatetimeInput(rules.schedule_config.cohort_start_at)}
                      onChange={(e) =>
                        updateNestedRule(
                          'schedule_config',
                          'cohort_start_at',
                          e.target.value ? new Date(e.target.value).toISOString() : null
                        )
                      }
                    />
                  </Field>
                  <Field label="Cohort End Date">
                    <input
                      type="datetime-local"
                      className="admin-input"
                      value={toLocalDatetimeInput(rules.schedule_config.cohort_end_at)}
                      onChange={(e) =>
                        updateNestedRule(
                          'schedule_config',
                          'cohort_end_at',
                          e.target.value ? new Date(e.target.value).toISOString() : null
                        )
                      }
                    />
                  </Field>
                </div>
              </div>
            </SectionBlock>
          )}

          {activeTab === 'notifications' && (
            <SectionBlock
              title="Learner Notification Rules"
              subtitle="Control automated in-app notifications for enrollment, unlocks, deadlines, and certificates."
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <ToggleRow
                  label="Notify on Enrollment"
                  description="Send welcome notification when learner enrolls."
                  checked={rules.notification_settings.notify_on_enroll}
                  onChange={(v) => updateNestedRule('notification_settings', 'notify_on_enroll', v)}
                />
                <ToggleRow
                  label="Notify on Module Unlock"
                  description="Notify learners when scheduled or drip modules unlock."
                  checked={rules.notification_settings.notify_on_module_unlock}
                  onChange={(v) => updateNestedRule('notification_settings', 'notify_on_module_unlock', v)}
                />
                <ToggleRow
                  label="Deadline Reminders"
                  description="Send reminder before cohort/enrollment deadlines."
                  checked={rules.notification_settings.notify_on_deadline}
                  onChange={(v) => updateNestedRule('notification_settings', 'notify_on_deadline', v)}
                />
                <ToggleRow
                  label="Certificate Issued Notification"
                  description="Notify learner when certificate becomes ready to download."
                  checked={rules.notification_settings.notify_on_certificate}
                  onChange={(v) => updateNestedRule('notification_settings', 'notify_on_certificate', v)}
                />
              </div>
            </SectionBlock>
          )}

          {activeTab === 'advanced' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <SectionBlock
                title="Advanced Safeguards"
                subtitle="Configure strictness, overrides, and custom completion messaging."
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <ToggleRow
                    label="Strict Prerequisite Enforcement"
                    description="Block enrollment server-side if mandatory prerequisites are incomplete."
                    checked={rules.advanced_settings.strict_prerequisites}
                    onChange={(v) => updateNestedRule('advanced_settings', 'strict_prerequisites', v)}
                  />
                  <ToggleRow
                    label="Allow Audited Admin Overrides"
                    description="Permit admins to unlock modules or bypass prerequisites with an audit trail."
                    checked={rules.advanced_settings.allow_admin_overrides}
                    onChange={(v) => updateNestedRule('advanced_settings', 'allow_admin_overrides', v)}
                  />
                  <Field label="Custom Completion Banner Message">
                    <input
                      className="admin-input"
                      placeholder="Congratulations on completing this LearnDepth course!"
                      value={rules.advanced_settings.custom_completion_message || ''}
                      onChange={(e) =>
                        updateNestedRule('advanced_settings', 'custom_completion_message', e.target.value)
                      }
                    />
                  </Field>
                </div>
              </SectionBlock>

              {/* Non-Destructive Rule Simulator */}
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 18 }}>
                <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Play size={15} color="#046848" /> Rule Simulator (Safe Preview)
                </h3>
                <p style={{ margin: '0 0 12px', fontSize: 12, color: '#64748b' }}>
                  Simulate student access without modifying any database records.
                </p>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 12 }}>
                  <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={simScenario.isEnrolled}
                      onChange={(e) => setSimScenario((s) => ({ ...s, isEnrolled: e.target.checked }))}
                    />
                    Student Enrolled
                  </label>
                  <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    Days Since Enroll:
                    <input
                      type="number"
                      min={0}
                      className="admin-input"
                      style={{ width: 70, padding: '2px 6px', fontSize: 12 }}
                      value={simScenario.daysSinceEnroll}
                      onChange={(e) =>
                        setSimScenario((s) => ({ ...s, daysSinceEnroll: Number(e.target.value || 0) }))
                      }
                    />
                  </label>
                  <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    Simulated Quiz Score %:
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className="admin-input"
                      style={{ width: 70, padding: '2px 6px', fontSize: 12 }}
                      value={simScenario.quizScore}
                      onChange={(e) =>
                        setSimScenario((s) => ({ ...s, quizScore: Number(e.target.value || 0) }))
                      }
                    />
                  </label>
                </div>

                <div
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 8, color: simulation.canEnroll ? '#046848' : '#b91c1c' }}>
                    Enrollment Check: {simulation.enrollReason}
                  </div>
                  {simulation.modules.map((m) => (
                    <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                      {m.unlocked ? <Unlock size={13} color="#046848" /> : <Lock size={13} color="#b91c1c" />}
                      <strong>{m.title}:</strong>
                      <span style={{ color: m.unlocked ? '#046848' : '#64748b' }}>{m.reason}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audited Admin Override Panel */}
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 18 }}>
                <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={15} color="#046848" /> Audited Admin Overrides
                </h3>
                <form
                  onSubmit={handleCreateOverride}
                  style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 10, alignItems: 'end', marginBottom: 12 }}
                >
                  <Field label="Student (User ID)">
                    <select
                      className="admin-input"
                      value={overrideForm.studentId}
                      onChange={(e) => setOverrideForm((f) => ({ ...f, studentId: e.target.value }))}
                    >
                      <option value="">Select enrolled student...</option>
                      {enrolledStudents.map((s) => (
                        <option key={s.user_id} value={s.user_id}>
                          {s.user_id.slice(0, 8)}... ({s.progress_percent}% · {s.status})
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Override Action">
                    <select
                      className="admin-input"
                      value={overrideForm.overrideType}
                      onChange={(e) => setOverrideForm((f) => ({ ...f, overrideType: e.target.value }))}
                    >
                      <option value="unlock_module">Unlock Module</option>
                      <option value="unlock_lesson">Unlock Lesson</option>
                      <option value="bypass_prerequisite">Bypass Prerequisite</option>
                      <option value="grant_enrollment">Grant Enrollment</option>
                    </select>
                  </Field>
                  <Field label="Audit Reason">
                    <input
                      className="admin-input"
                      placeholder="Reason for exception..."
                      value={overrideForm.reason}
                      onChange={(e) => setOverrideForm((f) => ({ ...f, reason: e.target.value }))}
                    />
                  </Field>
                  <button
                    type="submit"
                    className="admin-btn admin-btn-primary"
                    disabled={submittingOverride}
                    style={{ height: 38 }}
                  >
                    {submittingOverride ? 'Logging...' : 'Apply Override'}
                  </button>
                </form>

                {overrideLogs.length > 0 && (
                  <div style={{ fontSize: 12, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {overrideLogs.slice(0, 5).map((log) => (
                      <div key={log.id} style={{ padding: '6px 10px', background: '#f8fafc', borderRadius: 6 }}>
                        <CheckCircle2 size={12} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                        <strong>{log.override_type}</strong> for <code>{log.student_id?.slice(0, 8)}</code> — {log.reason}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionBlock({ title, subtitle, children }) {
  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>{title}</h3>
      <p style={{ margin: '0 0 18px', fontSize: 13, color: '#64748b' }}>{subtitle}</p>
      {children}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 600, color: '#334155' }}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        padding: '10px 14px',
        borderRadius: 8,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        cursor: 'pointer',
      }}
    >
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{label}</div>
        <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{description}</div>
      </div>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: 17, height: 17, accentColor: '#046848' }}
      />
    </label>
  );
}
