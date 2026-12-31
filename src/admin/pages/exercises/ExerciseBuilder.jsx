import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Eye,
  Lightbulb,
  Loader2,
  Plus,
  Save,
  Settings,
  Trash2,
} from 'lucide-react';
import { useCourseAutosave } from '../../hooks/useCourseAutosave';
import {
  courseExerciseService,
  EXERCISE_LANGUAGES,
  EXERCISE_TYPES,
} from '../../../services/courseExerciseService';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import StudentExerciseWorkspace from '../../../student/components/StudentExerciseWorkspace';
import '../../styles/admin.css';

export default function ExerciseBuilder() {
  const { exerciseId } = useParams();
  const isNew = !exerciseId;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCourseId = searchParams.get('courseId') || '';

  const [tab, setTab] = useState(searchParams.get('tab') || 'details');
  const [loading, setLoading] = useState(!isNew);
  const [courses, setCourses] = useState([]);

  const [exercise, setExercise] = useState({
    title: '',
    short_description: '',
    problem_statement: '',
    instructions: '',
    exercise_type: 'coding',
    programming_language: 'python',
    difficulty: 'Beginner',
    estimated_duration: '',
    course_id: initialCourseId,
    starter_code: '',
    expected_solution: '',
    steps: [],
    max_marks: 10,
    passing_marks: 6,
    max_attempts: 5,
    time_limit_seconds: '',
    hints_enabled: true,
    reveal_solution_after_completion: true,
    is_mandatory: true,
    contributes_to_progress: true,
    execution_provider: 'judge0',
    publication_status: 'draft',
  });

  const [testCases, setTestCases] = useState([]);
  const [hints, setHints] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [newTc, setNewTc] = useState({
    title: '',
    input_data: '',
    expected_output: '',
    marks: 2,
    visibility: 'public',
    match_mode: 'trimmed',
  });

  const [newHint, setNewHint] = useState({ title: '', content: '', penalty_marks: 0 });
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
      const res = await courseExerciseService.getExerciseDetail(exerciseId);
      if (!active) return;
      if (res.error || !res.exercise) {
        setError(res.error?.message || 'Exercise not found.');
        setLoading(false);
        return;
      }
      setExercise(res.exercise);
      setTestCases(res.testCases || []);
      setHints(res.hints || []);
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [exerciseId, isNew]);

  useEffect(() => {
    if (isNew || tab !== 'submissions') return;
    courseExerciseService.getExerciseSubmissions(exerciseId).then(({ data }) => {
      setSubmissions(data || []);
    });
  }, [exerciseId, isNew, tab]);

  const persistExercise = useCallback(
    async (snapshot) => {
      if (isNew || !snapshot?.title?.trim()) return { ok: false };
      return courseExerciseService.saveExercise(
        {
          title: snapshot.title.trim(),
          short_description: snapshot.short_description || '',
          problem_statement: snapshot.problem_statement || '',
          instructions: snapshot.instructions || '',
          exercise_type: snapshot.exercise_type || 'coding',
          programming_language: snapshot.programming_language || 'python',
          difficulty: snapshot.difficulty || 'Beginner',
          estimated_duration: snapshot.estimated_duration || null,
          course_id: snapshot.course_id || null,
          starter_code: snapshot.starter_code || '',
          expected_solution: snapshot.expected_solution || '',
          steps: Array.isArray(snapshot.steps) ? snapshot.steps : [],
          max_marks: Number(snapshot.max_marks ?? 10),
          passing_marks: Number(snapshot.passing_marks ?? 6),
          max_attempts: Number(snapshot.max_attempts ?? 5),
          time_limit_seconds: snapshot.time_limit_seconds
            ? Number(snapshot.time_limit_seconds)
            : null,
          hints_enabled: Boolean(snapshot.hints_enabled),
          reveal_solution_after_completion: Boolean(snapshot.reveal_solution_after_completion),
          is_mandatory: Boolean(snapshot.is_mandatory),
          contributes_to_progress: Boolean(snapshot.contributes_to_progress),
          execution_provider: snapshot.execution_provider || 'judge0',
        },
        exerciseId
      );
    },
    [exerciseId, isNew]
  );

  const autosave = useCourseAutosave({
    onSave: persistExercise,
    scopeKey: exerciseId || 'new',
    debounceMs: 1600,
    enabled: !isNew,
  });

  const updateField = (field, val) => {
    setExercise((prev) => {
      const next = { ...prev, [field]: val };
      if (!isNew) autosave.scheduleAutosave(next);
      return next;
    });
  };

  const handleCreateOrSave = async (e) => {
    e?.preventDefault();
    setError('');
    setMsg('');
    if (!exercise.title.trim()) {
      setError('Exercise title is required.');
      return;
    }

    const payload = {
      title: exercise.title.trim(),
      short_description: exercise.short_description || '',
      problem_statement: exercise.problem_statement || '',
      instructions: exercise.instructions || '',
      exercise_type: exercise.exercise_type || 'coding',
      programming_language: exercise.programming_language || 'python',
      difficulty: exercise.difficulty || 'Beginner',
      estimated_duration: exercise.estimated_duration || null,
      course_id: exercise.course_id || null,
      starter_code: exercise.starter_code || '',
      expected_solution: exercise.expected_solution || '',
      steps: Array.isArray(exercise.steps) ? exercise.steps : [],
      max_marks: Number(exercise.max_marks ?? 10),
      passing_marks: Number(exercise.passing_marks ?? 6),
      max_attempts: Number(exercise.max_attempts ?? 5),
      time_limit_seconds: exercise.time_limit_seconds ? Number(exercise.time_limit_seconds) : null,
      hints_enabled: Boolean(exercise.hints_enabled),
      reveal_solution_after_completion: Boolean(exercise.reveal_solution_after_completion),
      is_mandatory: Boolean(exercise.is_mandatory),
      contributes_to_progress: Boolean(exercise.contributes_to_progress),
      execution_provider: exercise.execution_provider || 'judge0',
      publication_status: exercise.publication_status || 'draft',
    };

    const { data, error: sErr } = await courseExerciseService.saveExercise(
      payload,
      isNew ? null : exerciseId
    );
    if (sErr || !data) {
      setError(sErr?.message || 'Could not save exercise.');
      return;
    }
    setExercise(data);
    setMsg('Exercise saved.');
    if (isNew) {
      navigate(`/admin/exercises/${data.id}/edit`, { replace: true });
    }
  };

  const handleAddTestCase = async (e) => {
    e.preventDefault();
    if (isNew || !newTc.expected_output.trim()) return;
    const { data, error: tcErr } = await courseExerciseService.saveTestCase({
      exercise_id: exerciseId,
      title: newTc.title.trim() || `Test Case ${testCases.length + 1}`,
      input_data: newTc.input_data,
      expected_output: newTc.expected_output,
      marks: Number(newTc.marks || 1),
      visibility: newTc.visibility,
      match_mode: newTc.match_mode,
      display_order: testCases.length + 1,
    });
    if (!tcErr && data) {
      setTestCases((prev) => [...prev, data]);
      setNewTc({
        title: '',
        input_data: '',
        expected_output: '',
        marks: 2,
        visibility: 'public',
        match_mode: 'trimmed',
      });
    }
  };

  const handleAddHint = async (e) => {
    e.preventDefault();
    if (isNew || !newHint.title.trim() || !newHint.content.trim()) return;
    const { data, error: hErr } = await courseExerciseService.saveHint({
      exercise_id: exerciseId,
      title: newHint.title.trim(),
      content: newHint.content.trim(),
      penalty_marks: Number(newHint.penalty_marks || 0),
      display_order: hints.length + 1,
    });
    if (!hErr && data) {
      setHints((prev) => [...prev, data]);
      setNewHint({ title: '', content: '', penalty_marks: 0 });
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <Loader2 className="spinner" size={18} /> Loading Exercise Builder...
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
            onClick={() => navigate('/admin/exercises')}
          >
            <ArrowLeft size={14} /> Back to Exercises
          </button>
          <h1 className="admin-page-title">{isNew ? 'Create Practical Exercise' : exercise.title}</h1>
          <p className="admin-page-subtitle">
            {isNew
              ? 'Configure problem statement, starter code, hints, and automated or manual evaluation.'
              : `Type: ${exercise.exercise_type.replace('_', ' ')} · Status: ${exercise.publication_status}`}
          </p>
        </div>

        {!isNew && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              {autosave.saveStatus === 'saving' && 'Saving...'}
              {autosave.saveStatus === 'saved' && 'Saved'}
            </span>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={async () => {
                const nextStatus =
                  exercise.publication_status === 'published' ? 'draft' : 'published';
                const { data } = await courseExerciseService.saveExercise(
                  { publication_status: nextStatus },
                  exerciseId
                );
                if (data) setExercise(data);
              }}
            >
              <CheckCircle2 size={14} />
              <span>
                {exercise.publication_status === 'published' ? 'Unpublish' : 'Publish Exercise'}
              </span>
            </button>
          </div>
        )}
      </div>

      {!isNew && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          {[
            { key: 'details', label: 'Problem & Code', icon: Code2 },
            { key: 'tests', label: 'Hints & Test Cases', icon: Lightbulb },
            { key: 'settings', label: 'Settings & Rules', icon: Settings },
            { key: 'preview', label: 'Student Preview', icon: Eye },
            { key: 'submissions', label: 'Submissions & Grading', icon: ClipboardCheck },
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

      {/* TAB 1: DETAILS & STARTER CODE */}
      {(tab === 'details' || isNew) && (
        <form onSubmit={handleCreateOrSave} className="admin-card" style={{ padding: 22, maxWidth: 900 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px 180px', gap: 12, marginBottom: 12 }}>
            <div>
              <label className="admin-label">Exercise Title *</label>
              <input
                className="admin-input"
                value={exercise.title}
                onChange={(e) => updateField('title', e.target.value)}
                required
              />
            </div>
            <div>
              <label className="admin-label">Exercise Type</label>
              <select
                className="admin-input"
                value={exercise.exercise_type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  updateField('exercise_type', nextType);
                  if (nextType === 'frontend_preview') {
                    updateField('execution_provider', 'sandbox_iframe');
                    updateField('programming_language', 'html_css_js');
                  } else if (['text', 'multi_step', 'output_prediction'].includes(nextType)) {
                    updateField('execution_provider', 'manual');
                  } else {
                    updateField('execution_provider', 'judge0');
                  }
                }}
              >
                {EXERCISE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label">Language</label>
              <select
                className="admin-input"
                value={exercise.programming_language}
                onChange={(e) => updateField('programming_language', e.target.value)}
              >
                {EXERCISE_LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px 160px', gap: 12, marginBottom: 12 }}>
            <div>
              <label className="admin-label">Course Association</label>
              <select
                className="admin-input"
                value={exercise.course_id || ''}
                onChange={(e) => updateField('course_id', e.target.value)}
              >
                <option value="">Standalone</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label">Difficulty</label>
              <select
                className="admin-input"
                value={exercise.difficulty}
                onChange={(e) => updateField('difficulty', e.target.value)}
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Est. Duration</label>
              <input
                className="admin-input"
                value={exercise.estimated_duration || ''}
                onChange={(e) => updateField('estimated_duration', e.target.value)}
                placeholder="20 min"
              />
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label className="admin-label">Problem Statement *</label>
            <textarea
              className="admin-input"
              rows={4}
              value={exercise.problem_statement || ''}
              onChange={(e) => updateField('problem_statement', e.target.value)}
              placeholder="Describe the problem, requirements, and expected behavior..."
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label className="admin-label">Instructions</label>
            <textarea
              className="admin-input"
              rows={2}
              value={exercise.instructions || ''}
              onChange={(e) => updateField('instructions', e.target.value)}
            />
          </div>

          {exercise.exercise_type === 'multi_step' && (
            <div style={{ marginBottom: 14 }}>
              <label className="admin-label">Multi-Step Tasks</label>
              {(exercise.steps || []).map((st, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <input
                    className="admin-input"
                    value={st}
                    onChange={(e) =>
                      updateField(
                        'steps',
                        exercise.steps.map((s, i) => (i === idx ? e.target.value : s))
                      )
                    }
                    placeholder={`Step ${idx + 1}`}
                  />
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() =>
                      updateField(
                        'steps',
                        exercise.steps.filter((_, i) => i !== idx)
                      )
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => updateField('steps', [...(exercise.steps || []), ''])}
              >
                <Plus size={13} /> Add Step
              </button>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
            <div>
              <label className="admin-label">Starter Code (Visible to Students)</label>
              <textarea
                className="admin-input"
                rows={7}
                style={{ fontFamily: 'monospace', fontSize: 12.5 }}
                value={exercise.starter_code || ''}
                onChange={(e) => updateField('starter_code', e.target.value)}
              />
            </div>
            <div>
              <label className="admin-label">Expected Solution (Admin Only)</label>
              <textarea
                className="admin-input"
                rows={7}
                style={{ fontFamily: 'monospace', fontSize: 12.5 }}
                value={exercise.expected_solution || ''}
                onChange={(e) => updateField('expected_solution', e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="admin-btn admin-btn-primary">
            <Save size={14} /> {isNew ? 'Create Draft Exercise' : 'Save Exercise'}
          </button>
        </form>
      )}

      {/* TAB 2: HINTS & TEST CASES */}
      {tab === 'tests' && !isNew && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>
          {/* Test Cases */}
          <div className="admin-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Automated Test Cases</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {testCases.map((tc) => (
                <div
                  key={tc.id}
                  style={{
                    padding: '9px 11px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13 }}>{tc.title}</strong>{' '}
                    <span style={{ fontSize: 11, color: tc.visibility === 'hidden' ? '#b45309' : '#046848', fontWeight: 700 }}>
                      ({tc.visibility})
                    </span>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Expected: <code>{tc.expected_output}</code> · {tc.marks} pts
                    </div>
                  </div>
                  <button
                    type="button"
                    className="admin-action-btn"
                    style={{ color: '#dc2626' }}
                    onClick={async () => {
                      await courseExerciseService.deleteTestCase(tc.id);
                      setTestCases((p) => p.filter((x) => x.id !== tc.id));
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddTestCase} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input
                className="admin-input"
                value={newTc.title}
                onChange={(e) => setNewTc((p) => ({ ...p, title: e.target.value }))}
                placeholder="Test title (e.g. Basic Case)"
              />
              <textarea
                className="admin-input"
                rows={2}
                value={newTc.input_data}
                onChange={(e) => setNewTc((p) => ({ ...p, input_data: e.target.value }))}
                placeholder="Stdin input (optional)"
              />
              <textarea
                className="admin-input"
                rows={2}
                value={newTc.expected_output}
                onChange={(e) => setNewTc((p) => ({ ...p, expected_output: e.target.value }))}
                placeholder="Expected stdout *"
                required
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px', gap: 8 }}>
                <select
                  className="admin-input"
                  value={newTc.visibility}
                  onChange={(e) => setNewTc((p) => ({ ...p, visibility: e.target.value }))}
                >
                  <option value="public">Public Sample</option>
                  <option value="hidden">Hidden Test</option>
                </select>
                <select
                  className="admin-input"
                  value={newTc.match_mode}
                  onChange={(e) => setNewTc((p) => ({ ...p, match_mode: e.target.value }))}
                >
                  <option value="trimmed">Trimmed</option>
                  <option value="exact">Exact</option>
                </select>
                <input
                  className="admin-input"
                  type="number"
                  min="1"
                  value={newTc.marks}
                  onChange={(e) => setNewTc((p) => ({ ...p, marks: e.target.value }))}
                />
              </div>
              <button type="submit" className="admin-btn admin-btn-primary">
                <Plus size={14} /> Add Test Case
              </button>
            </form>
          </div>

          {/* Progressive Hints */}
          <div className="admin-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Progressive Hints</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {hints.map((h) => (
                <div
                  key={h.id}
                  style={{
                    padding: '9px 11px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13 }}>{h.title}</strong>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{h.content}</div>
                  </div>
                  <button
                    type="button"
                    className="admin-action-btn"
                    style={{ color: '#dc2626' }}
                    onClick={async () => {
                      await courseExerciseService.deleteHint(h.id);
                      setHints((p) => p.filter((x) => x.id !== h.id));
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddHint} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input
                className="admin-input"
                value={newHint.title}
                onChange={(e) => setNewHint((p) => ({ ...p, title: e.target.value }))}
                placeholder="Hint title *"
                required
              />
              <textarea
                className="admin-input"
                rows={2}
                value={newHint.content}
                onChange={(e) => setNewHint((p) => ({ ...p, content: e.target.value }))}
                placeholder="Hint content *"
                required
              />
              <input
                className="admin-input"
                type="number"
                min="0"
                value={newHint.penalty_marks}
                onChange={(e) => setNewHint((p) => ({ ...p, penalty_marks: e.target.value }))}
                placeholder="Penalty marks (0 = free)"
              />
              <button type="submit" className="admin-btn admin-btn-primary">
                <Plus size={14} /> Add Hint
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: SETTINGS & RULES */}
      {tab === 'settings' && !isNew && (
        <form onSubmit={handleCreateOrSave} className="admin-card" style={{ padding: 20, maxWidth: 720 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>Evaluation & Completion Rules</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, marginBottom: 14 }}>
            <div>
              <label className="admin-label">Max Marks</label>
              <input
                className="admin-input"
                type="number"
                min="1"
                value={exercise.max_marks}
                onChange={(e) => updateField('max_marks', e.target.value)}
              />
            </div>
            <div>
              <label className="admin-label">Passing Marks</label>
              <input
                className="admin-input"
                type="number"
                min="0"
                value={exercise.passing_marks}
                onChange={(e) => updateField('passing_marks', e.target.value)}
              />
            </div>
            <div>
              <label className="admin-label">Max Attempts</label>
              <input
                className="admin-input"
                type="number"
                min="1"
                value={exercise.max_attempts}
                onChange={(e) => updateField('max_attempts', e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={Boolean(exercise.hints_enabled)}
                onChange={(e) => updateField('hints_enabled', e.target.checked)}
              />
              <span>Allow students to reveal progressive hints</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={Boolean(exercise.reveal_solution_after_completion)}
                onChange={(e) =>
                  updateField('reveal_solution_after_completion', e.target.checked)
                }
              />
              <span>Reveal expected solution after completion</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={Boolean(exercise.contributes_to_progress)}
                onChange={(e) => updateField('contributes_to_progress', e.target.checked)}
              />
              <span>Mark linked lesson completed when approved/passed</span>
            </label>
          </div>

          <button type="submit" className="admin-btn admin-btn-primary">
            <Save size={14} /> Save Settings
          </button>
        </form>
      )}

      {/* TAB 4: STUDENT PREVIEW */}
      {tab === 'preview' && !isNew && (
        <StudentExerciseWorkspace
          isPreview={true}
          previewData={{
            exercise,
            public_tests: testCases.filter((t) => t.visibility === 'public'),
            hints: hints.map((h) => ({ ...h, revealed: false })),
          }}
        />
      )}

      {/* TAB 5: SUBMISSIONS & MANUAL GRADING */}
      {tab === 'submissions' && !isNew && (
        <div className="admin-card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Student Submissions</h3>
          {submissions.length === 0 ? (
            <div style={{ color: '#64748b', fontSize: 13 }}>No submissions yet.</div>
          ) : (
            submissions.map((sub) => (
              <div
                key={sub.id}
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  marginBottom: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong>
                    {sub.student?.full_name || sub.student?.email} · Attempt #{sub.attempt_number}
                  </strong>
                  <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'capitalize' }}>
                    {sub.evaluation_status.replace('_', ' ')} ({sub.marks_awarded}/{sub.max_marks})
                  </span>
                </div>
                {sub.submitted_code && (
                  <pre style={{ background: '#0f172a', color: '#e2e8f0', padding: 10, borderRadius: 8, fontSize: 12 }}>
                    {sub.submitted_code}
                  </pre>
                )}
                {sub.submitted_text && (
                  <p style={{ background: '#f8fafc', padding: 10, borderRadius: 8, fontSize: 13 }}>
                    {sub.submitted_text}
                  </p>
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={async () => {
                      await courseExerciseService.gradeSubmission({
                        submissionId: sub.id,
                        decision: 'approved',
                        marksAwarded: sub.max_marks,
                        feedback: 'Great work!',
                      });
                      const { data } = await courseExerciseService.getExerciseSubmissions(exerciseId);
                      setSubmissions(data || []);
                    }}
                  >
                    Approve ({sub.max_marks} pts)
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={async () => {
                      await courseExerciseService.gradeSubmission({
                        submissionId: sub.id,
                        decision: 'revision_requested',
                        marksAwarded: 0,
                        feedback: 'Please review the instructions and resubmit.',
                      });
                      const { data } = await courseExerciseService.getExerciseSubmissions(exerciseId);
                      setSubmissions(data || []);
                    }}
                  >
                    Request Revision
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
