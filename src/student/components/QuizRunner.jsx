import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Loader2,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { supabase } from '../../admin/services/supabase';
import { lmsService } from '../../services/lmsService';

function formatTimer(seconds) {
  if (seconds === null || seconds === undefined) return '';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function QuizRunner({ quizId, onQuizPassed, isPreview = false, previewData = null }) {
  const [quiz, setQuiz] = useState(previewData?.quiz || null);
  const [questions, setQuestions] = useState(previewData?.questions || []);
  const [attempts, setAttempts] = useState([]);
  const [answers, setAnswers] = useState({});
  const [flaggedIds, setFlaggedIds] = useState({});
  const [activeIndex, setActiveIndex] = useState(0);

  const [loading, setLoading] = useState(!isPreview);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isTaking, setIsTaking] = useState(Boolean(isPreview));
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const startTimestampRef = useRef(Date.now());

  const loadQuiz = useCallback(async () => {
    if (isPreview && previewData) {
      setQuiz(previewData.quiz);
      setQuestions(previewData.questions || []);
      setIsTaking(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchErr } = await lmsService.getQuizForStudent(quizId);
    if (fetchErr || !data) {
      setError(fetchErr?.message || 'Could not load quiz.');
    } else {
      setQuiz(data.quiz);
      setQuestions(data.questions || []);
      setAttempts(data.attempts || []);
      const startNow = (data.attempts || []).length === 0;
      setIsTaking(startNow);
      if (startNow && data.quiz?.time_limit_minutes) {
        setSecondsLeft(data.quiz.time_limit_minutes * 60);
        startTimestampRef.current = Date.now();
      }
    }
    setLoading(false);
  }, [isPreview, previewData, quizId]);

  useEffect(() => {
    if (quizId || isPreview) loadQuiz();
  }, [quizId, isPreview, loadQuiz]);

  const setSingleAnswer = (qId, val) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const toggleMultiAnswer = (qId, val) => {
    setAnswers((prev) => {
      const curr = Array.isArray(prev[qId]) ? prev[qId] : [];
      const exists = curr.includes(val);
      return {
        ...prev,
        [qId]: exists ? curr.filter((x) => x !== val) : [...curr, val],
      };
    });
  };

  const submitAttemptNow = useCallback(async () => {
    if (isPreview) {
      setConfirmSubmitOpen(false);
      setError('Preview Mode: Answers are not submitted or scored in admin preview.');
      return;
    }
    setConfirmSubmitOpen(false);
    setError('');
    setSubmitting(true);
    const timeTaken = Math.max(1, Math.round((Date.now() - startTimestampRef.current) / 1000));
    const { data, error: subErr } = await supabase.rpc('submit_quiz_attempt', {
      p_quiz_id: quizId,
      p_answers: answers,
      p_time_taken_seconds: timeTaken,
    });
    setSubmitting(false);

    if (subErr) {
      setError(subErr.message || 'Could not submit quiz.');
      return;
    }

    setResult(data);
    setIsTaking(false);
    setSecondsLeft(null);
    await loadQuiz();
    if (data?.attempt?.passed && onQuizPassed) {
      onQuizPassed();
    }
  }, [answers, isPreview, loadQuiz, onQuizPassed, quizId]);

  // Countdown timer with automatic submission
  useEffect(() => {
    if (!isTaking || isPreview || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      submitAttemptNow();
      return;
    }
    const timer = setTimeout(() => {
      setSecondsLeft((s) => (s !== null ? Math.max(0, s - 1) : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [isTaking, isPreview, secondsLeft, submitAttemptNow]);

  if (loading) {
    return (
      <div className="ld-card" style={{ textAlign: 'center', padding: 36 }}>
        <Loader2 size={22} className="admin-spinner" />
        <p style={{ margin: '8px 0 0', color: '#5b6b63' }}>Loading assessment...</p>
      </div>
    );
  }

  if (error && !quiz) {
    return <div className="ld-alert error">{error}</div>;
  }

  if (!quiz) return null;

  const attemptsUsed = attempts.length;
  const attemptsLeft = Math.max(0, (quiz.max_attempts || 1) - attemptsUsed);
  const latestAttempt = attempts[0] || null;
  const currentQ = questions[activeIndex];

  const isAnswered = (q) => {
    const a = answers[q.id];
    if (Array.isArray(a)) return a.length > 0 && a.some((x) => String(x || '').trim() !== '');
    if (a && typeof a === 'object') return Object.keys(a).length > 0;
    return a !== undefined && a !== null && String(a).trim() !== '';
  };

  const unansweredCount = questions.filter((q) => !isAnswered(q)).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {isPreview && (
        <div className="ld-alert info" style={{ margin: 0 }}>
          <strong>Administrator Preview Mode</strong> — Reviewing student assessment experience.
        </div>
      )}

      {/* Quiz Header */}
      <div className="ld-card" style={{ background: '#f8faf9' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: '0 0 6px', fontSize: 18 }}>{quiz.title}</h3>
            {quiz.description && (
              <p style={{ margin: 0, fontSize: 13, color: '#5b6b63' }}>{quiz.description}</p>
            )}
          </div>
          <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#24362e', alignItems: 'center' }}>
            <span>Pass: <strong>{quiz.passing_score}%</strong></span>
            {!isPreview && (
              <span>Attempts: <strong>{attemptsUsed}/{quiz.max_attempts}</strong></span>
            )}
            {secondsLeft !== null && isTaking ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: secondsLeft <= 60 ? '#fee2e2' : '#ecfdf5',
                  color: secondsLeft <= 60 ? '#b91c1c' : '#046848',
                  fontWeight: 700,
                }}
              >
                <Clock size={13} /> {formatTimer(secondsLeft)}
              </span>
            ) : (
              quiz.time_limit_minutes && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={13} /> {quiz.time_limit_minutes} min
                </span>
              )
            )}
          </div>
        </div>
        {quiz.instructions && (
          <p style={{ margin: '10px 0 0', fontSize: 13, color: '#374151', borderTop: '1px solid var(--ld-border)', paddingTop: 10 }}>
            {quiz.instructions}
          </p>
        )}
      </div>

      {error && <div className="ld-alert error">{error}</div>}

      {/* Latest / Submitted Result Banner */}
      {!isTaking && !isPreview && (result?.attempt || latestAttempt) && (
        <div className="ld-card">
          {(() => {
            const att = result?.attempt || latestAttempt;
            if (att.results_released === false) {
              return (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <HelpCircle size={22} color="#b45309" />
                  <div>
                    <strong style={{ display: 'block', fontSize: 15 }}>
                      Submitted — Results Pending Instructor Release
                    </strong>
                    <span style={{ fontSize: 12, color: '#5b6b63' }}>
                      Your responses have been recorded for Attempt #{att.attempt_number}.
                    </span>
                  </div>
                </div>
              );
            }
            return (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {att.needs_review ? (
                      <HelpCircle size={24} color="#b45309" />
                    ) : att.passed ? (
                      <CheckCircle2 size={24} color="#15803d" />
                    ) : (
                      <XCircle size={24} color="#b91c1c" />
                    )}
                    <div>
                      <strong style={{ display: 'block', fontSize: 16 }}>
                        {att.needs_review
                          ? 'Submitted — Pending Instructor Review'
                          : att.passed
                            ? `Passed (${att.score_percent}%)`
                            : `Not Passed (${att.score_percent}%)`}
                      </strong>
                      <span style={{ fontSize: 12, color: '#5b6b63' }}>
                        Score: {att.points_earned} / {att.points_possible} pts · Attempt #{att.attempt_number}
                      </span>
                    </div>
                  </div>

                  {attemptsLeft > 0 && (
                    <button
                      type="button"
                      className="ld-primary-btn"
                      style={{ width: 'auto' }}
                      onClick={() => {
                        setAnswers({});
                        setFlaggedIds({});
                        setActiveIndex(0);
                        setResult(null);
                        setIsTaking(true);
                        if (quiz.time_limit_minutes) {
                          setSecondsLeft(quiz.time_limit_minutes * 60);
                        }
                        startTimestampRef.current = Date.now();
                      }}
                    >
                      <RotateCcw size={15} /> Retry Assessment ({attemptsLeft} left)
                    </button>
                  )}
                </div>

                {result?.review?.length > 0 && (
                  <div style={{ marginTop: 16, borderTop: '1px solid var(--ld-border)', paddingTop: 14 }}>
                    <strong style={{ display: 'block', fontSize: 13, marginBottom: 10 }}>
                      Answer Review
                    </strong>
                    {result.review.map((rev, idx) => {
                      const qObj = questions.find((q) => q.id === rev.question_id);
                      return (
                        <div
                          key={rev.question_id}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 8,
                            background: rev.is_correct ? '#f0fdf4' : rev.is_correct === false ? '#fef2f2' : '#fffbeb',
                            marginBottom: 8,
                            fontSize: 13,
                          }}
                        >
                          <strong>Q{idx + 1}: {qObj?.question_text}</strong>
                          <div style={{ marginTop: 4, color: '#374151' }}>
                            {rev.is_correct === null
                              ? 'Pending manual grading.'
                              : rev.is_correct
                                ? 'Correct'
                                : `Incorrect · Expected: ${JSON.stringify(rev.correct_answer)}`}
                          </div>
                          {rev.explanation && (
                            <div style={{ marginTop: 3, fontSize: 12, color: '#5b6b63' }}>
                              {rev.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Active Quiz Runner */}
      {isTaking && questions.length > 0 && currentQ && (
        <div className="ld-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#046848' }}>
                Question {activeIndex + 1} of {questions.length} ({currentQ.points} pt)
              </span>
              <button
                type="button"
                className="ld-secondary-btn"
                style={{
                  padding: '4px 10px',
                  fontSize: 11.5,
                  borderColor: flaggedIds[currentQ.id] ? '#b45309' : undefined,
                  color: flaggedIds[currentQ.id] ? '#b45309' : undefined,
                }}
                onClick={() =>
                  setFlaggedIds((p) => ({ ...p, [currentQ.id]: !p[currentQ.id] }))
                }
              >
                <Flag size={12} /> {flaggedIds[currentQ.id] ? 'Marked for Review' : 'Mark for Review'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {questions.map((q, idx) => {
                const answered = isAnswered(q);
                const flagged = Boolean(flaggedIds[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      border: idx === activeIndex ? '2px solid #004E35' : flagged ? '1.5px solid #b45309' : '1px solid #cfd8d3',
                      background: flagged ? '#fef3c7' : answered ? '#e6f4ee' : '#ffffff',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <h4 style={{ margin: '0 0 8px', fontSize: 16 }}>{currentQ.question_text}</h4>
          {currentQ.instructions && (
            <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#64748b' }}>
              {currentQ.instructions}
            </p>
          )}

          {/* Image-Based Question Image */}
          {currentQ.question_type === 'image_based' && currentQ.question_config?.image_url && (
            <div style={{ marginBottom: 14 }}>
              <img
                src={currentQ.question_config.image_url}
                alt={currentQ.question_config.image_alt || 'Question figure'}
                style={{ maxWidth: '100%', maxHeight: 280, borderRadius: 8, border: '1px solid #e2e8f0' }}
              />
            </div>
          )}

          {(currentQ.question_type === 'single_choice' || currentQ.question_type === 'image_based') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(currentQ.options || []).map((opt) => (
                <label
                  key={opt}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: answers[currentQ.id] === opt ? '1.5px solid #046848' : '1px solid var(--ld-border)',
                    background: answers[currentQ.id] === opt ? '#f0fdf4' : '#fff',
                    cursor: 'pointer',
                    fontSize: 14,
                  }}
                >
                  <input
                    type="radio"
                    name={`q-${currentQ.id}`}
                    checked={answers[currentQ.id] === opt}
                    onChange={() => setSingleAnswer(currentQ.id, opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          )}

          {currentQ.question_type === 'true_false' && (
            <div style={{ display: 'flex', gap: 12 }}>
              {['True', 'False'].map((opt) => (
                <label
                  key={opt}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: answers[currentQ.id] === opt ? '1.5px solid #046848' : '1px solid var(--ld-border)',
                    background: answers[currentQ.id] === opt ? '#f0fdf4' : '#fff',
                    cursor: 'pointer',
                    fontSize: 14,
                  }}
                >
                  <input
                    type="radio"
                    name={`q-${currentQ.id}`}
                    checked={answers[currentQ.id] === opt}
                    onChange={() => setSingleAnswer(currentQ.id, opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          )}

          {currentQ.question_type === 'multiple_choice' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(currentQ.options || []).map((opt) => {
                const selected = Array.isArray(answers[currentQ.id]) && answers[currentQ.id].includes(opt);
                return (
                  <label
                    key={opt}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: selected ? '1.5px solid #046848' : '1px solid var(--ld-border)',
                      background: selected ? '#f0fdf4' : '#fff',
                      cursor: 'pointer',
                      fontSize: 14,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleMultiAnswer(currentQ.id, opt)}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>
          )}

          {currentQ.question_type === 'short_answer' && (
            <input
              type="text"
              className="ld-input"
              placeholder="Enter your short answer..."
              value={answers[currentQ.id] || ''}
              onChange={(e) => setSingleAnswer(currentQ.id, e.target.value)}
            />
          )}

          {currentQ.question_type === 'long_answer' && (
            <div>
              <textarea
                rows={6}
                className="ld-input"
                placeholder="Write your detailed response..."
                maxLength={currentQ.question_config?.char_limit || undefined}
                value={answers[currentQ.id] || ''}
                onChange={(e) => setSingleAnswer(currentQ.id, e.target.value)}
              />
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
                {String(answers[currentQ.id] || '').length} characters
                {currentQ.question_config?.char_limit
                  ? ` / ${currentQ.question_config.char_limit} max`
                  : ''}
              </div>
            </div>
          )}

          {currentQ.question_type === 'code_written' && (
            <div>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>
                Language: <strong>{currentQ.question_config?.language || 'python'}</strong> (evaluated by instructor)
              </div>
              <textarea
                rows={8}
                className="ld-input"
                style={{ fontFamily: 'monospace', fontSize: 13 }}
                placeholder="Write your code response..."
                value={answers[currentQ.id] || ''}
                onChange={(e) => setSingleAnswer(currentQ.id, e.target.value)}
              />
            </div>
          )}

          {currentQ.question_type === 'fill_blanks' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(currentQ.options || ['Blank 1']).map((blankLabel, bIdx) => {
                const currArr = Array.isArray(answers[currentQ.id]) ? answers[currentQ.id] : [];
                return (
                  <div key={bIdx}>
                    <label style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                      {blankLabel || `Blank ${bIdx + 1}`}
                    </label>
                    <input
                      type="text"
                      className="ld-input"
                      value={currArr[bIdx] || ''}
                      onChange={(e) => {
                        const nextArr = [...currArr];
                        nextArr[bIdx] = e.target.value;
                        setSingleAnswer(currentQ.id, nextArr);
                      }}
                      placeholder={`Answer for ${blankLabel || `Blank ${bIdx + 1}`}`}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {currentQ.question_type === 'matching' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(currentQ.options?.left || []).map((leftItem, lIdx) => {
                const currMap =
                  answers[currentQ.id] && typeof answers[currentQ.id] === 'object'
                    ? answers[currentQ.id]
                    : {};
                return (
                  <div
                    key={lIdx}
                    style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'center' }}
                  >
                    <div
                      style={{
                        padding: '9px 12px',
                        borderRadius: 8,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        fontSize: 13.5,
                        fontWeight: 600,
                      }}
                    >
                      {leftItem}
                    </div>
                    <select
                      className="ld-input"
                      value={currMap[leftItem] || ''}
                      onChange={(e) =>
                        setSingleAnswer(currentQ.id, { ...currMap, [leftItem]: e.target.value })
                      }
                    >
                      <option value="">Select match...</option>
                      {(currentQ.options?.right || []).map((rightOpt, rIdx) => (
                        <option key={rIdx} value={rightOpt}>
                          {rightOpt}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          )}

          {currentQ.question_type === 'ordering' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(() => {
                const items = Array.isArray(answers[currentQ.id])
                  ? answers[currentQ.id]
                  : Array.isArray(currentQ.options)
                  ? currentQ.options
                  : [];
                const moveItem = (idx, dir) => {
                  const target = idx + dir;
                  if (target < 0 || target >= items.length) return;
                  const next = [...items];
                  [next[idx], next[target]] = [next[target], next[idx]];
                  setSingleAnswer(currentQ.id, next);
                };
                return items.map((item, idx) => (
                  <div
                    key={item}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid var(--ld-border)',
                      background: '#ffffff',
                    }}
                  >
                    <span style={{ fontSize: 13.5, fontWeight: 500 }}>
                      {idx + 1}. {item}
                    </span>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="ld-secondary-btn"
                        style={{ padding: '4px 8px' }}
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="ld-secondary-btn"
                        style={{ padding: '4px 8px' }}
                        disabled={idx === items.length - 1}
                        onClick={() => moveItem(idx, 1)}
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--ld-border)',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="ld-secondary-btn"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="ld-secondary-btn"
                disabled={activeIndex >= questions.length - 1}
                onClick={() => setActiveIndex((i) => Math.min(questions.length - 1, i + 1))}
              >
                Next
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {unansweredCount > 0 && (
                <span style={{ fontSize: 12, color: '#b45309', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <AlertCircle size={13} /> {unansweredCount} unanswered
                </span>
              )}
              <button
                type="button"
                className="ld-primary-btn"
                style={{ width: 'auto' }}
                disabled={submitting}
                onClick={() => setConfirmSubmitOpen(true)}
              >
                {submitting ? <Loader2 size={15} /> : <Send size={15} />}
                <span>{submitting ? 'Submitting...' : 'Submit Assessment'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmSubmitOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5, 25, 45, 0.5)',
            zIndex: 90,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div className="ld-card" style={{ width: '100%', maxWidth: 420, padding: 22 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 17 }}>Submit Assessment?</h4>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#475569' }}>
              {unansweredCount > 0
                ? `You still have ${unansweredCount} unanswered question(s). Submit anyway?`
                : 'Are you ready to submit your answers for grading?'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="ld-secondary-btn"
                onClick={() => setConfirmSubmitOpen(false)}
              >
                Review Answers
              </button>
              <button
                type="button"
                className="ld-primary-btn"
                style={{ width: 'auto' }}
                onClick={submitAttemptNow}
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attempt History */}
      {!isPreview && attempts.length > 0 && (
        <div className="ld-card">
          <h4 style={{ margin: '0 0 10px', fontSize: 14 }}>Attempt History</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {attempts.map((a) => (
              <div
                key={a.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: '#f8faf9',
                }}
              >
                <span>
                  Attempt #{a.attempt_number} · {new Date(a.submitted_at).toLocaleString()}
                </span>
                <strong style={{ color: a.passed ? '#15803d' : a.needs_review ? '#b45309' : '#b91c1c' }}>
                  {a.results_released === false
                    ? 'Pending Release'
                    : a.needs_review
                    ? 'Pending Review'
                    : `${a.score_percent}% (${a.passed ? 'Passed' : 'Failed'})`}
                </strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
