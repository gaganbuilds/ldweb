import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  GripVertical,
  Loader2,
  Plus,
  Save,
  Settings,
  Trash2,
} from 'lucide-react';
import { useCourseAutosave } from '../../hooks/useCourseAutosave';
import {
  ASSESSMENT_TYPES,
  courseAssessmentService,
} from '../../../services/courseAssessmentService';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import QuestionEditor from './QuestionEditor';
import QuestionBankModal from './QuestionBankModal';
import QuizRunner from '../../../student/components/QuizRunner';
import '../../styles/admin.css';

export default function AssessmentBuilder() {
  const { quizId } = useParams();
  const isNew = !quizId;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCourseId = searchParams.get('courseId') || '';

  const [tab, setTab] = useState(searchParams.get('tab') || (isNew ? 'settings' : 'questions'));
  const [loading, setLoading] = useState(!isNew);
  const [courses, setCourses] = useState([]);

  const [quiz, setQuiz] = useState({
    title: '',
    description: '',
    instructions: '',
    assessment_type: 'lesson_quiz',
    course_id: initialCourseId,
    estimated_duration_minutes: '',
    passing_score: 70,
    max_attempts: 3,
    time_limit_minutes: '',
    randomize_questions: false,
    randomize_answers: false,
    result_visibility: 'immediate',
    answer_visibility: 'after_submission',
    show_correct_answers: true,
    publication_status: 'draft',
    is_published: false,
  });

  const [questions, setQuestions] = useState([]);
  const [activeQId, setActiveQId] = useState(null);
  const [dragQId, setDragQId] = useState(null);
  const [bankOpen, setBankOpen] = useState(false);

  // Attempts & Analytics
  const [attempts, setAttempts] = useState([]);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [attemptAnswers, setAttemptAnswers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    courseMarketplaceService.adminGetCourses().then((res) => {
      setCourses(res.data || []);
    });
  }, []);

  useEffect(() => {
    if (isNew) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      const { quiz: qz, questions: qs, error: err } =
        await courseAssessmentService.getAssessmentDetail(quizId);
      if (!active) return;
      if (err || !qz) {
        setError(err?.message || 'Assessment not found.');
        setLoading(false);
        return;
      }
      setQuiz(qz);
      setQuestions(qs || []);
      if (qs?.length > 0) setActiveQId(qs[0].id);
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [isNew, quizId]);

  useEffect(() => {
    if (isNew || tab !== 'attempts') return;
    courseAssessmentService.getAttempts({ quizId }).then(({ data }) => {
      setAttempts(data || []);
    });
  }, [isNew, quizId, tab]);

  useEffect(() => {
    if (isNew || tab !== 'analytics') return;
    courseAssessmentService.getAssessmentAnalytics(quizId).then(setAnalytics);
  }, [isNew, quizId, tab]);

  const activeQuestion = questions.find((q) => q.id === activeQId) || null;

  const persistQuestion = useCallback(async (qSnapshot) => {
    if (!qSnapshot?.id) return { error: new Error('Invalid question') };
    return courseAssessmentService.saveQuestion(qSnapshot, qSnapshot.id);
  }, []);

  const qAutosave = useCourseAutosave({
    onSave: persistQuestion,
    scopeKey: activeQId || 'none',
    debounceMs: 1400,
    enabled: Boolean(activeQuestion),
  });

  const handleQuestionFieldChange = (field, val) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== activeQId) return q;
        const next = { ...q, [field]: val };
        qAutosave.scheduleAutosave(next);
        return next;
      })
    );
  };

  const handleSaveSettings = async (e) => {
    e?.preventDefault();
    setError('');
    setMsg('');
    if (!quiz.title.trim()) {
      setError('Assessment title is required.');
      return;
    }

    const payload = {
      title: quiz.title.trim(),
      description: quiz.description || '',
      instructions: quiz.instructions || '',
      assessment_type: quiz.assessment_type || 'lesson_quiz',
      course_id: quiz.course_id || null,
      estimated_duration_minutes: quiz.estimated_duration_minutes
        ? Number(quiz.estimated_duration_minutes)
        : null,
      passing_score: Number(quiz.passing_score ?? 70),
      max_attempts: Number(quiz.max_attempts ?? 3),
      time_limit_minutes: quiz.time_limit_minutes ? Number(quiz.time_limit_minutes) : null,
      time_limit_seconds: quiz.time_limit_minutes ? Number(quiz.time_limit_minutes) * 60 : null,
      randomize_questions: Boolean(quiz.randomize_questions),
      randomize_answers: Boolean(quiz.randomize_answers),
      result_visibility: quiz.result_visibility || 'immediate',
      answer_visibility: quiz.answer_visibility || 'after_submission',
      show_correct_answers: quiz.answer_visibility !== 'never',
      publication_status: quiz.publication_status || 'draft',
      is_published: quiz.publication_status === 'published',
    };

    const { data, error: saveErr } = await courseAssessmentService.saveAssessment(
      payload,
      isNew ? null : quizId
    );
    if (saveErr || !data) {
      setError(saveErr?.message || 'Could not save assessment settings.');
      return;
    }
    setQuiz(data);
    setMsg('Assessment saved.');
    if (isNew) {
      navigate(`/admin/assessments/${data.id}/edit?tab=questions`, { replace: true });
    }
  };

  const handleAddBlankQuestion = async () => {
    if (isNew) return;
    const { data, error: err } = await courseAssessmentService.saveQuestion({
      quiz_id: quizId,
      course_id: quiz.course_id || null,
      question_type: 'single_choice',
      question_text: 'New Question',
      options: ['Option A', 'Option B'],
      correct_answer: 'Option A',
      points: 1,
      difficulty: 'medium',
      display_order: questions.length + 1,
    });
    if (!err && data) {
      setQuestions((prev) => [...prev, data]);
      setActiveQId(data.id);
    }
  };

  const handleDeleteQuestion = async (qId) => {
    if (!window.confirm('Remove this question from the assessment?')) return;
    await courseAssessmentService.deleteQuestion(qId);
    const next = questions.filter((q) => q.id !== qId);
    setQuestions(next);
    if (activeQId === qId) setActiveQId(next[0]?.id || null);
  };

  const handleDropQuestion = async (targetQId) => {
    if (!dragQId || dragQId === targetQId) return;
    const srcIdx = questions.findIndex((q) => q.id === dragQId);
    const dstIdx = questions.findIndex((q) => q.id === targetQId);
    if (srcIdx === -1 || dstIdx === -1) return;
    const prev = questions;
    const next = [...questions];
    const [moved] = next.splice(srcIdx, 1);
    next.splice(dstIdx, 0, moved);
    setQuestions(next);
    setDragQId(null);
    const { error: rErr } = await courseAssessmentService.reorderQuestions(
      quizId,
      next.map((q) => q.id)
    );
    if (rErr) setQuestions(prev);
  };

  const openAttemptReview = async (att) => {
    setSelectedAttempt(att);
    const { data } = await courseAssessmentService.getAttemptAnswers(att.id);
    setAttemptAnswers(data || []);
  };

  if (loading) {
    return (
      <div className="admin-page">
        <Loader2 className="spinner" size={18} /> Loading Assessment Builder...
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header" style={{ marginBottom: 16 }}>
        <div>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            style={{ marginBottom: 8 }}
            onClick={() => navigate('/admin/quizzes')}
          >
            <ArrowLeft size={14} /> Back to Assessments
          </button>
          <h1 className="admin-page-title">{isNew ? 'Create Assessment' : quiz.title}</h1>
          <p className="admin-page-subtitle">
            {isNew
              ? 'Configure basic details and rules, then add questions.'
              : `${questions.length} question(s) · Status: ${quiz.publication_status || 'draft'}`}
          </p>
        </div>

        {!isNew && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={async () => {
                const nextStatus =
                  quiz.publication_status === 'published' ? 'draft' : 'published';
                const { data } = await courseAssessmentService.setAssessmentStatus(
                  quizId,
                  nextStatus
                );
                if (data) setQuiz(data);
              }}
            >
              <CheckCircle2 size={14} />
              <span>
                {quiz.publication_status === 'published' ? 'Unpublish' : 'Publish Assessment'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      {!isNew && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          {[
            { key: 'questions', label: 'Questions', icon: ClipboardCheck },
            { key: 'settings', label: 'Settings & Rules', icon: Settings },
            { key: 'preview', label: 'Student Preview', icon: Eye },
            { key: 'attempts', label: 'Attempts & Grading', icon: CheckCircle2 },
            { key: 'analytics', label: 'Analytics', icon: BarChart3 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                className={`admin-btn ${tab === t.key ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
                onClick={() => {
                  setTab(t.key);
                  setSearchParams({ tab: t.key });
                }}
              >
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>
      )}

      {error && <div className="admin-alert error" style={{ marginBottom: 14 }}>{error}</div>}
      {msg && <div className="admin-alert success" style={{ marginBottom: 14 }}>{msg}</div>}

      {/* TAB 1: QUESTIONS */}
      {tab === 'questions' && !isNew && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '280px minmax(0, 1fr)',
            gap: 16,
            alignItems: 'start',
          }}
        >
          <aside className="admin-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={handleAddBlankQuestion}
              >
                <Plus size={14} /> New Question
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setBankOpen(true)}
              >
                Add From Question Bank
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  draggable
                  onDragStart={() => setDragQId(q.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropQuestion(q.id)}
                  onClick={() => setActiveQId(q.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: activeQId === q.id ? '1.5px solid #046848' : '1px solid #e2e8f0',
                    background: activeQId === q.id ? '#ecfdf5' : '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <GripVertical size={13} color="#94a3b8" style={{ flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        Q{idx + 1}. {q.question_text}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {q.question_type.replace('_', ' ')} · {q.points} pt
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="admin-action-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteQuestion(q.id);
                    }}
                    style={{ color: '#dc2626' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </aside>

          <QuestionEditor
            question={activeQuestion}
            onChange={handleQuestionFieldChange}
            onSaveNow={() => qAutosave.saveNow(activeQuestion)}
            saveStatus={qAutosave.saveStatus}
            saveError={qAutosave.saveError}
          />
        </div>
      )}

      {/* TAB 2: SETTINGS & RULES */}
      {(tab === 'settings' || isNew) && (
        <form onSubmit={handleSaveSettings} className="admin-card" style={{ padding: 22, maxWidth: 820 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 17 }}>Assessment Details & Rules</h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: 12, marginBottom: 12 }}>
            <div>
              <label className="admin-label">Assessment Title *</label>
              <input
                className="admin-input"
                value={quiz.title}
                onChange={(e) => setQuiz((p) => ({ ...p, title: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="admin-label">Assessment Type</label>
              <select
                className="admin-input"
                value={quiz.assessment_type || 'lesson_quiz'}
                onChange={(e) => setQuiz((p) => ({ ...p, assessment_type: e.target.value }))}
              >
                {ASSESSMENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label className="admin-label">Course Association</label>
              <select
                className="admin-input"
                value={quiz.course_id || ''}
                onChange={(e) => setQuiz((p) => ({ ...p, course_id: e.target.value }))}
              >
                <option value="">Standalone / Unlinked</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label">Estimated Duration (min)</label>
              <input
                className="admin-input"
                type="number"
                min="1"
                value={quiz.estimated_duration_minutes || ''}
                onChange={(e) =>
                  setQuiz((p) => ({ ...p, estimated_duration_minutes: e.target.value }))
                }
              />
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label className="admin-label">Description</label>
            <textarea
              className="admin-input"
              rows={2}
              value={quiz.description || ''}
              onChange={(e) => setQuiz((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="admin-label">Instructions</label>
            <textarea
              className="admin-input"
              rows={2}
              value={quiz.instructions || ''}
              onChange={(e) => setQuiz((p) => ({ ...p, instructions: e.target.value }))}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, marginBottom: 14 }}>
            <div>
              <label className="admin-label">Passing Score (%)</label>
              <input
                className="admin-input"
                type="number"
                min="0"
                max="100"
                value={quiz.passing_score ?? 70}
                onChange={(e) => setQuiz((p) => ({ ...p, passing_score: e.target.value }))}
              />
            </div>
            <div>
              <label className="admin-label">Max Attempts</label>
              <input
                className="admin-input"
                type="number"
                min="1"
                value={quiz.max_attempts ?? 3}
                onChange={(e) => setQuiz((p) => ({ ...p, max_attempts: e.target.value }))}
              />
            </div>
            <div>
              <label className="admin-label">Time Limit (min, optional)</label>
              <input
                className="admin-input"
                type="number"
                min="1"
                value={quiz.time_limit_minutes || ''}
                onChange={(e) => setQuiz((p) => ({ ...p, time_limit_minutes: e.target.value }))}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <label className="admin-label">Result Visibility</label>
              <select
                className="admin-input"
                value={quiz.result_visibility || 'immediate'}
                onChange={(e) => setQuiz((p) => ({ ...p, result_visibility: e.target.value }))}
              >
                <option value="immediate">Show Score Immediately</option>
                <option value="delayed">Delayed Feedback</option>
                <option value="manual_release">Hide Until Manually Released</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Answer Key Visibility</label>
              <select
                className="admin-input"
                value={quiz.answer_visibility || 'after_submission'}
                onChange={(e) => setQuiz((p) => ({ ...p, answer_visibility: e.target.value }))}
              >
                <option value="after_submission">Show After Submission</option>
                <option value="after_pass">Show After Passing</option>
                <option value="never">Never Show Answer Key</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 20, marginBottom: 18, flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={Boolean(quiz.randomize_questions)}
                onChange={(e) => setQuiz((p) => ({ ...p, randomize_questions: e.target.checked }))}
              />
              <span>Randomize question order</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={Boolean(quiz.randomize_answers)}
                onChange={(e) => setQuiz((p) => ({ ...p, randomize_answers: e.target.checked }))}
              />
              <span>Randomize answer options</span>
            </label>
          </div>

          <button type="submit" className="admin-btn admin-btn-primary">
            <Save size={14} /> {isNew ? 'Create Draft & Add Questions' : 'Save Settings'}
          </button>
        </form>
      )}

      {/* TAB 3: STUDENT PREVIEW */}
      {tab === 'preview' && !isNew && (
        <QuizRunner
          isPreview={true}
          previewData={{ quiz, questions }}
        />
      )}

      {/* TAB 4: ATTEMPTS & MANUAL GRADING */}
      {tab === 'attempts' && !isNew && (
        <div className="admin-card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Student Attempts</h3>
          {attempts.length === 0 ? (
            <div style={{ color: '#64748b', fontSize: 13.5 }}>No attempts submitted yet.</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Attempt</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td>{a.student?.full_name || a.student?.email || a.user_id}</td>
                    <td>#{a.attempt_number}</td>
                    <td>{a.score_percent}% ({a.points_earned}/{a.points_possible})</td>
                    <td>
                      {a.needs_review ? 'Needs Review' : a.passed ? 'Passed' : 'Failed'}
                    </td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={() => openAttemptReview(a)}
                      >
                        Review
                      </button>
                      {a.results_released === false && (
                        <button
                          type="button"
                          className="admin-btn admin-btn-primary"
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={async () => {
                            await courseAssessmentService.releaseAttemptResults(a.id);
                            setAttempts((prev) =>
                              prev.map((x) => (x.id === a.id ? { ...x, results_released: true } : x))
                            );
                          }}
                        >
                          Release Result
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedAttempt && (
            <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
              <h4 style={{ margin: '0 0 10px' }}>
                Grading Attempt #{selectedAttempt.attempt_number}
              </h4>
              {attemptAnswers.map((ans) => (
                <div
                  key={ans.id}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    marginBottom: 10,
                  }}
                >
                  <strong style={{ display: 'block', marginBottom: 4 }}>
                    {ans.question_snapshot?.question_text || ans.question?.question_text}
                  </strong>
                  <div style={{ fontSize: 13, color: '#334155', marginBottom: 8 }}>
                    Student Response: <code>{JSON.stringify(ans.selected_answer)}</code>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={async () => {
                        const maxPts = ans.question_snapshot?.points || ans.question?.points || 1;
                        await courseAssessmentService.gradeAnswer({
                          attemptId: selectedAttempt.id,
                          questionId: ans.question_id,
                          isCorrect: true,
                          pointsAwarded: maxPts,
                          reviewerNotes: 'Approved by instructor',
                        });
                        openAttemptReview(selectedAttempt);
                      }}
                    >
                      Award Full Marks ({ans.question_snapshot?.points || ans.question?.points || 1})
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={async () => {
                        await courseAssessmentService.gradeAnswer({
                          attemptId: selectedAttempt.id,
                          questionId: ans.question_id,
                          isCorrect: false,
                          pointsAwarded: 0,
                          reviewerNotes: 'Marked incorrect by instructor',
                        });
                        openAttemptReview(selectedAttempt);
                      }}
                    >
                      Award 0 Marks
                    </button>
                    <span style={{ fontSize: 12, color: '#64748b' }}>
                      Current: {ans.points_awarded} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: ANALYTICS */}
      {tab === 'analytics' && !isNew && analytics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            {[
              { label: 'Total Attempts', val: analytics.totalAttempts },
              { label: 'Avg Score', val: `${analytics.averageScore}%` },
              { label: 'Pass Rate', val: `${analytics.passRate}%` },
              { label: 'Highest / Lowest', val: `${analytics.highestScore}% / ${analytics.lowestScore}%` },
            ].map((k) => (
              <div key={k.label} className="admin-card" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>{k.label}</div>
                <div style={{ fontSize: 21, fontWeight: 700, color: '#05192d' }}>{k.val}</div>
              </div>
            ))}
          </div>

          <div className="admin-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Question-Level Accuracy</h3>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Responses</th>
                  <th>Correct Rate</th>
                </tr>
              </thead>
              <tbody>
                {analytics.questionStats.map((qs) => (
                  <tr key={qs.id}>
                    <td>{qs.question_text}</td>
                    <td>{qs.responses}</td>
                    <td style={{ color: qs.highFailure ? '#dc2626' : '#046848', fontWeight: 700 }}>
                      {qs.correctRate !== null ? `${qs.correctRate}%` : '—'}
                      {qs.highFailure ? ' (High Failure)' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {bankOpen && (
        <QuestionBankModal
          quizId={quizId}
          nextOrder={questions.length + 1}
          onClose={() => setBankOpen(false)}
          onAdded={(added) => {
            setQuestions((prev) => [...prev, ...added]);
            if (added[0]) setActiveQId(added[0].id);
          }}
        />
      )}
    </div>
  );
}
