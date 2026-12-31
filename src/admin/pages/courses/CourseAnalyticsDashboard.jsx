import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FolderGit2,
  GitCompare,
  HeartPulse,
  Loader2,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  courseAnalyticsService,
  downloadCsvReport,
  getDateRangeBounds,
} from '../../../services/courseAnalyticsService';
import { courseQualityService } from '../../../services/courseQualityService';
import '../../styles/admin.css';

const SUB_TABS = [
  { key: 'overview', label: 'Overview & Trends', icon: BarChart3 },
  { key: 'progression', label: 'Modules & Lessons', icon: BookOpen },
  { key: 'assessments', label: 'Quizzes & Projects', icon: ClipboardCheck },
  { key: 'students', label: 'Students', icon: Users },
  { key: 'compare', label: 'Course Comparison', icon: GitCompare },
  { key: 'health', label: 'Content Health', icon: HeartPulse },
];

export default function CourseAnalyticsDashboard({ courseId: propCourseId, embedded = false, onNavigateSection }) {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const courseId = propCourseId || routeId;

  const [activeTab, setActiveTab] = useState('overview');
  const [rangeKey, setRangeKey] = useState('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [lessonTypeFilter, setLessonTypeFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [analytics, setAnalytics] = useState(null);

  // Student table state
  const [studentSearch, setStudentSearch] = useState('');
  const [studentStatus, setStudentStatus] = useState('');
  const [studentPage, setStudentPage] = useState(1);
  const [studentData, setStudentData] = useState({ total: 0, rows: [] });
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Comparison & Health state
  const [comparisonRows, setComparisonRows] = useState([]);
  const [healthAudit, setHealthAudit] = useState(null);

  const bounds = useMemo(
    () => getDateRangeBounds(rangeKey, customStart, customEnd),
    [rangeKey, customStart, customEnd]
  );

  const loadOverview = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setErrorMsg('');
    const { data, error } = await courseAnalyticsService.getCourseAnalyticsOverview(courseId, bounds);
    if (error) {
      const msg = String(error.message || '');
      setErrorMsg(
        msg.includes('does not exist')
          ? 'Phase 10 analytics RPCs are not installed yet. Run setup_course_builder_phase10.sql in Supabase.'
          : msg || 'Failed to load course analytics.'
      );
      setLoading(false);
      return;
    }
    setAnalytics(data);
    setLoading(false);
  }, [courseId, bounds]);

  const loadStudents = useCallback(async () => {
    if (!courseId) return;
    setStudentsLoading(true);
    const { data } = await courseAnalyticsService.getCourseStudentAnalytics(courseId, {
      search: studentSearch,
      status: studentStatus,
      page: studentPage,
      pageSize: 15,
    });
    if (data) setStudentData(data);
    setStudentsLoading(false);
  }, [courseId, studentSearch, studentStatus, studentPage]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === 'students') loadStudents();
  }, [activeTab, loadStudents]);

  useEffect(() => {
    if (activeTab === 'compare' && comparisonRows.length === 0) {
      courseAnalyticsService.getCoursesComparisonAnalytics([]).then(({ data }) => setComparisonRows(data || []));
    }
    if (activeTab === 'health' && !healthAudit && courseId) {
      courseQualityService.runCourseQualityAudit(courseId).then(({ data }) => setHealthAudit(data));
    }
  }, [activeTab, comparisonRows.length, healthAudit, courseId]);

  const filteredLessons = useMemo(() => {
    const list = analytics?.lessons || [];
    return list.filter((l) => {
      if (moduleFilter && l.module_id !== moduleFilter) return false;
      if (lessonTypeFilter && l.lesson_type !== lessonTypeFilter) return false;
      return true;
    });
  }, [analytics?.lessons, moduleFilter, lessonTypeFilter]);

  const handleExportOverviewCsv = () => {
    if (!analytics) return;
    const ov = analytics.overview;
    downloadCsvReport({
      filename: `${analytics.course?.slug || 'course'}-performance.csv`,
      reportTitle: `Course Performance — ${analytics.course?.title}`,
      dateRangeLabel: bounds.label,
      headers: ['Metric', 'Value'],
      rows: [
        ['Total Active Enrollments', ov.total_enrollments],
        ['Active Students (Period)', ov.active_students],
        ['Completed Students', ov.completed_students],
        ['In Progress Students', ov.in_progress_students],
        ['Not Started Students', ov.not_started_students],
        ['Completion Rate (%)', ov.completion_rate],
        ['Average Progress (%)', ov.avg_progress],
        ['Total Lessons', ov.total_lessons],
        ['Total Lesson Completions', ov.total_lesson_completions],
        ['Quiz Attempts', ov.quiz_attempts],
        ['Average Quiz Score (%)', ov.avg_quiz_score ?? 'N/A'],
        ['Project Submissions', ov.project_submissions],
        ['Approved Projects', ov.project_approved],
        ['Certificates Issued', ov.certificates_issued],
      ],
    });
  };

  const handleExportStudentsCsv = async () => {
    const { data } = await courseAnalyticsService.getCourseStudentAnalytics(courseId, {
      search: studentSearch,
      status: studentStatus,
      page: 1,
      pageSize: 100,
    });
    const rows = (data?.rows || []).map((r) => [
      r.student_name,
      r.student_email || '',
      r.enrolled_at ? new Date(r.enrolled_at).toISOString().slice(0, 10) : '',
      r.status,
      `${r.progress_percent || 0}%`,
      r.completed_lessons || 0,
      r.avg_quiz_score ?? 'N/A',
      r.passed_exercises || 0,
      r.latest_project_status || 'None',
      r.certificate_status || (r.certificate_eligible ? 'Eligible' : 'Not Issued'),
      r.last_activity ? new Date(r.last_activity).toISOString().slice(0, 10) : '',
    ]);
    downloadCsvReport({
      filename: `${analytics?.course?.slug || 'course'}-students.csv`,
      reportTitle: `Student Progress Report — ${analytics?.course?.title}`,
      dateRangeLabel: bounds.label,
      headers: [
        'Student Name',
        'Email',
        'Enrolled Date',
        'Status',
        'Progress',
        'Completed Lessons',
        'Avg Quiz Score',
        'Passed Exercises',
        'Project Status',
        'Certificate Status',
        'Last Activity',
      ],
      rows,
    });
  };

  const handleExportQuizzesCsv = () => {
    const rows = (analytics?.quizzes || []).map((q) => [
      q.title,
      q.attempts,
      q.unique_students,
      q.avg_score ?? 'No attempts',
      q.pass_rate != null ? `${q.pass_rate}%` : 'No attempts',
      `${q.passing_score || 60}%`,
    ]);
    downloadCsvReport({
      filename: `${analytics?.course?.slug || 'course'}-quizzes.csv`,
      reportTitle: `Quiz Performance — ${analytics?.course?.title}`,
      dateRangeLabel: bounds.label,
      headers: ['Quiz Title', 'Attempts', 'Unique Students', 'Avg Score', 'Pass Rate', 'Passing Threshold'],
      rows,
    });
  };

  if (loading) {
    return (
      <div className="admin-card" style={{ padding: 48, textAlign: 'center' }}>
        <Loader2 size={24} className="admin-spinner" />
        <p style={{ margin: '10px 0 0', color: '#64748b' }}>Computing database-backed course analytics...</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className={embedded ? '' : 'admin-page'}>
        <div className="admin-alert error">{errorMsg}</div>
      </div>
    );
  }

  const ov = analytics?.overview || {};

  return (
    <div className={embedded ? '' : 'admin-page'} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header & Filters */}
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
          {!embedded && (
            <Link
              to={`/admin/courses/${courseId}/builder`}
              style={{ fontSize: 12.5, color: '#046848', display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 4 }}
            >
              <ArrowLeft size={13} /> Back to Course Builder
            </Link>
          )}
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
            Course Analytics: {analytics?.course?.title}
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#64748b' }}>
            Real-time metrics derived from enrollments, lesson progress, assessments, projects, and certificates.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="admin-input"
            style={{ width: 150, padding: '6px 10px', fontSize: 12.5 }}
            value={rangeKey}
            onChange={(e) => setRangeKey(e.target.value)}
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
            <option value="custom">Custom Range</option>
          </select>

          {rangeKey === 'custom' && (
            <>
              <input
                type="date"
                className="admin-input"
                style={{ width: 140, padding: '5px 8px', fontSize: 12 }}
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
              />
              <input
                type="date"
                className="admin-input"
                style={{ width: 140, padding: '5px 8px', fontSize: 12 }}
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
              />
            </>
          )}

          <button type="button" className="admin-btn admin-btn-secondary" onClick={loadOverview}>
            <RefreshCw size={13} /> Refresh
          </button>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={handleExportOverviewCsv}>
            <Download size={13} /> Export Summary CSV
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {SUB_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '8px 14px',
                borderRadius: 9,
                border: `1px solid ${active ? '#046848' : '#e2e8f0'}`,
                background: active ? '#046848' : '#ffffff',
                color: active ? '#ffffff' : '#334155',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <>
          {/* KPI Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
            <KpiCard label="Total Enrollments" value={ov.total_enrollments} sub="Excludes cancelled" />
            <KpiCard label="Active Students" value={ov.active_students} sub="Activity in selected window" />
            <KpiCard label="Completed Students" value={ov.completed_students} sub={`${ov.completion_rate}% completion rate`} />
            <KpiCard label="Currently Learning" value={ov.in_progress_students} sub={`Avg progress ${ov.avg_progress}%`} />
            <KpiCard label="Not Started" value={ov.not_started_students} sub="0% progress" />
            <KpiCard label="Lesson Completions" value={ov.total_lesson_completions} sub={`Across ${ov.total_lessons} lessons`} />
            <KpiCard label="Quiz Attempts" value={ov.quiz_attempts} sub={ov.avg_quiz_score != null ? `Avg ${ov.avg_quiz_score}%` : 'No attempts'} />
            <KpiCard label="Project Submissions" value={ov.project_submissions} sub={`${ov.project_approved} approved`} />
            <KpiCard label="Certificates Issued" value={ov.certificates_issued} sub={`${ov.certificates_eligible_pending} eligible pending`} />
          </div>

          {/* Charts Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
            <div className="admin-card" style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700 }}>Enrollment Trend</h3>
              <EnrollmentLineChart data={analytics?.enrollment_trend || []} />
            </div>

            <div className="admin-card" style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700 }}>Enrollment Status Distribution</h3>
              <StatusDonutChart
                items={[
                  { label: 'Completed', value: ov.completed_students || 0, color: '#046848' },
                  { label: 'In Progress', value: ov.in_progress_students || 0, color: '#84cc16' },
                  { label: 'Not Started', value: ov.not_started_students || 0, color: '#94a3b8' },
                  { label: 'Cancelled', value: ov.cancelled_enrollments || 0, color: '#ef4444' },
                ]}
              />
            </div>
          </div>

          {/* Exercises & Certificates Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            <div className="admin-card" style={{ padding: 18 }}>
              <h4 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700 }}>Practical Exercises</h4>
              <div style={{ fontSize: 13, color: '#334155', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div>Total Submissions: <strong>{ov.exercise_submissions}</strong></div>
                <div>Unique Participating Students: <strong>{ov.exercise_unique_students}</strong></div>
                <div>Passed Submissions: <strong>{ov.exercise_passed}</strong></div>
              </div>
            </div>
            <div className="admin-card" style={{ padding: 18 }}>
              <h4 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Award size={15} color="#046848" /> Certificate Pipeline
              </h4>
              <div style={{ fontSize: 13, color: '#334155', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div>Issued: <strong>{ov.certificates_issued}</strong></div>
                <div>Eligible & Awaiting Claim/Issuance: <strong>{ov.certificates_eligible_pending}</strong></div>
                <div>Revoked: <strong>{ov.certificates_revoked}</strong></div>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'progression' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="admin-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700 }}>Module Progression</h3>
            {(analytics?.modules || []).length === 0 ? (
              <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No modules in this course yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {analytics.modules.map((m) => {
                  const pct = ov.total_enrollments > 0 ? Math.min(100, Math.round((m.students_accessed / ov.total_enrollments) * 100)) : 0;
                  return (
                    <div key={m.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                        <strong>{m.title}</strong>
                        <span style={{ color: '#64748b' }}>
                          {m.students_accessed} student(s) accessed ({pct}%) · {m.total_lesson_completions} lesson completions
                        </span>
                      </div>
                      <div style={{ height: 8, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: '#046848' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="admin-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Lesson Completion Breakdown</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  className="admin-input"
                  style={{ width: 170, padding: '5px 8px', fontSize: 12 }}
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                >
                  <option value="">All Modules</option>
                  {(analytics?.modules || []).map((m) => (
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
                <select
                  className="admin-input"
                  style={{ width: 140, padding: '5px 8px', fontSize: 12 }}
                  value={lessonTypeFilter}
                  onChange={(e) => setLessonTypeFilter(e.target.value)}
                >
                  <option value="">All Types</option>
                  <option value="video">Video</option>
                  <option value="reading">Reading</option>
                  <option value="quiz">Quiz</option>
                  <option value="exercise">Exercise</option>
                  <option value="project">Project</option>
                </select>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Lesson</th>
                    <th>Module</th>
                    <th>Type</th>
                    <th>Started</th>
                    <th>Completed</th>
                    <th>Completion Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLessons.map((l) => {
                    const rate = ov.total_enrollments > 0 ? Math.round((l.completions / ov.total_enrollments) * 100) : 0;
                    return (
                      <tr key={l.id}>
                        <td><strong>{l.title}</strong></td>
                        <td>{l.module_title}</td>
                        <td style={{ textTransform: 'capitalize' }}>{l.lesson_type.replace('_', ' ')}</td>
                        <td>{l.started}</td>
                        <td>{l.completions}</td>
                        <td>{ov.total_enrollments > 0 ? `${rate}%` : 'No enrollments'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'assessments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="admin-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Quiz & Assessment Performance</h3>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={handleExportQuizzesCsv}>
                <Download size={13} /> Export Quiz CSV
              </button>
            </div>
            {(analytics?.quizzes || []).length === 0 ? (
              <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No quizzes configured for this course.</p>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Quiz</th>
                    <th>Attempts</th>
                    <th>Unique Students</th>
                    <th>Avg Score</th>
                    <th>Pass Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.quizzes.map((q) => (
                    <tr key={q.id}>
                      <td><strong>{q.title}</strong></td>
                      <td>{q.attempts}</td>
                      <td>{q.unique_students}</td>
                      <td>{q.attempts > 0 ? `${q.avg_score}%` : 'No attempts'}</td>
                      <td>{q.attempts > 0 ? `${q.pass_rate}%` : 'Insufficient data'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="admin-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
              <FolderGit2 size={16} color="#046848" /> Project Evaluation Summary
            </h3>
            {(analytics?.projects || []).length === 0 ? (
              <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No projects configured for this course.</p>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Submissions</th>
                    <th>Pending Review</th>
                    <th>Approved</th>
                    <th>Revision Requested</th>
                    <th>Avg Score</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.projects.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.title}</strong></td>
                      <td>{p.total_submissions}</td>
                      <td>{p.pending}</td>
                      <td>{p.approved}</td>
                      <td>{p.revision_requested}</td>
                      <td>{p.avg_score != null ? p.avg_score : 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === 'students' && (
        <div className="admin-card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
                <input
                  className="admin-input"
                  style={{ paddingLeft: 30, width: 220 }}
                  placeholder="Search student name or email..."
                  value={studentSearch}
                  onChange={(e) => {
                    setStudentPage(1);
                    setStudentSearch(e.target.value);
                  }}
                />
              </div>
              <select
                className="admin-input"
                style={{ width: 150 }}
                value={studentStatus}
                onChange={(e) => {
                  setStudentPage(1);
                  setStudentStatus(e.target.value);
                }}
              >
                <option value="">All Statuses</option>
                <option value="enrolled">Enrolled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={handleExportStudentsCsv}>
              <Download size={13} /> Export Students CSV
            </button>
          </div>

          {studentsLoading ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>Loading students...</p>
          ) : (studentData.rows || []).length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>No student enrollments match the current filter.</p>
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Enrolled</th>
                      <th>Status</th>
                      <th>Progress</th>
                      <th>Lessons</th>
                      <th>Quiz Avg</th>
                      <th>Project</th>
                      <th>Certificate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentData.rows.map((st) => (
                      <tr
                        key={st.user_id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setSelectedStudent(st)}
                      >
                        <td>
                          <div style={{ fontWeight: 600 }}>{st.student_name}</div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>{st.student_email}</div>
                        </td>
                        <td>{st.enrolled_at ? new Date(st.enrolled_at).toLocaleDateString() : '-'}</td>
                        <td style={{ textTransform: 'capitalize' }}>{st.status}</td>
                        <td>{st.progress_percent || 0}%</td>
                        <td>{st.completed_lessons || 0}</td>
                        <td>{st.avg_quiz_score != null ? `${st.avg_quiz_score}%` : '-'}</td>
                        <td style={{ textTransform: 'capitalize' }}>{st.latest_project_status || 'None'}</td>
                        <td style={{ textTransform: 'capitalize' }}>
                          {st.certificate_status || (st.certificate_eligible ? 'Eligible' : 'Not issued')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, fontSize: 12.5 }}>
                <span>
                  Showing page {studentPage} · Total {studentData.total} student(s)
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    disabled={studentPage <= 1}
                    onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    disabled={studentPage * 15 >= studentData.total}
                    onClick={() => setStudentPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'compare' && (
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700 }}>Cross-Course Performance Comparison</h3>
          <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#64748b' }}>
            Always inspect sample size (Enrollments) alongside completion rates when comparing courses.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Category</th>
                  <th>Level</th>
                  <th>Enrollments (N)</th>
                  <th>Completions</th>
                  <th>Avg Progress</th>
                  <th>Avg Quiz Score</th>
                  <th>Certificates</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((c) => (
                  <tr key={c.id} style={c.id === courseId ? { background: '#ecfdf5' } : undefined}>
                    <td><strong>{c.title}</strong></td>
                    <td>{c.category_name || '-'}</td>
                    <td>{c.difficulty_level}</td>
                    <td>{c.enrollments}</td>
                    <td>{c.completions}</td>
                    <td>{c.avg_progress}%</td>
                    <td>{c.avg_quiz_score != null ? `${c.avg_quiz_score}%` : '-'}</td>
                    <td>{c.certificates_issued}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'health' && (
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 700 }}>
            Content Health Status (Powered by Phase 9 Validation Engine)
          </h3>
          {!healthAudit ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>Running content health check...</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: healthAudit.readiness === 'blocked' ? '#b91c1c' : '#046848' }}>
                {healthAudit.readiness === 'ready' ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={15} /> Healthy — 0 critical issues
                  </span>
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={15} /> {healthAudit.summary.criticalCount} critical · {healthAudit.summary.warningCount} warnings
                  </span>
                )}
              </div>
              {healthAudit.issues.map((iss) => (
                <div
                  key={iss.id}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 12.5,
                  }}
                >
                  <div>
                    <strong>{iss.title}:</strong> {iss.message}
                  </div>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    style={{ fontSize: 12, padding: '4px 10px' }}
                    onClick={() => {
                      if (onNavigateSection) onNavigateSection(iss.fixSection);
                      else navigate(`/admin/courses/${courseId}/builder?section=${iss.fixSection}`);
                    }}
                  >
                    Open Editor
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Read-Only Student Detail Modal */}
      {selectedStudent && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1200,
            padding: 16,
          }}
        >
          <div className="admin-card" style={{ maxWidth: 460, width: '100%', padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Student Progress Snapshot</h3>
              <button type="button" onClick={() => setSelectedStudent(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6, color: '#334155' }}>
              <div><strong>Name:</strong> {selectedStudent.student_name}</div>
              <div><strong>Email:</strong> {selectedStudent.student_email || 'Hidden'}</div>
              <div><strong>Status:</strong> {selectedStudent.status}</div>
              <div><strong>Course Progress:</strong> {selectedStudent.progress_percent || 0}%</div>
              <div><strong>Completed Lessons:</strong> {selectedStudent.completed_lessons || 0}</div>
              <div><strong>Average Quiz Score:</strong> {selectedStudent.avg_quiz_score != null ? `${selectedStudent.avg_quiz_score}%` : 'No attempts'}</div>
              <div><strong>Passed Exercises:</strong> {selectedStudent.passed_exercises || 0}</div>
              <div><strong>Latest Project Status:</strong> {selectedStudent.latest_project_status || 'None'}</div>
              <div><strong>Certificate:</strong> {selectedStudent.certificate_status || (selectedStudent.certificate_eligible ? 'Eligible' : 'Not issued')}</div>
              <div><strong>Last Activity:</strong> {selectedStudent.last_activity ? new Date(selectedStudent.last_activity).toLocaleString() : 'N/A'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub }) {
  return (
    <div className="admin-card" style={{ padding: '14px 16px' }}>
      <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 3 }}>{value ?? 0}</div>
      {sub && <div style={{ fontSize: 11, color: '#046848', marginTop: 3 }}>{sub}</div>}
    </div>
  );
}

