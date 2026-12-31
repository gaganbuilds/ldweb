import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Eye,
  FileText,
  FolderGit2,
  HelpCircle,
  Lock,
  Monitor,
  PlayCircle,
  Smartphone,
  Tablet,
  Unlock,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import { normalizeCourseRules, simulateStudentAccess } from '../../../services/courseRulesService';
import LessonContentRenderer from '../../../components/LessonContentRenderer';

const SCENARIOS = [
  { key: 'newly_enrolled', label: 'Newly Enrolled Student (0%)' },
  { key: 'unenrolled', label: 'Unenrolled Visitor (Free Previews Only)' },
  { key: 'previous_completed', label: 'Previous Lessons Completed' },
  { key: 'passed_assessments', label: 'Passed Assessments (85%)' },
  { key: 'failed_assessment', label: 'Failed Assessment (30%)' },
  { key: 'all_completed', label: 'All Mandatory Requirements Completed' },
];

const VIEWPORTS = [
  { key: 'desktop', label: 'Desktop', width: '100%', icon: Monitor },
  { key: 'tablet', label: 'Tablet', width: 768, icon: Tablet },
  { key: 'mobile', label: 'Mobile', width: 390, icon: Smartphone },
];

export default function CoursePreviewStudio({ auditData, initialLessonId = null, onExitPreview }) {
  const { course, modules = [], lessons = [], resources = [], quizzes = [], exercises = [], projects = [], prerequisites = [] } =
    auditData || {};

  const [viewMode, setViewMode] = useState('player'); // 'landing' | 'player'
  const [viewport, setViewport] = useState('desktop');
  const [scenarioKey, setScenarioKey] = useState('newly_enrolled');
  const [openModules, setOpenModules] = useState(() => {
    const init = {};
    if (modules[0]) init[modules[0].id] = true;
    return init;
  });

  const [activeLessonId, setActiveLessonId] = useState(() => initialLessonId || lessons[0]?.id || null);
  const [mockCompletedIds, setMockCompletedIds] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [projectTestUrl, setProjectTestUrl] = useState('');
  const [projectTestMsg, setProjectTestMsg] = useState('');

  const modulesWithLessons = useMemo(() => {
    return modules.map((m) => ({
      ...m,
      lessons: lessons.filter((l) => l.module_id === m.id),
    }));
  }, [modules, lessons]);

  const rules = useMemo(() => normalizeCourseRules(course), [course]);

  const simInput = useMemo(() => {
    const allModIds = modules.map((m) => m.id);
    const allLesIds = lessons.map((l) => l.id);
    if (scenarioKey === 'unenrolled') {
      return { isEnrolled: false, completedModuleIds: [], completedLessonIds: [], quizScore: 0, daysSinceEnroll: 0 };
    }
    if (scenarioKey === 'previous_completed') {
      const idx = lessons.findIndex((l) => l.id === activeLessonId);
      return {
        isEnrolled: true,
        completedModuleIds: allModIds.slice(0, Math.max(0, allModIds.length - 1)),
        completedLessonIds: idx > 0 ? allLesIds.slice(0, idx) : [],
        quizScore: 80,
        daysSinceEnroll: 30,
      };
    }
    if (scenarioKey === 'passed_assessments') {
      return { isEnrolled: true, completedModuleIds: allModIds, completedLessonIds: allLesIds, quizScore: 85, daysSinceEnroll: 30 };
    }
    if (scenarioKey === 'failed_assessment') {
      return { isEnrolled: true, completedModuleIds: [], completedLessonIds: [], quizScore: 30, daysSinceEnroll: 5 };
    }
    if (scenarioKey === 'all_completed') {
      return { isEnrolled: true, completedModuleIds: allModIds, completedLessonIds: allLesIds, quizScore: 95, daysSinceEnroll: 60 };
    }
    return {
      isEnrolled: true,
      completedModuleIds: [],
      completedLessonIds: mockCompletedIds,
      quizScore: 70,
      daysSinceEnroll: 0,
    };
  }, [scenarioKey, modules, lessons, activeLessonId, mockCompletedIds]);

  const simulation = useMemo(
    () => simulateStudentAccess({ config: rules, modules: modulesWithLessons, prerequisites, scenario: simInput }),
    [rules, modulesWithLessons, prerequisites, simInput]
  );

  const lockMap = useMemo(() => {
    const modMap = {};
    const lesMap = {};
    simulation.modules.forEach((m) => {
      modMap[m.id] = m;
      m.lessons.forEach((l) => {
        lesMap[l.id] = l;
      });
    });
    return { modules: modMap, lessons: lesMap };
  }, [simulation]);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === activeLessonId) || lessons[0] || null,
    [lessons, activeLessonId]
  );

  const activeLessonResources = useMemo(
    () => resources.filter((r) => r.lesson_id === activeLesson?.id),
    [resources, activeLesson?.id]
  );

  const activeQuiz = useMemo(
    () => (activeLesson?.quiz_id ? quizzes.find((q) => q.id === activeLesson.quiz_id) : null),
    [quizzes, activeLesson]
  );

  const activeExercise = useMemo(
    () => (activeLesson?.exercise_id ? exercises.find((e) => e.id === activeLesson.exercise_id) : null),
    [exercises, activeLesson]
  );

  const activeProject = useMemo(
    () => (activeLesson?.project_id ? projects.find((p) => p.id === activeLesson.project_id) : null),
    [projects, activeLesson]
  );

  useEffect(() => {
    let active = true;
    setQuizResult(null);
    setQuizAnswers({});
    if (!activeQuiz?.id) {
      setQuizQuestions([]);
      return;
    }
    supabase
      .from('quiz_questions')
      .select('id, question_text, question_type, options, correct_answer, explanation, marks, display_order')
      .eq('quiz_id', activeQuiz.id)
      .order('display_order', { ascending: true })
      .then(({ data }) => {
        if (active) setQuizQuestions(data || []);
      });
    return () => {
      active = false;
    };
  }, [activeQuiz?.id]);

  const handleMockQuizSubmit = () => {
    let earned = 0;
    let total = 0;
    quizQuestions.forEach((q) => {
      const m = Number(q.marks || 1);
      total += m;
      if (String(quizAnswers[q.id] || '').trim() === String(q.correct_answer || '').trim()) {
        earned += m;
      }
    });
    const pct = total > 0 ? Math.round((earned / total) * 100) : 0;
    const passThreshold = activeQuiz?.passing_score || 60;
    setQuizResult({
      earned,
      total,
      pct,
      passed: pct >= passThreshold,
      passThreshold,
    });
  };

  const activeViewportWidth = VIEWPORTS.find((v) => v.key === viewport)?.width || '100%';
  const activeLock = activeLesson ? lockMap.lessons[activeLesson.id] : null;
  const isLocked = activeLock && !activeLock.unlocked;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Isolated Preview Top Banner & Controls */}
      <div
        style={{
          background: '#00291b',
          color: '#ffffff',
          borderRadius: 12,
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          border: '1px solid #046848',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              background: '#d5ee69',
              color: '#00291b',
              fontSize: 11,
              fontWeight: 800,
              padding: '3px 9px',
              borderRadius: 999,
              textTransform: 'uppercase',
            }}
          >
            Preview Mode (Isolated)
          </span>
          <span style={{ fontSize: 12.5, color: '#cfe4da' }}>
            Zero database writes — safe simulation only.
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {/* View Toggle */}
          <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: 2 }}>
            <button
              type="button"
              onClick={() => setViewMode('player')}
              style={{
                border: 'none',
                borderRadius: 6,
                padding: '5px 10px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'player' ? '#d5ee69' : 'transparent',
                color: viewMode === 'player' ? '#00291b' : '#ffffff',
              }}
            >
              Course Player
            </button>
            <button
              type="button"
              onClick={() => setViewMode('landing')}
              style={{
                border: 'none',
                borderRadius: 6,
                padding: '5px 10px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'landing' ? '#d5ee69' : 'transparent',
                color: viewMode === 'landing' ? '#00291b' : '#ffffff',
              }}
            >
              Landing Page
            </button>
          </div>

          {/* Scenario Selector */}
          <select
            value={scenarioKey}
            onChange={(e) => setScenarioKey(e.target.value)}
            style={{
              background: '#004e35',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 8,
              padding: '5px 10px',
              fontSize: 12,
            }}
          >
            {SCENARIOS.map((s) => (
              <option key={s.key} value={s.key}>
                Scenario: {s.label}
              </option>
            ))}
          </select>

          {/* Viewport Switcher */}
          <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: 2 }}>
            {VIEWPORTS.map((vp) => {
              const Icon = vp.icon;
              const active = viewport === vp.key;
              return (
                <button
                  key={vp.key}
                  type="button"
                  title={vp.label}
                  onClick={() => setViewport(vp.key)}
                  style={{
                    border: 'none',
                    borderRadius: 6,
                    padding: '5px 8px',
                    cursor: 'pointer',
                    background: active ? '#d5ee69' : 'transparent',
                    color: active ? '#00291b' : '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <Icon size={14} />
                </button>
              );
            })}
          </div>

          {onExitPreview && (
            <button
              type="button"
              onClick={onExitPreview}
              style={{
                border: '1px solid rgba(255,255,255,0.3)',
                background: 'transparent',
                color: '#ffffff',
                borderRadius: 8,
                padding: '5px 10px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Exit Preview
            </button>
          )}
        </div>
      </div>

      {/* Viewport Frame */}
      <div
        style={{
          width: activeViewportWidth,
          maxWidth: '100%',
          margin: '0 auto',
          border: '1px solid #cbd5e1',
          borderRadius: 14,
          overflow: 'hidden',
          background: '#f8fafc',
          boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
        }}
      >
        {viewMode === 'landing' ? (
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                background: 'linear-gradient(145deg, #004e35 0%, #00291b 100%)',
                color: '#ffffff',
                borderRadius: 14,
                padding: 24,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: '#d5ee69', textTransform: 'uppercase' }}>
                {course?.category?.name || 'Course'} · {course?.difficulty_level}
              </span>
              <h2 style={{ margin: '8px 0 10px', fontSize: 24, color: '#ffffff' }}>{course?.title}</h2>
              <p style={{ margin: '0 0 14px', fontSize: 14, color: '#d0e7dc', lineHeight: 1.55 }}>
                {course?.full_description || course?.short_description || 'No description yet.'}
              </p>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12.5, color: '#e6f4ee' }}>
                <span>
                  <Clock size={13} style={{ verticalAlign: 'middle' }} /> {course?.duration || 'Duration not set'}
                </span>
                <span>
                  <BookOpen size={13} style={{ verticalAlign: 'middle' }} /> {modules.length} Modules · {lessons.length} Lessons
                </span>
                {rules.certificate_rules.enabled && (
                  <span>
                    <Award size={13} style={{ verticalAlign: 'middle' }} /> Certificate Included
                  </span>
                )}
              </div>
              <div style={{ marginTop: 14, fontSize: 12, color: simulation.canEnroll ? '#d5ee69' : '#fecaca' }}>
                Simulated Enrollment Gate: {simulation.enrollReason}
              </div>
            </div>

            <div className="admin-card" style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Curriculum Preview</h3>
              {modulesWithLessons.map((mod, idx) => (
                <div key={mod.id} style={{ marginBottom: 10, paddingBottom: 10, borderBottom: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    Module {idx + 1}: {mod.title}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>
                    {mod.lessons.length} lessons
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: viewport === 'mobile' ? '1fr' : '270px 1fr',
              minHeight: 540,
            }}
          >
            {/* Simulated Student Sidebar */}
            <aside style={{ background: '#00291b', color: '#ffffff', padding: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: '#d5ee69' }}>
                {course?.title}
              </div>
              {modulesWithLessons.map((mod, mIdx) => {
                const isOpen = Boolean(openModules[mod.id]);
                const modLock = lockMap.modules[mod.id];
                return (
                  <div key={mod.id} style={{ marginBottom: 8 }}>
                    <button
                      type="button"
                      onClick={() => setOpenModules((p) => ({ ...p, [mod.id]: !p[mod.id] }))}
                      style={{
                        width: '100%',
                        background: 'rgba(255,255,255,0.06)',
                        border: 'none',
                        color: '#ffffff',
                        padding: '8px 10px',
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        {modLock && !modLock.unlocked && <Lock size={12} color="#fecaca" />}
                        {mIdx + 1}. {mod.title}
                      </span>
                    </button>
                    {isOpen && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6, paddingLeft: 8 }}>
                        {mod.lessons.map((les) => {
                          const lLock = lockMap.lessons[les.id];
                          const locked = lLock && !lLock.unlocked;
                          const active = activeLesson?.id === les.id;
                          const done = simInput.completedLessonIds.includes(les.id);
                          return (
                            <button
                              key={les.id}
                              type="button"
                              onClick={() => setActiveLessonId(les.id)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                padding: '7px 9px',
                                borderRadius: 7,
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: 12,
                                textAlign: 'left',
                                background: active ? '#d5ee69' : 'transparent',
                                color: active ? '#00291b' : '#e2e8f0',
                                opacity: locked ? 0.65 : 1,
                              }}
                            >
                              {locked ? (
                                <Lock size={13} />
                              ) : done ? (
                                <CheckCircle2 size={13} />
                              ) : les.lesson_type === 'quiz' ? (
                                <HelpCircle size={13} />
                              ) : les.lesson_type === 'exercise' ? (
                                <Code2 size={13} />
                              ) : les.lesson_type === 'project' ? (
                                <FolderGit2 size={13} />
                              ) : les.lesson_type === 'video' ? (
                                <PlayCircle size={13} />
                              ) : (
                                <FileText size={13} />
                              )}
                              <span style={{ flex: 1 }}>{les.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </aside>

            {/* Simulated Lesson Pane */}
            <main style={{ padding: 22, background: '#ffffff' }}>
              {scenarioKey === 'all_completed' && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    color: '#065f46',
                    fontSize: 13,
                    marginBottom: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Award size={16} />
                  <span>
                    <strong>Simulated Completion:</strong> Course completed! Certificate eligibility is{' '}
                    {rules.certificate_rules.enabled ? 'UNLOCKED' : 'disabled in settings'}.
                  </span>
                </div>
              )}

              {!activeLesson ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
                  No lessons available to preview.
                </div>
              ) : isLocked ? (
                <div style={{ textAlign: 'center', padding: 42, border: '1px dashed #cbd5e1', borderRadius: 12 }}>
                  <Lock size={30} color="#046848" />
                  <h3 style={{ margin: '10px 0 6px', fontSize: 17 }}>Lesson Locked in This Scenario</h3>
                  <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>{activeLock.reason}</p>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          color: '#046848',
                          background: '#ecfdf5',
                          padding: '3px 9px',
                          borderRadius: 999,
                        }}
                      >
                        {activeLesson.lesson_type.replace('_', ' ')}
                      </span>
                      <h2 style={{ margin: '8px 0 0', fontSize: 20, color: '#0f172a' }}>{activeLesson.title}</h2>
                    </div>

                    {scenarioKey === 'newly_enrolled' && (
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary"
                        onClick={() =>
                          setMockCompletedIds((prev) =>
                            prev.includes(activeLesson.id)
                              ? prev.filter((x) => x !== activeLesson.id)
                              : [...prev, activeLesson.id]
                          )
                        }
                      >
                        <Unlock size={13} />{' '}
                        {mockCompletedIds.includes(activeLesson.id) ? 'Simulated: Completed' : 'Simulate Complete'}
                      </button>
                    )}
                  </div>

                  {/* Quiz Preview */}
                  {activeLesson.lesson_type === 'quiz' ? (
                    <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
                        {activeQuiz?.title || 'Unlinked Quiz'} (Mock Preview)
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 14 }}>
                        Passing Score: {activeQuiz?.passing_score || 60}% · Questions: {quizQuestions.length}
                      </div>
                      {quizQuestions.map((q, idx) => (
                        <div key={q.id} style={{ marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid #f1f5f9' }}>
                          <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 6 }}>
                            Q{idx + 1}. {q.question_text}
                          </div>
                          {(Array.isArray(q.options) ? q.options : []).map((opt, oIdx) => {
                            const optVal = typeof opt === 'string' ? opt : opt?.text || opt?.value || String(opt);
                            return (
                              <label key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 4 }}>
                                <input
                                  type="radio"
                                  name={`pq-${q.id}`}
                                  checked={quizAnswers[q.id] === optVal}
                                  onChange={() => setQuizAnswers((p) => ({ ...p, [q.id]: optVal }))}
                                />
                                <span>{optVal}</span>
                              </label>
                            );
                          })}
                          {quizResult && q.explanation && (
                            <div style={{ fontSize: 12, color: '#046848', marginTop: 4 }}>
                              Explanation: {q.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                      {quizQuestions.length > 0 && (
                        <button type="button" className="admin-btn admin-btn-primary" onClick={handleMockQuizSubmit}>
                          Test Mock Quiz Score
                        </button>
                      )}
                      {quizResult && (
                        <div
                          style={{
                            marginTop: 12,
                            padding: 10,
                            borderRadius: 8,
                            background: quizResult.passed ? '#ecfdf5' : '#fef2f2',
                            color: quizResult.passed ? '#065f46' : '#991b1b',
                            fontSize: 13,
                            fontWeight: 600,
                          }}
                        >
                          Mock Score: {quizResult.pct}% ({quizResult.earned}/{quizResult.total}) —{' '}
                          {quizResult.passed ? 'Passed' : `Failed (Need ${quizResult.passThreshold}%)`}
                        </div>
                      )}
                    </div>
                  ) : activeLesson.lesson_type === 'exercise' ? (
                    <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>
                        <Eye size={14} style={{ verticalAlign: 'middle' }} /> Practical Exercise Preview:{' '}
                        {activeExercise?.title || 'Unlinked Exercise'}
                      </div>
                      <p style={{ fontSize: 13, color: '#334155', whiteSpace: 'pre-wrap' }}>
                        {activeExercise?.instructions || 'No instructions configured yet.'}
                      </p>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Language: {activeExercise?.language || 'N/A'} · Isolated Preview (no student submission recorded)
                      </div>
                    </div>
                  ) : activeLesson.lesson_type === 'project' ? (
                    <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>
                        Project Preview: {activeProject?.title || 'Unlinked Project'}
                      </div>
                      <p style={{ fontSize: 13, color: '#334155', whiteSpace: 'pre-wrap' }}>
                        {activeProject?.instructions || 'No project instructions configured yet.'}
                      </p>
                      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                        <input
                          className="admin-input"
                          placeholder="Test GitHub / submission URL validation..."
                          value={projectTestUrl}
                          onChange={(e) => setProjectTestUrl(e.target.value)}
                        />
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() =>
                            setProjectTestMsg(
                              /^https?:\/\/.+/.test(projectTestUrl.trim())
                                ? 'Valid URL format (Preview only — not submitted).'
                                : 'Please enter a valid http(s) URL.'
                            )
                          }
                        >
                          Test Form
                        </button>
                      </div>
                      {projectTestMsg && <div style={{ fontSize: 12, color: '#046848', marginTop: 6 }}>{projectTestMsg}</div>}
                    </div>
                  ) : (
                    <LessonContentRenderer lesson={activeLesson} resources={activeLessonResources} />
                  )}
                </div>
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  );
}
