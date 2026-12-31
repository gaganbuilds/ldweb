import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Edit,
  Eye,
  Loader2,
  Plus,
  RefreshCcw,
  Trash2,
  X,
} from 'lucide-react';
import { lmsService } from '../../../services/lmsService';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import '../../styles/admin.css';

export default function AdminQuizManager() {
  const [tab, setTab] = useState('quizzes'); // 'quizzes' | 'attempts'
  const [quizzes, setQuizzes] = useState([]);
  const [courses, setCourses] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Active Quiz Editor
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [quizForm, setQuizForm] = useState({
    title: '',
    course_id: '',
    description: '',
    instructions: '',
    passing_score: 70,
    max_attempts: 3,
    time_limit_minutes: '',
    show_correct_answers: true,
    is_published: false,
  });

  // New Question Form
  const [qForm, setQForm] = useState({
    question_type: 'single_choice',
    question_text: '',
    options_text: '',
    correct_answer_text: '',
    explanation: '',
    points: 1,
  });

  // Active Attempt Review
  const [reviewAttempt, setReviewAttempt] = useState(null);
  const [attemptAnswers, setAttemptAnswers] = useState([]);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    const [qRes, cRes, aRes] = await Promise.all([
      lmsService.adminGetQuizzes(),
      courseMarketplaceService.adminGetCourses(),
      lmsService.adminGetQuizAttempts(),
    ]);
    if (qRes.error) {
      setError('Could not load quizzes. Ensure setup_phase3_learning_experience.sql has been executed.');
    }
    setQuizzes(qRes.data || []);
    setCourses(cRes.data || []);
    setAttempts(aRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openQuizEditor = async (quiz = null) => {
    if (!quiz) {
      setEditingQuiz({ isNew: true });
      setQuestions([]);
      setQuizForm({
        title: '',
        course_id: '',
        description: '',
        instructions: '',
        passing_score: 70,
        max_attempts: 3,
        time_limit_minutes: '',
        show_correct_answers: true,
        is_published: false,
      });
      return;
    }

    const { quiz: fullQuiz, questions: qs } = await lmsService.adminGetQuizDetail(quiz.id);
    const target = fullQuiz || quiz;
    setEditingQuiz(target);
    setQuestions(qs || []);
    setQuizForm({
      title: target.title || '',
      course_id: target.course_id || '',
      description: target.description || '',
      instructions: target.instructions || '',
      passing_score: target.passing_score ?? 70,
      max_attempts: target.max_attempts ?? 3,
      time_limit_minutes: target.time_limit_minutes ?? '',
      show_correct_answers: Boolean(target.show_correct_answers),
      is_published: Boolean(target.is_published),
    });
  };

  const handleSaveQuiz = async (e) => {
    e.preventDefault();
    if (!quizForm.title.trim()) return;
    const payload = {
      title: quizForm.title.trim(),
      course_id: quizForm.course_id || null,
      description: quizForm.description.trim(),
      instructions: quizForm.instructions.trim(),
      passing_score: Number(quizForm.passing_score || 70),
      max_attempts: Number(quizForm.max_attempts || 3),
      time_limit_minutes: quizForm.time_limit_minutes ? Number(quizForm.time_limit_minutes) : null,
      show_correct_answers: Boolean(quizForm.show_correct_answers),
      is_published: Boolean(quizForm.is_published),
    };
    const { data, error: saveErr } = await lmsService.adminSaveQuiz(
      payload,
      editingQuiz?.isNew ? null : editingQuiz.id
    );
    if (saveErr) {
      setError(saveErr.message || 'Could not save quiz.');
      return;
    }
    setEditingQuiz(data);
    loadAll();
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!editingQuiz?.id || !qForm.question_text.trim()) return;

    const options =
      qForm.question_type === 'true_false'
        ? ['True', 'False']
        : qForm.question_type === 'short_answer'
          ? []
          : qForm.options_text
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean);

    let correctAnswer = null;
    if (qForm.question_type === 'multiple_choice') {
      correctAnswer = qForm.correct_answer_text
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (qForm.question_type !== 'short_answer') {
      correctAnswer = qForm.correct_answer_text.trim();
    }

    const { data, error: err } = await lmsService.adminSaveQuestion({
      quiz_id: editingQuiz.id,
      question_type: qForm.question_type,
      question_text: qForm.question_text.trim(),
      options,
      correct_answer: correctAnswer,
      explanation: qForm.explanation.trim(),
      points: Number(qForm.points || 1),
      display_order: questions.length + 1,
    });

    if (!err && data) {
      setQuestions((prev) => [...prev, data]);
      setQForm({
        question_type: 'single_choice',
        question_text: '',
        options_text: '',
        correct_answer_text: '',
        explanation: '',
        points: 1,
      });
    }
  };

  const handleDeleteQuestion = async (qId) => {
    await lmsService.adminDeleteQuestion(qId);
    setQuestions((prev) => prev.filter((q) => q.id !== qId));
  };

  const openAttemptReview = async (att) => {
    setReviewAttempt(att);
    const { data } = await lmsService.adminGetAttemptAnswers(att.id);
    setAttemptAnswers(data || []);
  };

  const handleGradeShortAnswer = async (ans, isCorrect, points) => {
    const { data: updatedAtt } = await lmsService.adminGradeShortAnswer({
      attemptId: reviewAttempt.id,
      questionId: ans.question_id,
      isCorrect,
      pointsAwarded: points,
    });
    if (updatedAtt) {
      setReviewAttempt((prev) => ({ ...prev, ...updatedAtt }));
      loadAll();
      const { data } = await lmsService.adminGetAttemptAnswers(reviewAttempt.id);
      setAttemptAnswers(data || []);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Quizzes & Assessments</h1>
          <p className="admin-page-subtitle">
            Create assessments, manage questions, and review student quiz attempts
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="admin-btn admin-btn-primary" style={{ width: 'auto' }} onClick={() => openQuizEditor(null)}>
            <Plus size={15} /> Create Quiz
          </button>
          <button className="admin-btn admin-btn-secondary" onClick={loadAll}>
            <RefreshCcw size={15} />
          </button>
        </div>
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 16 }}>{error}</div>}

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button
          className={`admin-btn ${tab === 'quizzes' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
          style={{ width: 'auto' }}
          onClick={() => setTab('quizzes')}
        >
          Quizzes ({quizzes.length})
        </button>
        <button
          className={`admin-btn ${tab === 'attempts' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
          style={{ width: 'auto' }}
          onClick={() => setTab('attempts')}
        >
          <ClipboardCheck size={15} /> Student Attempts ({attempts.length})
        </button>
      </div>

      {tab === 'quizzes' ? (
        <div className="admin-card">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Quiz Title</th>
                <th>Course</th>
                <th>Passing Score</th>
                <th>Max Attempts</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32 }}>
                    <Loader2 className="spinner" size={18} /> Loading quizzes...
                  </td>
                </tr>
              ) : quizzes.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>
                    No quizzes created yet.
                  </td>
                </tr>
              ) : (
                quizzes.map((q) => (
                  <tr key={q.id}>
                    <td><strong>{q.title}</strong></td>
                    <td>{q.course?.title || 'General'}</td>
                    <td>{q.passing_score}%</td>
                    <td>{q.max_attempts}</td>
                    <td>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 600,
                          background: q.is_published ? '#dcfce7' : '#f3f4f6',
                          color: q.is_published ? '#15803d' : '#4b5563',
                        }}
                      >
                        {q.is_published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: 8 }}>
                      <button className="admin-action-btn" onClick={() => openQuizEditor(q)}>
                        <Edit size={15} />
                      </button>
                      <button
                        className="admin-action-btn"
                        onClick={async () => {
                          if (window.confirm(`Delete quiz "${q.title}"?`)) {
                            await lmsService.adminDeleteQuiz(q.id);
                            loadAll();
                          }
                        }}
                      >
                        <Trash2 size={15} color="#dc2626" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-card">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Quiz</th>
                <th>Attempt</th>
                <th>Score</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Review</th>
              </tr>
            </thead>
            <tbody>
              {attempts.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>
                    No student quiz attempts recorded yet.
                  </td>
                </tr>
              ) : (
                attempts.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.student?.full_name || 'Student'}</strong>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{a.student?.email || a.user_id}</div>
                    </td>
                    <td>{a.quiz?.title || 'Quiz'}</td>
                    <td>#{a.attempt_number}</td>
                    <td>{a.score_percent}%</td>
                    <td>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 600,
                          background: a.needs_review ? '#fef3c7' : a.passed ? '#dcfce7' : '#fee2e2',
                          color: a.needs_review ? '#b45309' : a.passed ? '#15803d' : '#b91c1c',
                        }}
                      >
                        {a.needs_review ? 'Needs Review' : a.passed ? 'Passed' : 'Failed'}
                      </span>
                    </td>
                    <td>{new Date(a.submitted_at).toLocaleString()}</td>
                    <td>
                      <button className="admin-action-btn" onClick={() => openAttemptReview(a)}>
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Quiz Builder Modal */}
      {editingQuiz && (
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
            if (e.target === e.currentTarget) setEditingQuiz(null);
          }}
        >
          <aside
            style={{
              width: 'min(740px, 100%)',
              background: '#f8fafc',
              height: '100%',
              overflowY: 'auto',
              padding: 22,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0 }}>{editingQuiz.isNew ? 'Create Quiz' : 'Edit Quiz & Questions'}</h2>
              <button className="admin-icon-btn" onClick={() => setEditingQuiz(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveQuiz} className="admin-card" style={{ marginBottom: 18 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="admin-label">Quiz Title *</label>
                  <input
                    className="admin-input"
                    value={quizForm.title}
                    onChange={(e) => setQuizForm((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="admin-label">Course</label>
                  <select
                    className="admin-input"
                    value={quizForm.course_id}
                    onChange={(e) => setQuizForm((p) => ({ ...p, course_id: e.target.value }))}
                  >
                    <option value="">Select Course (optional)</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="admin-label">Passing Score (%)</label>
                  <input
                    type="number"
                    className="admin-input"
                    value={quizForm.passing_score}
                    onChange={(e) => setQuizForm((p) => ({ ...p, passing_score: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="admin-label">Max Attempts</label>
                  <input
                    type="number"
                    className="admin-input"
                    value={quizForm.max_attempts}
                    onChange={(e) => setQuizForm((p) => ({ ...p, max_attempts: e.target.value }))}
                  />
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <label className="admin-label">Description</label>
                <input
                  className="admin-input"
                  value={quizForm.description}
                  onChange={(e) => setQuizForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div style={{ display: 'flex', gap: 18, marginTop: 12 }}>
                <label style={{ fontSize: 13, display: 'inline-flex', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={quizForm.show_correct_answers}
                    onChange={(e) => setQuizForm((p) => ({ ...p, show_correct_answers: e.target.checked }))}
                  />
                  Show answers after submit
                </label>
                <label style={{ fontSize: 13, display: 'inline-flex', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={quizForm.is_published}
                    onChange={(e) => setQuizForm((p) => ({ ...p, is_published: e.target.checked }))}
                  />
                  Published
                </label>
              </div>
              <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto', marginTop: 14 }}>
                Save Quiz
              </button>
            </form>

            {editingQuiz?.id && (
              <div className="admin-card">
                <h3 style={{ marginTop: 0 }}>Questions ({questions.length})</h3>
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    style={{
                      padding: 10,
                      border: '1px solid #e5e7eb',
                      borderRadius: 8,
                      marginBottom: 8,
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: 13 }}>
                      <strong>Q{idx + 1} ({q.question_type}):</strong> {q.question_text}
                      <div style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>
                        Correct: {JSON.stringify(q.correct_answer)} · {q.points} pt
                      </div>
                    </div>
                    <button className="admin-action-btn" onClick={() => handleDeleteQuestion(q.id)}>
                      <Trash2 size={14} color="#dc2626" />
                    </button>
                  </div>
                ))}

                <form onSubmit={handleAddQuestion} style={{ marginTop: 14, borderTop: '1px solid #e5e7eb', paddingTop: 14 }}>
                  <h4 style={{ margin: '0 0 10px' }}>Add Question</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 10, marginBottom: 10 }}>
                    <select
                      className="admin-input"
                      value={qForm.question_type}
                      onChange={(e) => setQForm((p) => ({ ...p, question_type: e.target.value }))}
                    >
                      <option value="single_choice">Multiple Choice (Single Answer)</option>
                      <option value="multiple_choice">Multiple Choice (Multiple Answers)</option>
                      <option value="true_false">True / False</option>
                      <option value="short_answer">Short Answer (Manual Review)</option>
                    </select>
                    <input
                      type="number"
                      className="admin-input"
                      placeholder="Points"
                      value={qForm.points}
                      onChange={(e) => setQForm((p) => ({ ...p, points: e.target.value }))}
                    />
                  </div>
                  <input
                    className="admin-input"
                    style={{ marginBottom: 10 }}
                    placeholder="Question text..."
                    value={qForm.question_text}
                    onChange={(e) => setQForm((p) => ({ ...p, question_text: e.target.value }))}
                    required
                  />
                  {(qForm.question_type === 'single_choice' || qForm.question_type === 'multiple_choice') && (
                    <textarea
                      rows={3}
                      className="admin-input"
                      style={{ marginBottom: 10 }}
                      placeholder="Options (one per line)..."
                      value={qForm.options_text}
                      onChange={(e) => setQForm((p) => ({ ...p, options_text: e.target.value }))}
                    />
                  )}
                  {qForm.question_type !== 'short_answer' && (
                    <input
                      className="admin-input"
                      style={{ marginBottom: 10 }}
                      placeholder={
                        qForm.question_type === 'multiple_choice'
                          ? 'Correct options (comma-separated)'
                          : qForm.question_type === 'true_false'
                            ? 'True or False'
                            : 'Exact text of correct option'
                      }
                      value={qForm.correct_answer_text}
                      onChange={(e) => setQForm((p) => ({ ...p, correct_answer_text: e.target.value }))}
                      required
                    />
                  )}
                  <button type="submit" className="admin-btn admin-btn-secondary">
                    <Plus size={14} /> Add Question
                  </button>
                </form>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Attempt Review Modal */}
      {reviewAttempt && (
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
            if (e.target === e.currentTarget) setReviewAttempt(null);
          }}
        >
          <aside style={{ width: 'min(620px, 100%)', background: '#fff', height: '100%', overflowY: 'auto', padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0 }}>Attempt Details ({reviewAttempt.score_percent}%)</h2>
              <button className="admin-icon-btn" onClick={() => setReviewAttempt(null)}>
                <X size={20} />
              </button>
            </div>

            {attemptAnswers.map((ans, idx) => (
              <div key={ans.id} style={{ padding: 12, border: '1px solid #e5e7eb', borderRadius: 8, marginBottom: 10, fontSize: 13 }}>
                <strong>Q{idx + 1}: {ans.question?.question_text}</strong>
                <div style={{ marginTop: 4 }}>Student Answer: <code>{JSON.stringify(ans.selected_answer)}</code></div>
                <div style={{ marginTop: 4, color: '#6b7280' }}>
                  Points: {ans.points_awarded} / {ans.question?.points}
                </div>
                {ans.question?.question_type === 'short_answer' && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => handleGradeShortAnswer(ans, true, ans.question?.points || 1)}
                    >
                      <CheckCircle2 size={14} /> Mark Correct
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => handleGradeShortAnswer(ans, false, 0)}
                    >
                      Mark Incorrect (0 pt)
                    </button>
                  </div>
                )}
              </div>
            ))}
          </aside>
        </div>
      )}
    </div>
  );
}
