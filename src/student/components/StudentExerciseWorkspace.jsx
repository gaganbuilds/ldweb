import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Eye,
  HelpCircle,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Save,
  Send,
} from 'lucide-react';
import { courseExerciseService } from '../../services/courseExerciseService';

export default function StudentExerciseWorkspace({
  exerciseId,
  isPreview = false,
  previewData = null,
  onCompleted,
}) {
  const [loading, setLoading] = useState(!isPreview);
  const [error, setError] = useState('');
  const [exercise, setExercise] = useState(previewData?.exercise || null);
  const [publicTests, setPublicTests] = useState(previewData?.public_tests || []);
  const [hints, setHints] = useState(previewData?.hints || []);
  const [submissions, setSubmissions] = useState([]);

  const [code, setCode] = useState(previewData?.exercise?.starter_code || '');
  const [textAns, setTextAns] = useState('');
  const [stepProgress, setStepProgress] = useState([]);

  const [savingDraft, setSavingDraft] = useState(false);
  const [draftMsg, setDraftMsg] = useState('');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execResult, setExecResult] = useState(null);
  const [execError, setExecError] = useState('');
  const [showSolution, setShowSolution] = useState(false);

  const loadExercise = useCallback(async () => {
    if (isPreview && previewData) {
      setExercise(previewData.exercise);
      setPublicTests(previewData.public_tests || []);
      setHints(previewData.hints || []);
      setCode(previewData.exercise?.starter_code || '');
      setLoading(false);
      return;
    }
    if (!exerciseId) return;
    setLoading(true);
    setError('');
    const { data, error: err } = await courseExerciseService.getExerciseForStudent(exerciseId);
    if (err || !data) {
      setError(err?.message || 'Could not load exercise.');
    } else {
      setExercise(data.exercise);
      setPublicTests(data.public_tests || []);
      setHints(data.hints || []);
      setSubmissions(data.submissions || []);
      setCode(data.draft?.submitted_code ?? data.exercise?.starter_code ?? '');
      setTextAns(data.draft?.submitted_text ?? '');
      setStepProgress(
        Array.isArray(data.draft?.step_progress) ? data.draft.step_progress : []
      );
    }
    setLoading(false);
  }, [exerciseId, isPreview, previewData]);

  useEffect(() => {
    loadExercise();
  }, [loadExercise]);

  const handleSaveDraft = async () => {
    if (isPreview || !exercise) return;
    setSavingDraft(true);
    setDraftMsg('');
    const { error: dErr } = await courseExerciseService.saveDraft({
      exerciseId: exercise.id,
      code,
      text: textAns,
      stepProgress,
    });
    setSavingDraft(false);
    setDraftMsg(dErr ? dErr.message : 'Draft saved');
  };

  const handleRevealHint = async (hintId) => {
    if (isPreview) {
      setHints((prev) => prev.map((h) => (h.id === hintId ? { ...h, revealed: true } : h)));
      return;
    }
    const { data } = await courseExerciseService.revealHint(hintId);
    if (data) {
      setHints((prev) => prev.map((h) => (h.id === hintId ? { ...h, ...data } : h)));
    }
  };

  const handleRunCode = async () => {
    if (isPreview) {
      setExecError('Preview Mode: Code execution is disabled in admin preview.');
      return;
    }
    setRunning(true);
    setExecError('');
    setExecResult(null);
    const { data, error: runErr } = await courseExerciseService.executeIsolatedCode({
      exerciseId: exercise.id,
      code,
      mode: 'run',
    });
    setRunning(false);
    if (runErr) {
      setExecError(
        runErr.message ||
          'Code execution provider is not configured. Configure JUDGE0_API_URL in Supabase Edge Function secrets.'
      );
      return;
    }
    if (data?.error) {
      setExecError(data.error);
      return;
    }
    setExecResult(data);
  };

  const handleSubmit = async () => {
    if (isPreview) {
      setExecError('Preview Mode: Submissions are disabled in admin preview.');
      return;
    }
    setSubmitting(true);
    setExecError('');
    const isCodeExec =
      exercise.execution_provider === 'judge0' &&
      ['coding', 'debugging', 'sql', 'terminal'].includes(exercise.exercise_type);

    if (isCodeExec) {
      const { data, error: subErr } = await courseExerciseService.executeIsolatedCode({
        exerciseId: exercise.id,
        code,
        mode: 'submit',
      });
      setSubmitting(false);
      if (subErr || data?.error) {
        setExecError(
          data?.error ||
            subErr?.message ||
            'Code execution provider is not configured.'
        );
        return;
      }
      setExecResult(data);
      await loadExercise();
      if (onCompleted) onCompleted();
      return;
    }

    const { error: nonCodeErr } = await courseExerciseService.submitNonCodeExercise({
      exerciseId: exercise.id,
      code,
      text: textAns,
      stepProgress,
    });
    setSubmitting(false);
    if (nonCodeErr) {
      setExecError(nonCodeErr.message || 'Could not submit exercise.');
      return;
    }
    setDraftMsg('Submitted for evaluation');
    await loadExercise();
  };

  if (loading) {
    return (
      <div className="ld-card" style={{ padding: 30, textAlign: 'center' }}>
        <Loader2 className="admin-spinner" size={20} /> Loading practical exercise...
      </div>
    );
  }

  if (error || !exercise) {
    return <div className="ld-alert error">{error || 'Exercise unavailable.'}</div>;
  }

  const isCodeMode = ['coding', 'debugging', 'sql', 'frontend_preview', 'terminal'].includes(
    exercise.exercise_type
  );
  const steps = Array.isArray(exercise.steps) ? exercise.steps : [];
  const lineCount = Math.max(1, code.split('\n').length);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {isPreview && (
        <div className="ld-alert info" style={{ margin: 0 }}>
          <strong>Administrator Preview Mode</strong> — Reviewing student exercise workspace.
        </div>
      )}

      {/* Problem Statement Card */}
      <div className="ld-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
          <div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                padding: '2px 8px',
                borderRadius: 999,
                background: '#e6f4ee',
                color: '#046848',
              }}
            >
              {exercise.exercise_type.replace('_', ' ')} · {exercise.difficulty}
            </span>
            <h3 style={{ margin: '8px 0 4px', fontSize: 19 }}>{exercise.title}</h3>
          </div>
          <div style={{ fontSize: 12.5, color: '#5b6b63' }}>
            Max Marks: <strong>{exercise.max_marks}</strong> · Attempts:{' '}
            <strong>
              {submissions.length}/{exercise.max_attempts}
            </strong>
          </div>
        </div>

        <p style={{ margin: '0 0 10px', fontSize: 14, color: '#1e293b', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
          {exercise.problem_statement}
        </p>

        {exercise.instructions && (
          <div style={{ padding: '10px 12px', borderRadius: 8, background: '#f8faf9', fontSize: 13, color: '#334155' }}>
            <strong>Instructions:</strong> {exercise.instructions}
          </div>
        )}
      </div>

      {/* Multi-Step Checklist */}
      {steps.length > 0 && (
        <div className="ld-card">
          <h4 style={{ margin: '0 0 10px', fontSize: 14.5 }}>Exercise Steps</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {steps.map((st, idx) => {
              const checked = stepProgress.includes(idx);
              return (
                <label
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    cursor: 'pointer',
                    fontSize: 13.5,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setStepProgress((prev) =>
                        checked ? prev.filter((x) => x !== idx) : [...prev, idx]
                      )
                    }
                  />
                  <span>
                    <strong>Step {idx + 1}:</strong> {st}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Progressive Hints */}
      {exercise.hints_enabled && hints.length > 0 && (
        <div className="ld-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <Lightbulb size={16} color="#046848" />
            <h4 style={{ margin: 0, fontSize: 14.5 }}>Hints</h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {hints.map((h) => (
              <div
                key={h.id}
                style={{
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13 }}>{h.title}</strong>
                  {!h.revealed && (
                    <button
                      type="button"
                      className="ld-secondary-btn"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => handleRevealHint(h.id)}
                    >
                      Reveal Hint {h.penalty_marks > 0 ? `(-${h.penalty_marks} pts)` : ''}
                    </button>
                  )}
                </div>
                {h.revealed && (
                  <p style={{ margin: '6px 0 0', fontSize: 13, color: '#334155' }}>{h.content}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Code Editor or Written Editor */}
      <div className="ld-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Code2 size={16} color="#046848" />
            <strong style={{ fontSize: 14 }}>
              {isCodeMode
                ? `Editor (${exercise.programming_language})`
                : 'Your Solution'}
            </strong>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {draftMsg && <span style={{ fontSize: 12, color: '#046848' }}>{draftMsg}</span>}
            {isCodeMode && (
              <button
                type="button"
                className="ld-secondary-btn"
                style={{ padding: '5px 10px', fontSize: 12 }}
                onClick={() => setCode(exercise.starter_code || '')}
              >
                <RotateCcw size={12} /> Reset Starter
              </button>
            )}
            <button
              type="button"
              className="ld-secondary-btn"
              style={{ padding: '5px 10px', fontSize: 12 }}
              disabled={savingDraft || isPreview}
              onClick={handleSaveDraft}
            >
              <Save size={12} /> Save Draft
            </button>
          </div>
        </div>

        {isCodeMode ? (
          <div
            style={{
              display: 'flex',
              borderRadius: 10,
              overflow: 'hidden',
              border: '1px solid #1e293b',
              background: '#0f172a',
            }}
          >
            <div
              style={{
                padding: '12px 10px',
                background: '#1e293b',
                color: '#64748b',
                fontFamily: 'monospace',
                fontSize: 12.5,
                lineHeight: 1.55,
                textAlign: 'right',
                userSelect: 'none',
              }}
            >
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              rows={Math.max(10, Math.min(20, lineCount + 2))}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              style={{
                flex: 1,
                background: 'transparent',
                color: '#e2e8f0',
                border: 'none',
                outline: 'none',
                padding: '12px 14px',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: 13,
                lineHeight: 1.55,
                resize: 'vertical',
              }}
            />
          </div>
        ) : (
          <textarea
            rows={6}
            className="ld-input"
            value={textAns}
            onChange={(e) => setTextAns(e.target.value)}
            placeholder="Write your solution or predicted output..."
          />
        )}

        {/* Isolated Frontend Live Preview */}
        {exercise.exercise_type === 'frontend_preview' && (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
              Sandboxed Live Preview (Isolated Iframe)
            </div>
            <iframe
              title="Frontend Exercise Preview"
              sandbox="allow-scripts"
              srcDoc={code}
              style={{
                width: '100%',
                height: 260,
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                background: '#ffffff',
              }}
            />
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
          {exercise.execution_provider === 'judge0' &&
            ['coding', 'debugging', 'sql', 'terminal'].includes(exercise.exercise_type) && (
              <button
                type="button"
                className="ld-secondary-btn"
                disabled={running}
                onClick={handleRunCode}
              >
                {running ? <Loader2 size={14} className="admin-spinner" /> : <Play size={14} />}
                <span>{running ? 'Running...' : 'Run Code'}</span>
              </button>
            )}
          <button
            type="button"
            className="ld-primary-btn"
            style={{ width: 'auto' }}
            disabled={submitting}
            onClick={handleSubmit}
          >
            {submitting ? <Loader2 size={14} className="admin-spinner" /> : <Send size={14} />}
            <span>{submitting ? 'Submitting...' : 'Submit Exercise'}</span>
          </button>
        </div>
      </div>

      {execError && (
        <div className="ld-alert error" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <AlertTriangle size={16} />
          <span>{execError}</span>
        </div>
      )}

      {/* Execution Console & Public Test Results */}
      {execResult && (
        <div className="ld-card">
          <h4 style={{ margin: '0 0 10px', fontSize: 14.5 }}>Execution Output</h4>
          {(execResult.publicResults || []).map((r, i) => (
            <div
              key={i}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: r.passed ? '#f0fdf4' : '#fef2f2',
                border: `1px solid ${r.passed ? '#bbf7d0' : '#fecaca'}`,
                marginBottom: 8,
                fontSize: 13,
              }}
            >
              <strong>
                {r.title}: {r.passed ? 'Passed' : 'Failed'}
              </strong>
              {r.stdout && <pre style={{ margin: '4px 0 0', fontSize: 12 }}>{r.stdout}</pre>}
              {r.stderr && (
                <pre style={{ margin: '4px 0 0', fontSize: 12, color: '#b91c1c' }}>{r.stderr}</pre>
              )}
            </div>
          ))}
          {execResult.hiddenSummary?.total > 0 && (
            <div style={{ fontSize: 12.5, color: '#475569' }}>
              Hidden Tests Passed: {execResult.hiddenSummary.passed} / {execResult.hiddenSummary.total}
            </div>
          )}
        </div>
      )}

      {/* Public Sample Tests */}
      {publicTests.length > 0 && !execResult && (
        <div className="ld-card">
          <h4 style={{ margin: '0 0 10px', fontSize: 14 }}>Sample Test Cases</h4>
          {publicTests.map((tc) => (
            <div
              key={tc.id}
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                marginBottom: 6,
                fontSize: 12.5,
              }}
            >
              <strong>{tc.title}</strong> ({tc.marks} pts)
              {tc.input_data && <div>Input: <code>{tc.input_data}</code></div>}
              <div>Expected Output: <code>{tc.expected_output}</code></div>
            </div>
          ))}
        </div>
      )}

      {/* Revealed Solution (only when server returns it) */}
      {exercise.expected_solution && (
        <div className="ld-card">
          <button
            type="button"
            className="ld-secondary-btn"
            onClick={() => setShowSolution((v) => !v)}
          >
            <Eye size={14} /> {showSolution ? 'Hide Expected Solution' : 'View Expected Solution'}
          </button>
          {showSolution && (
            <pre
              style={{
                marginTop: 10,
                padding: 12,
                borderRadius: 8,
                background: '#0f172a',
                color: '#e2e8f0',
                fontSize: 12.5,
                overflowX: 'auto',
              }}
            >
              {exercise.expected_solution}
            </pre>
          )}
        </div>
      )}

      {/* Submission History */}
      {!isPreview && submissions.length > 0 && (
        <div className="ld-card">
          <h4 style={{ margin: '0 0 10px', fontSize: 14 }}>Submission History</h4>
          {submissions.map((s) => (
            <div
              key={s.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 10px',
                borderRadius: 8,
                background: '#f8faf9',
                marginBottom: 6,
                fontSize: 13,
              }}
            >
              <div>
                <strong>Attempt #{s.attempt_number}</strong> ·{' '}
                {new Date(s.submitted_at).toLocaleString()}
                {s.feedback && (
                  <div style={{ fontSize: 12, color: '#475569' }}>Feedback: {s.feedback}</div>
                )}
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                {s.evaluation_status === 'approved' ? (
                  <CheckCircle2 size={14} color="#15803d" />
                ) : (
                  <HelpCircle size={14} color="#b45309" />
                )}
                {s.marks_awarded}/{s.max_marks} ({s.evaluation_status.replace('_', ' ')})
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
