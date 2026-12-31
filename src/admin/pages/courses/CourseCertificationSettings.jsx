import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FolderKanban,
  Loader2,
  QrCode,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { supabase } from '../../../admin/services/supabase';
import { phase4Service } from '../../../services/phase4Service';

function ToggleField({ label, description, checked, onChange, disabled = false }) {
  return (
    <label
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 14,
        padding: '12px 14px',
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        background: disabled ? '#f8fafc' : '#ffffff',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}>{label}</div>
        {description && (
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2, lineHeight: 1.45 }}>
            {description}
          </div>
        )}
      </div>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: 18, height: 18, accentColor: '#046848', marginTop: 2, flexShrink: 0 }}
      />
    </label>
  );
}

export default function CourseCertificationSettings({
  courseId,
  form,
  onFieldsPatch,
  autosave,
  onSaveNow,
  onNavigateSection,
}) {
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [categories, setCategories] = useState([]);
  const [projects, setProjects] = useState([]);
  const [counts, setCounts] = useState({
    modules: 0,
    requiredLessons: 0,
    optionalLessons: 0,
    quizzes: 0,
    exercises: 0,
  });

  useEffect(() => {
    let active = true;
    const loadMeta = async () => {
      setLoadingMeta(true);
      const [tplRes, catRes, modRes, lessonRes, quizRes, exRes, projRes] = await Promise.all([
        phase4Service.adminGetTemplates(),
        supabase.from('certificate_categories').select('id, name, slug').eq('active', true).order('name'),
        supabase.from('course_modules').select('id', { count: 'exact', head: true }).eq('course_id', courseId),
        supabase
          .from('course_lessons')
          .select('id, is_required, module:course_modules!inner(course_id)')
          .eq('module.course_id', courseId),
        supabase.from('quizzes').select('id', { count: 'exact', head: true }).eq('course_id', courseId),
        supabase.from('practical_exercises').select('id', { count: 'exact', head: true }).eq('course_id', courseId),
        supabase
          .from('projects')
          .select('id, title, publication_status, is_mandatory_for_certificate, evaluation_type')
          .eq('course_id', courseId)
          .order('created_at', { ascending: false }),
      ]);

      if (!active) return;
      setTemplates(tplRes.data || []);
      setCategories(catRes.data || []);
      setProjects(projRes.data || []);

      const allLessons = lessonRes.data || [];
      const reqCount = allLessons.filter((l) => l.is_required !== false).length;
      setCounts({
        modules: modRes.count || 0,
        requiredLessons: reqCount,
        optionalLessons: allLessons.length - reqCount,
        quizzes: quizRes.count || 0,
        exercises: exRes.count || 0,
      });
      setLoadingMeta(false);
    };

    loadMeta();
    return () => {
      active = false;
    };
  }, [courseId]);

  const completionRules = useMemo(
    () => ({
      min_progress_percent: 100,
      require_required_lessons: true,
      require_quizzes_passed: true,
      require_exercises_completed: false,
      require_projects_approved: false,
      ...(form.completion_rules || {}),
    }),
    [form.completion_rules]
  );

  const certificateRules = useMemo(
    () => ({
      enabled: form.certificate_available !== false,
      auto_issue: true,
      require_all_assessments: true,
      require_project_approval: Boolean(form.require_project_approval),
      min_score_percent: 60,
      min_progress_percent: 100,
      ...(form.certificate_rules || {}),
    }),
    [form.certificate_rules, form.certificate_available, form.require_project_approval]
  );

  const certEnabled = Boolean(form.certificate_available) && certificateRules.enabled !== false;
  const autoIssue = certificateRules.auto_issue !== false;
  const projectApprovalRequired =
    Boolean(form.require_project_approval) ||
    Boolean(certificateRules.require_project_approval) ||
    Boolean(completionRules.require_projects_approved);

  const selectedTemplate = useMemo(() => {
    if (form.certificate_template_id) {
      return templates.find((t) => t.id === form.certificate_template_id) || templates.find((t) => t.is_default) || templates[0] || null;
    }
    return templates.find((t) => t.is_default) || templates[0] || null;
  }, [templates, form.certificate_template_id]);

  const patchCertEnabled = (enabled) => {
    onFieldsPatch({
      certificate_available: enabled,
      certificate_rules: {
        ...certificateRules,
        enabled,
      },
    });
  };

  const patchCompletionRule = (key, val) => {
    const nextComp = { ...completionRules, [key]: val };
    const nextCert = { ...certificateRules };
    if (key === 'require_quizzes_passed') nextCert.require_all_assessments = val;
    if (key === 'min_progress_percent') nextCert.min_progress_percent = val;
    onFieldsPatch({
      completion_rules: nextComp,
      certificate_rules: nextCert,
    });
  };

  const patchCertRule = (key, val) => {
    const nextCert = { ...certificateRules, [key]: val };
    const nextComp = { ...completionRules };
    if (key === 'min_progress_percent') nextComp.min_progress_percent = val;
    if (key === 'require_all_assessments') nextComp.require_quizzes_passed = val;
    onFieldsPatch({
      certificate_rules: nextCert,
      completion_rules: nextComp,
    });
  };

  const patchProjectApproval = (required) => {
    onFieldsPatch({
      require_project_approval: required,
      certificate_rules: {
        ...certificateRules,
        require_project_approval: required,
      },
      completion_rules: {
        ...completionRules,
        require_projects_approved: required,
      },
    });
  };

  const validations = useMemo(() => {
    const items = [];
    if (!certEnabled) {
      items.push({
        level: 'info',
        title: 'Certificates disabled for this course',
        detail: 'Publishing is not blocked. Students will not receive a certificate upon completion.',
      });
      return items;
    }

    if (!selectedTemplate) {
      items.push({
        level: 'error',
        title: 'No certificate template available',
        detail: 'Create or select a certificate template in Course Certificates before publishing.',
      });
    }

    const minProg = Number(certificateRules.min_progress_percent ?? 100);
    if (Number.isNaN(minProg) || minProg < 1 || minProg > 100) {
      items.push({
        level: 'error',
        title: 'Invalid completion threshold',
        detail: 'Minimum progress for certificate eligibility must be between 1% and 100%.',
      });
    } else if (minProg < 80) {
      items.push({
        level: 'warning',
        title: 'Low completion threshold',
        detail: `Students can become eligible at ${minProg}% progress. Recommended: 100%.`,
      });
    }

    const minScore = Number(certificateRules.min_score_percent ?? 60);
    if (Number.isNaN(minScore) || minScore < 0 || minScore > 100) {
      items.push({
        level: 'error',
        title: 'Invalid minimum assessment score',
        detail: 'Minimum quiz score percentage must be between 0% and 100%.',
      });
    }

    if (completionRules.require_quizzes_passed && counts.quizzes === 0) {
      items.push({
        level: 'warning',
        title: 'Quiz passing required, but no quizzes exist',
        detail: 'Add a quiz in Assessments or disable the quiz passing requirement.',
      });
    }

    if (completionRules.require_exercises_completed && counts.exercises === 0) {
      items.push({
        level: 'warning',
        title: 'Practical exercises required, but none exist',
        detail: 'Add a practical exercise or disable the exercise requirement.',
      });
    }

    const publishedProjects = projects.filter((p) => p.publication_status === 'published');
    if (projectApprovalRequired && publishedProjects.length === 0) {
      items.push({
        level: 'warning',
        title: 'Project approval required, but no published projects exist',
        detail: 'Publish at least one project in Projects & Assignments or disable project approval.',
      });
    }

    if (counts.requiredLessons === 0) {
      items.push({
        level: 'warning',
        title: 'No required lessons found',
        detail: 'Students cannot earn a certificate until published required lessons exist.',
      });
    }

    return items;
  }, [certEnabled, selectedTemplate, certificateRules, completionRules, counts, projects, projectApprovalRequired]);

  const errorCount = validations.filter((v) => v.level === 'error').length;
  const warningCount = validations.filter((v) => v.level === 'warning').length;

  const displayTitle = (form.certificate_display_name || '').trim() || form.title || 'Course Title';
  const displayDesc =
    (form.certificate_description || '').trim() ||
    selectedTemplate?.description ||
    'has successfully fulfilled all curriculum and assessment requirements for';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header Bar */}
      <div
        className="admin-card"
        style={{
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: 18, color: '#05192d', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={18} color="#046848" /> Course Certification Configuration
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
            Configure certificate availability, server-enforced completion & assessment thresholds, project approval, and template branding.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {autosave?.status === 'saving' && (
            <span style={{ fontSize: 12.5, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Loader2 size={14} className="admin-spinner" /> Saving...
            </span>
          )}
          {autosave?.status === 'saved' && (
            <span style={{ fontSize: 12.5, color: '#046848', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={14} /> Saved
            </span>
          )}
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => onSaveNow && onSaveNow()}
            disabled={autosave?.status === 'saving'}
          >
            Save Certification Settings
          </button>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: 18,
          alignItems: 'start',
        }}
      >
        {/* LEFT COLUMN — Settings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* A. Certificate Availability */}
          <section className="admin-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 16, color: '#05192d' }}>A. Certificate Availability</h3>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#64748b' }}>
              Enable verifiable certificates and choose how they are issued once requirements are met.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <ToggleField
                label="Enable Certificates for This Course"
                description="Students who satisfy all configured requirements become eligible for a verifiable LearnDepth Academy certificate."
                checked={certEnabled}
                onChange={patchCertEnabled}
              />

              {certEnabled && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label className="admin-label" htmlFor="cert-issuance-mode">Issuance Mode</label>
                      <select
                        id="cert-issuance-mode"
                        className="admin-input"
                        value={autoIssue ? 'auto' : 'admin'}
                        onChange={(e) => patchCertRule('auto_issue', e.target.value === 'auto')}
                      >
                        <option value="auto">Automatic after eligibility</option>
                        <option value="admin">Admin approval required</option>
                      </select>
                    </div>

                    <div>
                      <label className="admin-label" htmlFor="cert-category">Certificate Category</label>
                      <select
                        id="cert-category"
                        className="admin-input"
                        value={form.certificate_category_id || ''}
                        onChange={(e) => onFieldsPatch({ certificate_category_id: e.target.value || null })}
                      >
                        <option value="">Course Completion (Default)</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="admin-label" htmlFor="cert-display-name">Certificate Display Name</label>
                    <input
                      id="cert-display-name"
                      className="admin-input"
                      value={form.certificate_display_name || ''}
                      onChange={(e) => onFieldsPatch({ certificate_display_name: e.target.value })}
                      placeholder={form.title || 'Defaults to Course Title'}
                    />
                  </div>

                  <div>
                    <label className="admin-label" htmlFor="cert-description">Certificate Description</label>
                    <textarea
                      id="cert-description"
                      className="admin-input"
                      rows={2}
                      value={form.certificate_description || ''}
                      onChange={(e) => onFieldsPatch({ certificate_description: e.target.value })}
                      placeholder={selectedTemplate?.description || 'has successfully fulfilled all curriculum and assessment requirements for'}
                    />
                  </div>
                </>
              )}
            </div>
          </section>

          {/* B. Course Completion & Assessment Requirements */}
          <section className="admin-card" style={{ padding: 20, opacity: certEnabled ? 1 : 0.6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: '#05192d' }}>B. Completion & Assessment Requirements</h3>
              {!loadingMeta && (
                <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>
                  {counts.modules} modules · {counts.requiredLessons} required / {counts.optionalLessons} optional lessons
                </span>
              )}
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#64748b' }}>
              Enforced server-side by <code>recalculate_course_progress</code>. Students cannot earn a certificate merely by opening the final lesson.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <ToggleField
                label="Require All Required Lessons Completed"
                description="Only lessons marked as Required count toward eligibility; optional lessons remain non-blocking."
                checked={completionRules.require_required_lessons}
                disabled={!certEnabled}
                onChange={(v) => patchCompletionRule('require_required_lessons', v)}
              />

              <ToggleField
                label={`Require Passing All Required Quizzes (${counts.quizzes} in course)`}
                description="Students must achieve a passing attempt meeting the minimum assessment score below."
                checked={completionRules.require_quizzes_passed}
                disabled={!certEnabled}
                onChange={(v) => patchCompletionRule('require_quizzes_passed', v)}
              />

              <ToggleField
                label={`Require Practical Exercises Completed (${counts.exercises} in course)`}
                description="All required coding/practical exercise lessons must be completed."
                checked={completionRules.require_exercises_completed}
                disabled={!certEnabled}
                onChange={(v) => patchCompletionRule('require_exercises_completed', v)}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 4 }}>
                <div>
                  <label className="admin-label" htmlFor="cert-min-progress">Minimum Course Progress (%)</label>
                  <input
                    id="cert-min-progress"
                    type="number"
                    min={1}
                    max={100}
                    className="admin-input"
                    disabled={!certEnabled}
                    value={certificateRules.min_progress_percent ?? 100}
                    onChange={(e) => patchCertRule('min_progress_percent', Number(e.target.value))}
                  />
                </div>

                <div>
                  <label className="admin-label" htmlFor="cert-min-score">Minimum Assessment Score (%)</label>
                  <input
                    id="cert-min-score"
                    type="number"
                    min={0}
                    max={100}
                    className="admin-input"
                    disabled={!certEnabled || !completionRules.require_quizzes_passed}
                    value={certificateRules.min_score_percent ?? 60}
                    onChange={(e) => patchCertRule('min_score_percent', Number(e.target.value))}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* C. Project Approval Requirements */}
          <section className="admin-card" style={{ padding: 20, opacity: certEnabled ? 1 : 0.6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: '#05192d', display: 'flex', alignItems: 'center', gap: 7 }}>
                <FolderKanban size={16} color="#046848" /> C. Project Approval Requirements
              </h3>
              {onNavigateSection && (
                <button
                  type="button"
                  onClick={() => onNavigateSection('projects')}
                  style={{ background: 'none', border: 'none', color: '#046848', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Manage Projects →
                </button>
              )}
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: '#64748b' }}>
              Integrates with Phase 4 project evaluation and <code>courses.require_project_approval</code>.
            </p>

            <ToggleField
              label="Require Project Submission & Admin Approval"
              description="Students must submit and receive 'Approved' status on published course projects before certificate eligibility unlocks."
              checked={projectApprovalRequired}
              disabled={!certEnabled}
              onChange={patchProjectApproval}
            />

            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                Associated Course Projects ({projects.length})
              </div>
              {projects.length === 0 ? (
                <div style={{ fontSize: 12.5, color: '#64748b', padding: '8px 10px', background: '#f8fafc', borderRadius: 8 }}>
                  No projects linked to this course yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {projects.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: '1px solid #e2e8f0',
                        fontSize: 12.5,
                      }}
                    >
                      <span style={{ fontWeight: 600, color: '#0f172a' }}>{p.title}</span>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {p.is_mandatory_for_certificate && (
                          <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 999, background: '#ecfdf5', color: '#046848', fontWeight: 600 }}>
                            Mandatory
                          </span>
                        )}
                        <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 999, background: '#f1f5f9', color: '#475569', textTransform: 'capitalize' }}>
                          {p.publication_status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* D. Certificate Template Selection */}
          <section className="admin-card" style={{ padding: 20, opacity: certEnabled ? 1 : 0.6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: '#05192d' }}>D. Certificate Template</h3>
              <Link
                to="/admin/course-certificates"
                style={{ fontSize: 12, fontWeight: 600, color: '#046848', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                Edit Templates <ExternalLink size={12} />
              </Link>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: '#64748b' }}>
              Select from existing <code>certificate_templates</code> used by the PDF generator.
            </p>

            <select
              className="admin-input"
              disabled={!certEnabled || loadingMeta}
              value={form.certificate_template_id || ''}
              onChange={(e) => onFieldsPatch({ certificate_template_id: e.target.value || null })}
            >
              <option value="">Use Default Platform Template</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} {tpl.is_default ? '(Default)' : ''}
                </option>
              ))}
            </select>

            {selectedTemplate && (
              <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 8, background: '#f8fafc', fontSize: 12, color: '#475569', display: 'grid', gap: 3 }}>
                <div><strong>Heading:</strong> {selectedTemplate.heading}</div>
                <div><strong>Issuer:</strong> {selectedTemplate.issuer_name} · {selectedTemplate.issuer_designation}</div>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN — Certificate Preview & Eligibility Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* E. Certificate Preview */}
          <section className="admin-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15.5, color: '#05192d' }}>Certificate Preview</h3>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 999, background: '#fef3c7', color: '#92400e' }}>
                Preview Only · Placeholders
              </span>
            </div>

            <div
              style={{
                border: '6px double #046848',
                borderRadius: 12,
                padding: '24px 20px',
                background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
                textAlign: 'center',
                position: 'relative',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', color: '#046848', textTransform: 'uppercase', marginBottom: 6 }}>
                LearnDepth Academy
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#05192d', marginBottom: 10 }}>
                {selectedTemplate?.heading || 'Certificate of Completion'}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>This is proudly presented to</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#004e35', margin: '6px 0', borderBottom: '1px dashed #94a3b8', display: 'inline-block', padding: '0 18px 3px' }}>
                [Student Name Placeholder]
              </div>
              <div style={{ fontSize: 12, color: '#475569', margin: '8px auto', maxWidth: 400, lineHeight: 1.45 }}>
                {displayDesc}
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#05192d', marginBottom: 16 }}>
                {displayTitle}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 10, borderTop: '1px solid #cbd5e1', paddingTop: 12, textAlign: 'left', fontSize: 11, color: '#475569' }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{selectedTemplate?.issuer_name || 'LearnDepth Academy'}</div>
                  <div>{selectedTemplate?.issuer_designation || 'Authorized Signatory'}</div>
                  <div style={{ marginTop: 4, color: '#64748b' }}>Date: [Completion Date]</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#ffffff' }}>
                    <QrCode size={22} color="#046848" />
                    <span style={{ fontSize: 10, fontWeight: 600 }}>QR Verify</span>
                  </div>
                  <div style={{ marginTop: 4, fontFamily: 'monospace', fontSize: 10 }}>
                    LDA-CERT-2026-XXXXXXXX
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* F. Live Eligibility Summary & Validation */}
          <section className="admin-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15.5, color: '#05192d', display: 'flex', alignItems: 'center', gap: 7 }}>
                <ShieldCheck size={16} color="#046848" /> Eligibility Summary & Validation
              </h3>
              <span style={{ fontSize: 12, fontWeight: 600, color: errorCount > 0 ? '#dc2626' : warningCount > 0 ? '#b45309' : '#046848' }}>
                {errorCount} errors · {warningCount} warnings
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12.5, marginBottom: 14, padding: 12, borderRadius: 10, background: '#f8fafc' }}>
              <div><strong>Status:</strong> {certEnabled ? 'Enabled' : 'Disabled'}</div>
              <div><strong>Issuance:</strong> {autoIssue ? 'Automatic' : 'Admin Approval'}</div>
              <div><strong>Min Progress:</strong> {certificateRules.min_progress_percent ?? 100}%</div>
              <div><strong>Quizzes:</strong> {completionRules.require_quizzes_passed ? `Pass >= ${certificateRules.min_score_percent ?? 60}%` : 'Optional'}</div>
              <div><strong>Exercises:</strong> {completionRules.require_exercises_completed ? 'Required' : 'Optional'}</div>
              <div><strong>Projects:</strong> {projectApprovalRequired ? 'Approval Required' : 'Optional'}</div>
              <div style={{ gridColumn: '1 / -1' }}><strong>Template:</strong> {selectedTemplate?.name || 'None configured'}</div>
            </div>

            {validations.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, borderRadius: 8, background: '#ecfdf5', color: '#065f46', fontSize: 12.5, fontWeight: 600 }}>
                <FileCheck2 size={16} />
                <span>Certification configuration is valid and ready for publishing.</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {validations.map((item, idx) => {
                  const isErr = item.level === 'error';
                  const isWarn = item.level === 'warning';
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        gap: 8,
                        alignItems: 'flex-start',
                        padding: '9px 11px',
                        borderRadius: 8,
                        background: isErr ? '#fef2f2' : isWarn ? '#fffbeb' : '#f8fafc',
                        border: `1px solid ${isErr ? '#fecaca' : isWarn ? '#fde68a' : '#e2e8f0'}`,
                        fontSize: 12.5,
                      }}
                    >
                      {isErr ? (
                        <XCircle size={15} color="#dc2626" style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : (
                        <AlertTriangle size={15} color={isWarn ? '#d97706' : '#475569'} style={{ flexShrink: 0, marginTop: 2 }} />
                      )}
                      <div>
                        <strong style={{ display: 'block', color: isErr ? '#991b1b' : isWarn ? '#92400e' : '#1e293b' }}>
                          {item.title}
                        </strong>
                        <span style={{ color: '#475569' }}>{item.detail}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
