import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  History,
  Loader2,
  RefreshCw,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { courseQualityService } from '../../../services/courseQualityService';
import CoursePreviewStudio from './CoursePreviewStudio';

const CATEGORY_LABELS = [
  { key: 'courseInfo', label: 'Course Information' },
  { key: 'curriculum', label: 'Curriculum Structure' },
  { key: 'lessonContent', label: 'Lesson Content' },
  { key: 'resources', label: 'Resource Availability' },
  { key: 'assessments', label: 'Assessment Readiness' },
  { key: 'exercises', label: 'Practical Exercises' },
  { key: 'projects', label: 'Project Readiness' },
  { key: 'learningRules', label: 'Learning Rules' },
  { key: 'certificate', label: 'Certificate Configuration' },
  { key: 'publishing', label: 'Publishing Readiness' },
];

const BADGE_MAP = {
  passed: { bg: '#dcfce7', color: '#15803d', label: 'Passed' },
  warning: { bg: '#fef3c7', color: '#92400e', label: 'Warning' },
  failed: { bg: '#fee2e2', color: '#991b1b', label: 'Failed' },
  not_applicable: { bg: '#f1f5f9', color: '#64748b', label: 'Not Applicable' },
};

export default function CourseQualityDashboard({
  courseId,
  onNavigateSection,
  onRequestPublish,
  onCourseUpdated,
}) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [audit, setAudit] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [previewLessonId, setPreviewLessonId] = useState(null);
  const [manualChecks, setManualChecks] = useState({
    previewReviewed: false,
    mobileReviewed: false,
  });
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  const runAudit = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    const { data, error } = await courseQualityService.runCourseQualityAudit(courseId);
    if (error || !data) {
      setErrorMsg(error?.message || 'Failed to run course quality audit.');
      setLoading(false);
      return;
    }
    setAudit(data);
    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    runAudit();
  }, [runAudit]);

  const handleReviewAction = async (nextReviewStatus) => {
    setReviewBusy(true);
    const { data, error } = await courseQualityService.reviewCourseSubmission(
      courseId,
      nextReviewStatus,
      reviewNotes || null
    );
    setReviewBusy(false);
    if (error) {
      setErrorMsg(error.message || 'Could not update review status.');
      return;
    }
    if (data && onCourseUpdated) onCourseUpdated(data);
    runAudit();
  };

  if (loading) {
    return (
      <div className="admin-card" style={{ padding: 48, textAlign: 'center' }}>
        <Loader2 size={24} className="admin-spinner" />
        <p style={{ margin: '10px 0 0', color: '#64748b' }}>Running automated course quality checks...</p>
      </div>
    );
  }

  if (errorMsg && !audit) {
    return <div className="admin-alert error">{errorMsg}</div>;
  }

  if (showPreview && audit) {
    return (
      <CoursePreviewStudio
        auditData={audit}
        initialLessonId={previewLessonId}
        onExitPreview={() => {
          setShowPreview(false);
          setPreviewLessonId(null);
        }}
      />
    );
  }

  const { readiness, categories, summary, issues, checklist, linkVerification, history, course } = audit;

  const readinessBanner =
    readiness === 'ready'
      ? { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', title: 'Ready to Publish', icon: ShieldCheck }
      : readiness === 'ready_with_warnings'
        ? { bg: '#fffbeb', border: '#fde68a', color: '#92400e', title: 'Ready with Warnings', icon: AlertTriangle }
        : { bg: '#fef2f2', border: '#fecaca', color: '#991b1b', title: 'Publication Blocked', icon: ShieldAlert };

  const BannerIcon = readinessBanner.icon;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Readiness Header */}
      <div
        style={{
          padding: '18px 20px',
          borderRadius: 12,
          background: readinessBanner.bg,
          border: `1px solid ${readinessBanner.border}`,
          color: readinessBanner.color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BannerIcon size={24} />
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{readinessBanner.title}</div>
            <div style={{ fontSize: 13, marginTop: 2 }}>
              {summary.criticalCount} critical error(s) · {summary.warningCount} warning(s) · Version{' '}
              {course?.version_number || 1}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={runAudit}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} /> Revalidate
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => {
              setPreviewLessonId(null);
              setShowPreview(true);
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Eye size={14} /> Interactive Student Preview
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={readiness === 'blocked'}
            onClick={() => onRequestPublish && onRequestPublish(audit)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Rocket size={14} /> {course?.publication_status === 'published' ? 'Republish Update' : 'Publish Course'}
          </button>
        </div>
      </div>

      {/* Course Readiness Summary Stats */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 10,
        }}
      >
        <StatCard label="Total Modules" value={summary.totalModules} />
        <StatCard label="Total Lessons" value={summary.totalLessons} />
        <StatCard label="Published Lessons" value={summary.publishedLessons} />
        <StatCard label="Draft Lessons" value={summary.draftLessons} />
        <StatCard label="Empty Content" value={summary.lessonsWithoutContent} warn={summary.lessonsWithoutContent > 0} />
        <StatCard label="Missing Resources" value={summary.missingResources} warn={summary.missingResources > 0} />
        <StatCard label="Unconfigured Quizzes" value={summary.unconfiguredAssessments} warn={summary.unconfiguredAssessments > 0} />
        <StatCard label="Broken References" value={summary.brokenReferences} warn={summary.brokenReferences > 0} />
      </div>

      {/* 10-Area Quality Overview */}
      <div className="admin-card" style={{ padding: 18 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
          Quality Assurance Overview
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          {CATEGORY_LABELS.map((cat) => {
            const state = categories[cat.key] || 'not_applicable';
            const badge = BADGE_MAP[state];
            return (
              <div
                key={cat.key}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>{cat.label}</span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: badge.bg,
                    color: badge.color,
                  }}
                >
                  {badge.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actionable Issues */}
      <div className="admin-card" style={{ padding: 18 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
          Validation Findings ({issues.length})
        </h3>
        {issues.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#046848', fontSize: 13 }}>
            <CheckCircle2 size={16} /> All automated quality checks passed!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {issues.map((iss) => (
              <div
                key={iss.id}
                style={{
                  padding: '10px 14px',
                  borderRadius: 8,
                  border: `1px solid ${iss.severity === 'critical' ? '#fecaca' : '#fde68a'}`,
                  background: iss.severity === 'critical' ? '#fef2f2' : '#fffbeb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  {iss.severity === 'critical' ? (
                    <XCircle size={16} color="#dc2626" style={{ marginTop: 2 }} />
                  ) : (
                    <AlertTriangle size={16} color="#d97706" style={{ marginTop: 2 }} />
                  )}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{iss.title}</div>
                    <div style={{ fontSize: 12, color: '#475569' }}>{iss.message}</div>
                  </div>
                </div>

                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  style={{ fontSize: 12, padding: '5px 10px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={() => {
                    if (iss.fixLessonId && iss.fixSection === 'content') {
                      navigate(`/admin/courses/${courseId}/lessons/${iss.fixLessonId}/content`);
                    } else if (onNavigateSection) {
                      onNavigateSection(iss.fixSection);
                    }
                  }}
                >
                  Fix <ArrowRight size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Publishing Checklist + Review */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
            <ClipboardList size={16} color="#046848" /> Publishing Checklist
          </h3>
          {checklist.map((grp) => (
            <div key={grp.group} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>{grp.group}</div>
              {grp.items.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, marginBottom: 4 }}>
                  {item.ok ? <CheckCircle2 size={14} color="#15803d" /> : <XCircle size={14} color="#dc2626" />}
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          ))}
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10, marginTop: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>Manual Review Sign-off</div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, marginBottom: 4 }}>
              <input
                type="checkbox"
                checked={manualChecks.previewReviewed}
                onChange={(e) => setManualChecks((p) => ({ ...p, previewReviewed: e.target.checked }))}
              />
              Student preview completed
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
              <input
                type="checkbox"
                checked={manualChecks.mobileReviewed}
                onChange={(e) => setManualChecks((p) => ({ ...p, mobileReviewed: e.target.checked }))}
              />
              Mobile layout reviewed
            </label>
          </div>
        </div>

        {/* Review Workflow & Publication History */}
        <div className="admin-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 700 }}>Admin Review Workflow</h3>
            <div style={{ fontSize: 12.5, color: '#475569', marginBottom: 8 }}>
              Current Review Status: <strong style={{ textTransform: 'capitalize' }}>{(course?.review_status || 'none').replace('_', ' ')}</strong>
            </div>
            <textarea
              className="admin-input"
              rows={2}
              placeholder="Optional review notes or requested changes..."
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={reviewBusy}
                onClick={() => handleReviewAction('pending_review')}
              >
                Submit for Review
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={reviewBusy}
                onClick={() => handleReviewAction('changes_requested')}
              >
                Request Changes
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                disabled={reviewBusy}
                onClick={() => handleReviewAction('approved')}
              >
                Approve
              </button>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <History size={15} color="#046848" /> Publication History
            </h4>
            {history.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>No publication events recorded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 190, overflowY: 'auto' }}>
                {history.map((h) => (
                  <div key={h.id} style={{ fontSize: 12, padding: '6px 10px', background: '#f8fafc', borderRadius: 6 }}>
                    <strong style={{ textTransform: 'capitalize' }}>{h.action.replace(/_/g, ' ')}</strong> (v{h.version_number}) ·{' '}
                    <span style={{ color: '#64748b' }}>{new Date(h.created_at).toLocaleString()}</span>
                    {h.notes && <div style={{ color: '#334155', marginTop: 2 }}>{h.notes}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* External Link Verification */}
      {linkVerification.length > 0 && (
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700 }}>External Link Verification</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {linkVerification.map((lk) => (
              <div
                key={lk.lessonId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  fontSize: 12.5,
                }}
              >
                <div>
                  <strong>{lk.title}</strong> — <span style={{ color: '#64748b' }}>{lk.url}</span>
                </div>
                <a href={lk.url} target="_blank" rel="noreferrer" style={{ color: '#046848', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  Verify Manually <ExternalLink size={12} />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, warn = false }) {
  return (
    <div
      className="admin-card"
      style={{
        padding: '12px 14px',
        borderColor: warn ? '#fecaca' : undefined,
        background: warn ? '#fef2f2' : undefined,
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 600, color: warn ? '#991b1b' : '#64748b' }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 800, color: warn ? '#991b1b' : '#0f172a', marginTop: 2 }}>{value}</div>
    </div>
  );
}
