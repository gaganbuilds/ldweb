import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Archive,
  Copy,
  Edit3,
  Eye,
  Loader2,
  Plus,
  RefreshCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ASSESSMENT_TYPES,
  courseAssessmentService,
} from '../../../services/courseAssessmentService';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import '../../styles/admin.css';

export default function AdminAssessmentDashboard({ embedded = false, fixedCourseId = '' }) {
  const navigate = useNavigate();

  const [assessments, setAssessments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState({
    totalAssessments: 0,
    published: 0,
    drafts: 0,
    totalQuestions: 0,
    totalAttempts: 0,
    averageScore: 0,
    awaitingGrading: 0,
  });

  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState(fixedCourseId);
  const [status, setStatus] = useState('');
  const [assessmentType, setAssessmentType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const reload = () => setRefreshTick((t) => t + 1);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const [dashRes, courseRes] = await Promise.all([
        courseAssessmentService.getAssessmentDashboardData({
          search,
          courseId: fixedCourseId || courseId,
          status,
          assessmentType,
        }),
        courseMarketplaceService.adminGetCourses(),
      ]);
      if (!active) return;
      if (dashRes.error) {
        setError(dashRes.error.message || 'Could not load assessments.');
      } else {
        setError('');
        setAssessments(dashRes.assessments);
        setStats(dashRes.stats);
      }
      setCourses(courseRes.data || []);
      setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [search, courseId, fixedCourseId, status, assessmentType, refreshTick]);

  return (
    <div className={embedded ? '' : 'admin-page'}>
      <div className="admin-page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="admin-page-title" style={{ fontSize: embedded ? 20 : undefined }}>
            Assessments & Quizzes
          </h1>
          <p className="admin-page-subtitle">
            Build quizzes, manage question banks, configure rules, and evaluate student attempts
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link
            to={`/admin/assessments/new${fixedCourseId ? `?courseId=${fixedCourseId}` : ''}`}
            className="admin-btn admin-btn-primary"
            style={{ textDecoration: 'none' }}
          >
            <Plus size={15} /> Create Assessment
          </Link>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={reload}>
            <RefreshCcw size={15} />
          </button>
        </div>
      </div>

      {/* Real DB-Backed Stats */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: 10,
          marginBottom: 16,
        }}
      >
        {[
          { label: 'Total Assessments', val: stats.totalAssessments },
          { label: 'Published', val: stats.published },
          { label: 'Drafts', val: stats.drafts },
          { label: 'Total Questions', val: stats.totalQuestions },
          { label: 'Total Attempts', val: stats.totalAttempts },
          { label: 'Avg Score', val: `${stats.averageScore}%` },
          { label: 'Needs Grading', val: stats.awaitingGrading },
        ].map((k) => (
          <div key={k.label} className="admin-card" style={{ padding: '12px 14px' }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>{k.label}</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#05192d', marginTop: 2 }}>
              {loading ? '—' : k.val}
            </div>
          </div>
        ))}
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 14 }}>{error}</div>}
      {msg && <div className="admin-alert success" style={{ marginBottom: 14 }}>{msg}</div>}

      <div className="admin-card">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
            <input
              className="admin-input"
              style={{ paddingLeft: 30 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assessments..."
            />
          </div>

          {!fixedCourseId && (
            <select
              className="admin-input"
              style={{ width: 180 }}
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}

          <select
            className="admin-input"
            style={{ width: 160 }}
            value={assessmentType}
            onChange={(e) => setAssessmentType(e.target.value)}
          >
            <option value="">All Types</option>
            {ASSESSMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            className="admin-input"
            style={{ width: 135 }}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Assessment</th>
                <th>Type</th>
                <th>Course</th>
                <th>Questions</th>
                <th>Attempts</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 30 }}>
                    <Loader2 className="spinner" size={18} /> Loading assessments...
                  </td>
                </tr>
              ) : assessments.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>
                    No assessments found.
                  </td>
                </tr>
              ) : (
                assessments.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong
                        style={{ cursor: 'pointer', color: '#05192d' }}
                        onClick={() => navigate(`/admin/assessments/${a.id}/edit`)}
                      >
                        {a.title}
                      </strong>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>
                      {(a.assessment_type || 'lesson_quiz').replace('_', ' ')}
                    </td>
                    <td>{a.course?.title || 'Standalone'}</td>
                    <td>{a.question_count}</td>
                    <td>{a.attempt_count}</td>
                    <td style={{ textTransform: 'capitalize' }}>
                      {a.publication_status || (a.is_published ? 'published' : 'draft')}
                    </td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => navigate(`/admin/assessments/${a.id}/edit`)}
                        title="Edit assessment"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => navigate(`/admin/assessments/${a.id}/edit?tab=preview`)}
                        title="Preview"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={async () => {
                          const { data, error: dupErr } =
                            await courseAssessmentService.duplicateAssessment(a.id);
                          if (dupErr) setError(dupErr.message);
                          else if (data) {
                            setMsg(`Duplicated "${a.title}" as "${data.title}".`);
                            reload();
                          }
                        }}
                        title="Duplicate"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={async () => {
                          await courseAssessmentService.setAssessmentStatus(a.id, 'archived');
                          reload();
                        }}
                        title="Archive"
                      >
                        <Archive size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        style={{ color: '#dc2626' }}
                        onClick={async () => {
                          if (!window.confirm(`Delete "${a.title}"?`)) return;
                          const { error: delErr } =
                            await courseAssessmentService.safeDeleteAssessment(a.id);
                          if (delErr) setError(delErr.message);
                          else reload();
                        }}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