function EnrollmentLineChart({ data }) {
  if (!data || data.length === 0) {
    return <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No enrollments recorded in this period.</p>;
  }
  const max = Math.max(...data.map((d) => Number(d.count || 0)), 1);
  const w = 420;
  const h = 140;
  const pad = 16;
  const points = data
    .map((d, i) => {
      const x = data.length === 1 ? w / 2 : pad + (i / (data.length - 1)) * (w - pad * 2);
      const y = h - pad - (Number(d.count || 0) / max) * (h - pad * 2);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 150 }} role="img" aria-label="Enrollment trend chart">
        <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke="#e2e8f0" strokeWidth="1" />
        <polyline fill="none" stroke="#046848" strokeWidth="2.5" points={points} />
        {data.map((d, i) => {
          const x = data.length === 1 ? w / 2 : pad + (i / (data.length - 1)) * (w - pad * 2);
          const y = h - pad - (Number(d.count || 0) / max) * (h - pad * 2);
          return (
            <circle key={d.day} cx={x} cy={y} r="3.5" fill="#84cc16" stroke="#046848" strokeWidth="1.5">
              <title>{`${d.day}: ${d.count} enrollment(s)`}</title>
            </circle>
          );
        })}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b' }}>
        <span>{data[0]?.day}</span>
        <span>Peak: {max}/day</span>
        <span>{data[data.length - 1]?.day}</span>
      </div>
    </div>
  );
}

function StatusDonutChart({ items }) {
  const total = items.reduce((s, it) => s + Number(it.value || 0), 0);
  if (total === 0) {
    return <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No enrollment records available.</p>;
  }

  let acc = 0;
  const r = 46;
  const c = 2 * Math.PI * r;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
      <svg width="120" height="120" viewBox="0 0 120 120" role="img" aria-label="Enrollment status distribution">
        {items.map((it) => {
          const frac = it.value / total;
          const dash = frac * c;
          const offset = -(acc * c);
          acc += frac;
          if (it.value <= 0) return null;
          return (
            <circle
              key={it.label}
              cx="60"
              cy="60"
              r={r}
              fill="transparent"
              stroke={it.color}
              strokeWidth="16"
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={offset}
              transform="rotate(-90 60 60)"
            />
          );
        })}
        <text x="60" y="64" textAnchor="middle" fontSize="16" fontWeight="800" fill="#0f172a">
          {total}
        </text>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
        {items.map((it) => (
          <div key={it.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: it.color, display: 'inline-block' }} />
            <span>
              {it.label}: <strong>{it.value}</strong>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
