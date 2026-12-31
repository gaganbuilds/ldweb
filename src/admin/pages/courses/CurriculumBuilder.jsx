import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Code2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  GripVertical,
  Layers,
  Loader2,
  Plus,
  Presentation,
  Save,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useCourseAutosave } from '../../hooks/useCourseAutosave';
import {
  computeCurriculumStats,
  courseCurriculumService,
  SUPPORTED_LESSON_TYPES,
  validateCurriculumData,
} from '../../../services/courseCurriculumService';
import { toCourseSlug } from '../../../services/courseBuilderService';

const LESSON_ICON_MAP = {
  video: Video,
  reading: BookOpen,
  pdf: FileText,
  presentation: Presentation,
  external_resource: ExternalLink,
  quiz: ClipboardList,
  exercise: Code2,
  project: FolderKanban,
};

export default function CurriculumBuilder({ courseId, courseTitle, onModulesCountChange }) {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', text: string }

  const [expandedMap, setExpandedMap] = useState({});
  const [showMetadata, setShowMetadata] = useState(true);
  const [validationIssues, setValidationIssues] = useState([]);
  const [showValidationPanel, setShowValidationPanel] = useState(false);

  // Add Module Modal
  const [addModOpen, setAddModOpen] = useState(false);
  const [newMod, setNewMod] = useState({
    title: '',
    description: '',
    estimated_duration: '',
    status: 'published',
  });
  const [creatingMod, setCreatingMod] = useState(false);

  // Add Lesson Modal
  const [addLessonModId, setAddLessonModId] = useState(null);
  const [newLesson, setNewLesson] = useState({
    title: '',
    lesson_type: 'reading',
    short_description: '',
    estimated_duration: '',
    is_free_preview: false,
    is_required: true,
  });
  const [creatingLesson, setCreatingLesson] = useState(false);

  // Contextual Right Drawer ('module' | 'lesson')
  const [drawerItem, setDrawerItem] = useState(null); // { kind: 'module'|'lesson', data: {...} }

  // Confirmation Dialog for Delete
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Drag & Drop State
  const [dragPayload, setDragPayload] = useState(null); // { kind: 'module', moduleId } | { kind: 'lesson', moduleId, lessonId }

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data, error } = await courseCurriculumService.getCourseCurriculum(courseId);
      if (!active) return;
      if (error) {
        setLoadError(error.message || 'Could not load course curriculum.');
        setModules([]);
      } else {
        setLoadError('');
        setModules(data);
        const initialExpanded = {};
        for (const m of data) initialExpanded[m.id] = true;
        setExpandedMap(initialExpanded);
        if (onModulesCountChange) onModulesCountChange(data.length);
      }
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [courseId, onModulesCountChange]);

  const stats = computeCurriculumStats(modules);

  // Contextual Drawer Autosave
  const persistDrawerItem = useCallback(
    async (snapshot) => {
      if (!snapshot?.data?.id) return { error: new Error('Invalid item.') };
      if (snapshot.kind === 'module') {
        const res = await courseCurriculumService.updateModule(snapshot.data.id, snapshot.data);
        if (!res.error && res.data) {
          setModules((prev) =>
            prev.map((m) => (m.id === res.data.id ? { ...m, ...res.data } : m))
          );
        }
        return res;
      }
      const res = await courseCurriculumService.updateLesson(snapshot.data.id, snapshot.data);
      if (!res.error && res.data) {
        setModules((prev) =>
          prev.map((m) => ({
            ...m,
            lessons: (m.lessons || []).map((l) =>
              l.id === res.data.id ? { ...l, ...res.data } : l
            ),
          }))
        );
      }
      return res;
    },
    []
  );

  const drawerAutosave = useCourseAutosave({
    onSave: persistDrawerItem,
    scopeKey: drawerItem ? `${drawerItem.kind}-${drawerItem.data?.id}` : 'none',
    debounceMs: 1400,
    enabled: Boolean(drawerItem),
  });

  const updateDrawerField = (field, value) => {
    setDrawerItem((prev) => {
      if (!prev) return null;
      const next = {
        ...prev,
        data: { ...prev.data, [field]: value },
      };
      drawerAutosave.scheduleAutosave(next);
      return next;
    });
  };

  // Module Actions
  const handleCreateModule = async (e) => {
    e.preventDefault();
    if (!newMod.title.trim()) return;
    setCreatingMod(true);
    const { data, error } = await courseCurriculumService.createModule(courseId, newMod);
    setCreatingMod(false);
    if (error || !data) {
      showToast('error', error?.message || 'Could not create module.');
      return;
    }
    setModules((prev) => {
      const next = [...prev, data];
      if (onModulesCountChange) onModulesCountChange(next.length);
      return next;
    });
    setExpandedMap((prev) => ({ ...prev, [data.id]: true }));
    setNewMod({ title: '', description: '', estimated_duration: '', status: 'published' });
    setAddModOpen(false);
    showToast('success', `Module "${data.title}" added.`);
  };

  const handleDuplicateModule = async (modId) => {
    const { data, error } = await courseCurriculumService.duplicateModule(modId);
    if (error || !data) {
      showToast('error', error?.message || 'Could not duplicate module.');
      return;
    }
    setModules((prev) => {
      const next = [...prev, data];
      if (onModulesCountChange) onModulesCountChange(next.length);
      return next;
    });
    setExpandedMap((prev) => ({ ...prev, [data.id]: true }));
    showToast('success', `Duplicated module as "${data.title}".`);
  };

  const requestDeleteModule = async (mod) => {
    const deps = await courseCurriculumService.checkModuleDependencies(mod.id);
    setConfirmDelete({
      kind: 'module',
      id: mod.id,
      title: mod.title,
      lessonCount: deps.lessonCount,
      progressCount: deps.progressCount,
    });
  };

  // Lesson Actions
  const handleCreateLesson = async (e) => {
    e.preventDefault();
    if (!addLessonModId || !newLesson.title.trim()) return;
    setCreatingLesson(true);
    const { data, error } = await courseCurriculumService.createLesson(addLessonModId, newLesson);
    setCreatingLesson(false);
    if (error || !data) {
      showToast('error', error?.message || 'Could not add lesson.');
      return;
    }
    setModules((prev) =>
      prev.map((m) =>
        m.id === addLessonModId ? { ...m, lessons: [...(m.lessons || []), data] } : m
      )
    );
    setExpandedMap((prev) => ({ ...prev, [addLessonModId]: true }));
    setNewLesson({
      title: '',
      lesson_type: 'reading',
      short_description: '',
      estimated_duration: '',
      is_free_preview: false,
      is_required: true,
    });
    setAddLessonModId(null);
    showToast('success', `Lesson "${data.title}" added.`);
  };

  const handleDuplicateLesson = async (modId, lessonId) => {
    const { data, error } = await courseCurriculumService.duplicateLesson(lessonId);
    if (error || !data) {
      showToast('error', error?.message || 'Could not duplicate lesson.');
      return;
    }
    setModules((prev) =>
      prev.map((m) => (m.id === modId ? { ...m, lessons: [...(m.lessons || []), data] } : m))
    );
    showToast('success', `Duplicated lesson as "${data.title}".`);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    if (confirmDelete.kind === 'module') {
      const { error } = await courseCurriculumService.deleteModule(confirmDelete.id);
      setDeleting(false);
      if (error) {
        showToast('error', error.message || 'Could not delete module.');
        setConfirmDelete(null);
        return;
      }
      setModules((prev) => {
        const next = prev.filter((m) => m.id !== confirmDelete.id);
        if (onModulesCountChange) onModulesCountChange(next.length);
        return next;
      });
      if (drawerItem?.kind === 'module' && drawerItem.data?.id === confirmDelete.id) {
        setDrawerItem(null);
      }
      showToast('success', `Deleted module "${confirmDelete.title}".`);
    } else {
      const { error } = await courseCurriculumService.deleteLesson(confirmDelete.id);
      setDeleting(false);
      if (error) {
        showToast('error', error.message || 'Could not delete lesson.');
        setConfirmDelete(null);
        return;
      }
      setModules((prev) =>
        prev.map((m) => ({
          ...m,
          lessons: (m.lessons || []).filter((l) => l.id !== confirmDelete.id),
        }))
      );
      if (drawerItem?.kind === 'lesson' && drawerItem.data?.id === confirmDelete.id) {
        setDrawerItem(null);
      }
      showToast('success', `Deleted lesson "${confirmDelete.title}".`);
    }
    setConfirmDelete(null);
  };

  // Reorder helpers (Optimistic + Rollback)
  const applyModuleReorder = async (nextModules) => {
    const previous = modules;
    setModules(nextModules);
    const orderedIds = nextModules.map((m) => m.id);
    const { error } = await courseCurriculumService.reorderModules(courseId, orderedIds);
    if (error) {
      setModules(previous);
      showToast('error', error.message || 'Failed to save module order. Reverted.');
    }
  };

  const moveModuleByOffset = (modIdx, offset) => {
    const target = modIdx + offset;
    if (target < 0 || target >= modules.length) return;
    const next = [...modules];
    [next[modIdx], next[target]] = [next[target], next[modIdx]];
    applyModuleReorder(next);
  };

  const applyLessonMoveOrReorder = async (sourceModId, lessonId, targetModId, targetIndex = null) => {
    const previous = modules;
    let movedLesson = null;
    const stripped = modules.map((m) => {
      if (m.id !== sourceModId) return m;
      const remaining = [];
      for (const l of m.lessons || []) {
        if (l.id === lessonId) movedLesson = { ...l, module_id: targetModId };
        else remaining.push(l);
      }
      return { ...m, lessons: remaining };
    });
    if (!movedLesson) return;

    const nextModules = stripped.map((m) => {
      if (m.id !== targetModId) return m;
      const list = [...(m.lessons || [])];
      const idx = targetIndex !== null ? Math.max(0, Math.min(targetIndex, list.length)) : list.length;
      list.splice(idx, 0, movedLesson);
      return { ...m, lessons: list };
    });

    setModules(nextModules);
    const destMod = nextModules.find((m) => m.id === targetModId);
    const orderedLessonIds = (destMod?.lessons || []).map((l) => l.id);

    const { error } = await courseCurriculumService.reorderLessons(targetModId, orderedLessonIds);
    if (error) {
      setModules(previous);
      showToast('error', error.message || 'Failed to save lesson order. Reverted.');
      return;
    }

    if (sourceModId !== targetModId) {
      const srcMod = nextModules.find((m) => m.id === sourceModId);
      const srcOrdered = (srcMod?.lessons || []).map((l) => l.id);
      if (srcOrdered.length > 0) {
        await courseCurriculumService.reorderLessons(sourceModId, srcOrdered);
      }
    }
  };

  const moveLessonByOffset = (modId, lessonIdx, offset) => {
    const mod = modules.find((m) => m.id === modId);
    if (!mod) return;
    const lessons = mod.lessons || [];
    const targetIdx = lessonIdx + offset;
    if (targetIdx < 0 || targetIdx >= lessons.length) return;
    applyLessonMoveOrReorder(modId, lessons[lessonIdx].id, modId, targetIdx);
  };

  const handleRunValidation = () => {
    const res = validateCurriculumData(modules);
    setValidationIssues(res.issues);
    setShowValidationPanel(true);
    if (res.valid) {
      showToast('success', 'Curriculum validation passed with 0 issues.');
    }
  };

  const jumpToIssue = (issue) => {
    if (issue.moduleId) {
      setExpandedMap((prev) => ({ ...prev, [issue.moduleId]: true }));
      const mod = modules.find((m) => m.id === issue.moduleId);
      if (issue.lessonId && mod) {
        const lesson = (mod.lessons || []).find((l) => l.id === issue.lessonId);
        if (lesson) {
          setDrawerItem({ kind: 'lesson', data: { ...lesson } });
          return;
        }
      }
      if (mod) setDrawerItem({ kind: 'module', data: { ...mod } });
    }
  };

  if (loading) {
    return (
      <div className="admin-card" style={{ padding: 36, textAlign: 'center' }}>
        <Loader2 className="spinner" size={20} /> Loading curriculum structure...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toast && (
        <div
          className={`admin-alert ${toast.type === 'error' ? 'error' : 'success'}`}
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {loadError && <div className="admin-alert error">{loadError}</div>}

      {/* Curriculum Statistics & Completeness Bar */}
      <section className="admin-card" style={{ padding: 18 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#05192d' }}>
              Curriculum Builder — {courseTitle}
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#64748b' }}>
              Drag and drop modules or lessons to organize structure, edit metadata, and validate before publishing.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: '#475569' }}>
              Completeness: {stats.completenessScore}%
            </span>
            <div
              style={{
                width: 110,
                height: 7,
                background: '#e2e8f0',
                borderRadius: 999,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${stats.completenessScore}%`,
                  height: '100%',
                  background: '#046848',
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: 10,
          }}
        >
          {[
            { label: 'Modules', val: stats.totalModules },
            { label: 'Total Lessons', val: stats.totalLessons },
            { label: 'Video / Reading', val: `${stats.videoLessons} / ${stats.readingLessons}` },
            { label: 'Quizzes / Projects', val: `${stats.quizLessons} / ${stats.projectLessons}` },
            { label: 'Est. Duration', val: stats.estimatedDurationLabel },
            { label: 'Empty Modules', val: stats.emptyModules },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>{item.label}</div>
              <div style={{ fontSize: 17, fontWeight: 700, color: '#05192d', marginTop: 2 }}>
                {item.val}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Curriculum Action Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => setAddModOpen(true)}
          >
            <Plus size={15} /> Add Module
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => {
              const all = {};
              modules.forEach((m) => {
                all[m.id] = true;
              });
              setExpandedMap(all);
            }}
          >
            Expand All
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => setExpandedMap({})}
          >
            Collapse All
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => setShowMetadata((v) => !v)}
          >
            {showMetadata ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showMetadata ? 'Hide Metadata' : 'Show Metadata'}</span>
          </button>
        </div>

        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={handleRunValidation}
        >
          <CheckCircle2 size={14} /> Validate Curriculum
        </button>
      </div>

      {/* Validation Issues Panel */}
      {showValidationPanel && validationIssues.length > 0 && (
        <div className="admin-alert error">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong>{validationIssues.length} Curriculum Validation Issue(s)</strong>
            <button
              type="button"
              onClick={() => setShowValidationPanel(false)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
            >
              <X size={15} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {validationIssues.map((iss, idx) => (
              <div
                key={idx}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
              >
                <span style={{ fontSize: 13 }}>{iss.message}</span>
                {iss.moduleId && (
                  <button
                    type="button"
                    onClick={() => jumpToIssue(iss)}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #fca5a5',
                      borderRadius: 6,
                      padding: '3px 9px',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      color: '#991b1b',
                    }}
                  >
                    Fix
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Split: Curriculum Tree + Contextual Drawer */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: drawerItem ? 'minmax(0, 1.35fr) minmax(300px, 0.95fr)' : '1fr',
          gap: 16,
          alignItems: 'start',
        }}
      >
        {/* Hierarchical Tree */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {modules.length === 0 ? (
            <div className="admin-card" style={{ padding: 40, textAlign: 'center' }}>
              <Layers size={30} color="#046848" />
              <h3 style={{ margin: '10px 0 6px' }}>No modules in this course yet</h3>
              <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#64748b' }}>
                Start structuring your course by adding the first module.
              </p>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => setAddModOpen(true)}
              >
                <Plus size={15} /> Create First Module
              </button>
            </div>
          ) : (
            modules.map((mod, modIdx) => {
              const isExpanded = Boolean(expandedMap[mod.id]);
              const lessons = mod.lessons || [];
              return (
                <div
                  key={mod.id}
                  draggable
                  onDragStart={(e) => {
                    e.stopPropagation();
                    setDragPayload({ kind: 'module', moduleId: mod.id });
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!dragPayload) return;
                    if (dragPayload.kind === 'module' && dragPayload.moduleId !== mod.id) {
                      const srcIdx = modules.findIndex((m) => m.id === dragPayload.moduleId);
                      if (srcIdx === -1) return;
                      const next = [...modules];
                      const [moved] = next.splice(srcIdx, 1);
                      next.splice(modIdx, 0, moved);
                      applyModuleReorder(next);
                    } else if (dragPayload.kind === 'lesson') {
                      applyLessonMoveOrReorder(dragPayload.moduleId, dragPayload.lessonId, mod.id);
                    }
                    setDragPayload(null);
                  }}
                  className="admin-card"
                  style={{ padding: 0, overflow: 'hidden' }}
                >
                  {/* Module Header */}
                  <div
                    style={{
                      padding: '13px 16px',
                      background: '#f8fafc',
                      borderBottom: isExpanded ? '1px solid #e2e8f0' : 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <GripVertical size={16} color="#94a3b8" style={{ cursor: 'grab', flexShrink: 0 }} />
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMap((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                        }
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: 2,
                          display: 'inline-flex',
                          color: '#334155',
                        }}
                        aria-label="Toggle module"
                      >
                        {isExpanded ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
                      </button>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 14.5, color: '#05192d' }}>
                            Module {modIdx + 1}: {mod.title}
                          </strong>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 999,
                              background: (mod.status || 'published') === 'published' ? '#dcfce7' : '#fef3c7',
                              color: (mod.status || 'published') === 'published' ? '#15803d' : '#92400e',
                              textTransform: 'capitalize',
                            }}
                          >
                            {mod.status || 'published'}
                          </span>
                        </div>

                        {showMetadata && (
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                            {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
                            {mod.estimated_duration ? ` · ${mod.estimated_duration}` : ''}
                            {mod.description ? ` · ${mod.description}` : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <button
                        type="button"
                        className="admin-action-btn"
                        disabled={modIdx === 0}
                        onClick={() => moveModuleByOffset(modIdx, -1)}
                        title="Move module up"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        disabled={modIdx === modules.length - 1}
                        onClick={() => moveModuleByOffset(modIdx, 1)}
                        title="Move module down"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={() => setAddLessonModId(mod.id)}
                      >
                        <Plus size={13} /> Add Lesson
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => setDrawerItem({ kind: 'module', data: { ...mod } })}
                        title="Edit module"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => handleDuplicateModule(mod.id)}
                        title="Duplicate module"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => requestDeleteModule(mod)}
                        title="Delete module"
                        style={{ color: '#dc2626' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Lessons List */}
                  {isExpanded && (
                    <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {lessons.length === 0 ? (
                        <div
                          style={{
                            padding: '14px 12px',
                            borderRadius: 8,
                            border: '1px dashed #cbd5e1',
                            textAlign: 'center',
                            fontSize: 13,
                            color: '#64748b',
                          }}
                        >
                          No lessons in this module yet. Click <strong>Add Lesson</strong> or drop a lesson here.
                        </div>
                      ) : (
                        lessons.map((lesson, lessonIdx) => {
                          const TypeIcon = LESSON_ICON_MAP[lesson.lesson_type] || BookOpen;
                          const isSelected =
                            drawerItem?.kind === 'lesson' && drawerItem.data?.id === lesson.id;
                          return (
                            <div
                              key={lesson.id}
                              draggable
                              onDragStart={(e) => {
                                e.stopPropagation();
                                setDragPayload({
                                  kind: 'lesson',
                                  moduleId: mod.id,
                                  lessonId: lesson.id,
                                });
                              }}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (!dragPayload || dragPayload.kind !== 'lesson') return;
                                if (dragPayload.lessonId === lesson.id) return;
                                applyLessonMoveOrReorder(
                                  dragPayload.moduleId,
                                  dragPayload.lessonId,
                                  mod.id,
                                  lessonIdx
                                );
                                setDragPayload(null);
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 10,
                                padding: '10px 12px',
                                borderRadius: 8,
                                border: isSelected ? '1px solid #046848' : '1px solid #e2e8f0',
                                background: isSelected ? '#f0fdf4' : '#ffffff',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                                <GripVertical size={15} color="#94a3b8" style={{ cursor: 'grab', flexShrink: 0 }} />
                                <span
                                  style={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: 7,
                                    background: '#f1f5f9',
                                    color: '#05192d',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  <TypeIcon size={14} />
                                </span>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}>
                                      {lessonIdx + 1}. {lesson.title}
                                    </span>
                                    {lesson.is_free_preview && (
                                      <span
                                        style={{
                                          fontSize: 10,
                                          fontWeight: 700,
                                          padding: '1px 6px',
                                          borderRadius: 999,
                                          background: '#dbeafe',
                                          color: '#1d4ed8',
                                        }}
                                      >
                                        Preview
                                      </span>
                                    )}
                                    {(lesson.publication_status || 'published') === 'draft' && (
                                      <span
                                        style={{
                                          fontSize: 10,
                                          fontWeight: 700,
                                          padding: '1px 6px',
                                          borderRadius: 999,
                                          background: '#fef3c7',
                                          color: '#92400e',
                                        }}
                                      >
                                        Draft
                                      </span>
                                    )}
                                  </div>
                                  {showMetadata && (
                                    <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', gap: 8 }}>
                                      <span style={{ textTransform: 'capitalize' }}>
                                        {lesson.lesson_type.replace('_', ' ')}
                                      </span>
                                      {(lesson.estimated_duration || lesson.duration) && (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                          · <Clock size={11} /> {lesson.estimated_duration || lesson.duration}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <Link
                                  to={`/admin/courses/${courseId}/lessons/${lesson.id}/content`}
                                  className="admin-btn admin-btn-secondary"
                                  style={{ padding: '3px 9px', fontSize: 11.5, textDecoration: 'none' }}
                                  title="Open Lesson Content Studio"
                                >
                                  Content
                                </Link>
                                <button
                                  type="button"
                                  className="admin-action-btn"
                                  disabled={lessonIdx === 0}
                                  onClick={() => moveLessonByOffset(mod.id, lessonIdx, -1)}
                                  title="Move lesson up"
                                >
                                  <ArrowUp size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="admin-action-btn"
                                  disabled={lessonIdx === lessons.length - 1}
                                  onClick={() => moveLessonByOffset(mod.id, lessonIdx, 1)}
                                  title="Move lesson down"
                                >
                                  <ArrowDown size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="admin-action-btn"
                                  onClick={() => setDrawerItem({ kind: 'lesson', data: { ...lesson } })}
                                  title="Edit lesson metadata"
                                >
                                  <Edit3 size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="admin-action-btn"
                                  onClick={() => handleDuplicateLesson(mod.id, lesson.id)}
                                  title="Duplicate lesson"
                                >
                                  <Copy size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="admin-action-btn"
                                  onClick={() =>
                                    setConfirmDelete({
                                      kind: 'lesson',
                                      id: lesson.id,
                                      title: lesson.title,
                                    })
                                  }
                                  title="Delete lesson"
                                  style={{ color: '#dc2626' }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Contextual Right Drawer Editor */}
        {drawerItem && (
          <aside
            className="admin-card"
            style={{
              padding: 18,
              position: 'sticky',
              top: 76,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: 12,
                borderBottom: '1px solid #e2e8f0',
                marginBottom: 14,
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#046848', textTransform: 'uppercase' }}>
                  {drawerItem.kind === 'module' ? 'Module Settings' : 'Lesson Metadata'}
                </div>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  {drawerAutosave.saveStatus === 'saving' && 'Saving...'}
                  {drawerAutosave.saveStatus === 'dirty' && 'Unsaved changes...'}
                  {drawerAutosave.saveStatus === 'saved' && 'Saved'}
                  {drawerAutosave.saveStatus === 'error' && (
                    <span style={{ color: '#dc2626' }}>{drawerAutosave.saveError}</span>
                  )}
                  {drawerAutosave.saveStatus === 'idle' && 'Autosave enabled'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={() => drawerAutosave.saveNow(drawerItem)}
                >
                  <Save size={13} /> Save
                </button>
                <button
                  type="button"
                  className="admin-action-btn"
                  onClick={() => setDrawerItem(null)}
                  aria-label="Close drawer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {drawerItem.kind === 'module' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="admin-label">Module Title *</label>
                  <input
                    className="admin-input"
                    value={drawerItem.data.title || ''}
                    onChange={(e) => updateDrawerField('title', e.target.value)}
                  />
                </div>
                <div>
                  <label className="admin-label">Module Slug</label>
                  <input
                    className="admin-input"
                    value={drawerItem.data.slug || ''}
                    onChange={(e) => updateDrawerField('slug', toCourseSlug(e.target.value))}
                  />
                </div>
                <div>
                  <label className="admin-label">Short Description</label>
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={drawerItem.data.description || ''}
                    onChange={(e) => updateDrawerField('description', e.target.value)}
                  />
                </div>
                <div>
                  <label className="admin-label">Detailed Description</label>
                  <textarea
                    className="admin-input"
                    rows={3}
                    value={drawerItem.data.detailed_description || ''}
                    onChange={(e) => updateDrawerField('detailed_description', e.target.value)}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="admin-label">Estimated Duration</label>
                    <input
                      className="admin-input"
                      value={drawerItem.data.estimated_duration || ''}
                      onChange={(e) => updateDrawerField('estimated_duration', e.target.value)}
                      placeholder="e.g. 2 Hours"
                    />
                  </div>
                  <div>
                    <label className="admin-label">Module Status</label>
                    <select
                      className="admin-input"
                      value={drawerItem.data.status || 'published'}
                      onChange={(e) => updateDrawerField('status', e.target.value)}
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={drawerItem.data.is_required ?? true}
                    onChange={(e) => updateDrawerField('is_required', e.target.checked)}
                  />
                  <span>Required module for course completion</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(drawerItem.data.unlock_after_previous)}
                    onChange={(e) => updateDrawerField('unlock_after_previous', e.target.checked)}
                  />
                  <span>Unlock after previous module is completed</span>
                </label>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="admin-label">Lesson Title *</label>
                  <input
                    className="admin-input"
                    value={drawerItem.data.title || ''}
                    onChange={(e) => updateDrawerField('title', e.target.value)}
                  />
                </div>
                <div>
                  <label className="admin-label">Lesson Slug</label>
                  <input
                    className="admin-input"
                    value={drawerItem.data.slug || ''}
                    onChange={(e) => updateDrawerField('slug', toCourseSlug(e.target.value))}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="admin-label">Lesson Type</label>
                    <select
                      className="admin-input"
                      value={drawerItem.data.lesson_type || 'reading'}
                      onChange={(e) => updateDrawerField('lesson_type', e.target.value)}
                    >
                      {SUPPORTED_LESSON_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="admin-label">Estimated Duration</label>
                    <input
                      className="admin-input"
                      value={drawerItem.data.estimated_duration || drawerItem.data.duration || ''}
                      onChange={(e) => updateDrawerField('estimated_duration', e.target.value)}
                      placeholder="e.g. 15 min"
                    />
                  </div>
                </div>
                <div>
                  <label className="admin-label">Short Description</label>
                  <textarea
                    className="admin-input"
                    rows={3}
                    value={drawerItem.data.short_description || drawerItem.data.description || ''}
                    onChange={(e) => updateDrawerField('short_description', e.target.value)}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="admin-label">Status</label>
                    <select
                      className="admin-input"
                      value={drawerItem.data.publication_status || 'published'}
                      onChange={(e) => updateDrawerField('publication_status', e.target.value)}
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                  <div>
                    <label className="admin-label">Move to Module</label>
                    <select
                      className="admin-input"
                      value={drawerItem.data.module_id || ''}
                      onChange={(e) => {
                        const targetModId = e.target.value;
                        const srcModId = drawerItem.data.module_id;
                        if (targetModId && targetModId !== srcModId) {
                          applyLessonMoveOrReorder(srcModId, drawerItem.data.id, targetModId);
                          setDrawerItem((p) =>
                            p ? { ...p, data: { ...p.data, module_id: targetModId } } : null
                          );
                        }
                      }}
                    >
                      {modules.map((m, idx) => (
                        <option key={m.id} value={m.id}>
                          M{idx + 1}: {m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(drawerItem.data.is_free_preview)}
                    onChange={(e) => updateDrawerField('is_free_preview', e.target.checked)}
                  />
                  <span>Allow as Free Preview lesson</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={drawerItem.data.is_required ?? true}
                    onChange={(e) => updateDrawerField('is_required', e.target.checked)}
                  />
                  <span>Required for completion</span>
                </label>
                <div className="admin-alert info" style={{ margin: 0, fontSize: 12 }}>
                  Lesson rich-text, video, and interactive content editing will open in{' '}
                  <strong>Content Studio</strong> (Phase 3).
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Add Module Modal */}
      {addModOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5, 25, 45, 0.5)',
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <form
            onSubmit={handleCreateModule}
            className="admin-card"
            style={{ width: '100%', maxWidth: 460, padding: 22 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Add Module</h3>
              <button
                type="button"
                className="admin-action-btn"
                onClick={() => setAddModOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="admin-label">Module Title *</label>
                <input
                  className="admin-input"
                  value={newMod.title}
                  onChange={(e) => setNewMod((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Data Structures & Algorithms"
                  required
                />
              </div>
              <div>
                <label className="admin-label">Short Description</label>
                <textarea
                  className="admin-input"
                  rows={2}
                  value={newMod.description}
                  onChange={(e) => setNewMod((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="admin-label">Estimated Duration</label>
                  <input
                    className="admin-input"
                    value={newMod.estimated_duration}
                    onChange={(e) => setNewMod((p) => ({ ...p, estimated_duration: e.target.value }))}
                    placeholder="e.g. 2 Hours"
                  />
                </div>
                <div>
                  <label className="admin-label">Status</label>
                  <select
                    className="admin-input"
                    value={newMod.status}
                    onChange={(e) => setNewMod((p) => ({ ...p, status: e.target.value }))}
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setAddModOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={creatingMod}>
                {creatingMod ? <Loader2 className="spinner" size={14} /> : <Plus size={14} />}
                <span>Add Module</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Lesson Modal */}
      {addLessonModId && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5, 25, 45, 0.5)',
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <form
            onSubmit={handleCreateLesson}
            className="admin-card"
            style={{ width: '100%', maxWidth: 480, padding: 22 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Add Lesson</h3>
              <button
                type="button"
                className="admin-action-btn"
                onClick={() => setAddLessonModId(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="admin-label">Lesson Title *</label>
                <input
                  className="admin-input"
                  value={newLesson.title}
                  onChange={(e) => setNewLesson((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Introduction to Dictionaries"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="admin-label">Lesson Type</label>
                  <select
                    className="admin-input"
                    value={newLesson.lesson_type}
                    onChange={(e) => setNewLesson((p) => ({ ...p, lesson_type: e.target.value }))}
                  >
                    {SUPPORTED_LESSON_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="admin-label">Estimated Duration</label>
                  <input
                    className="admin-input"
                    value={newLesson.estimated_duration}
                    onChange={(e) =>
                      setNewLesson((p) => ({ ...p, estimated_duration: e.target.value }))
                    }
                    placeholder="e.g. 15 min"
                  />
                </div>
              </div>

              <div>
                <label className="admin-label">Short Description</label>
                <textarea
                  className="admin-input"
                  rows={2}
                  value={newLesson.short_description}
                  onChange={(e) =>
                    setNewLesson((p) => ({ ...p, short_description: e.target.value }))
                  }
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={newLesson.is_free_preview}
                  onChange={(e) =>
                    setNewLesson((p) => ({ ...p, is_free_preview: e.target.checked }))
                  }
                />
                <span>Free Preview</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={newLesson.is_required}
                  onChange={(e) => setNewLesson((p) => ({ ...p, is_required: e.target.checked }))}
                />
                <span>Required for completion</span>
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setAddLessonModId(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="admin-btn admin-btn-primary"
                disabled={creatingLesson}
              >
                {creatingLesson ? <Loader2 className="spinner" size={14} /> : <Plus size={14} />}
                <span>Add Lesson</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Safe Delete Confirmation Dialog */}
      {confirmDelete && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5, 25, 45, 0.5)',
            zIndex: 85,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div className="admin-card" style={{ width: '100%', maxWidth: 440, padding: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={20} color="#dc2626" />
              <h3 style={{ margin: 0, fontSize: 17 }}>
                Delete {confirmDelete.kind === 'module' ? 'Module' : 'Lesson'}?
              </h3>
            </div>
            <p style={{ fontSize: 13.5, color: '#475569', margin: '0 0 12px', lineHeight: 1.5 }}>
              Are you sure you want to delete <strong>{confirmDelete.title}</strong>?
              {confirmDelete.kind === 'module' && confirmDelete.lessonCount > 0 && (
                <>
                  {' '}
                  This module contains <strong>{confirmDelete.lessonCount} lesson(s)</strong> that
                  will also be removed.
                </>
              )}
            </p>
            {confirmDelete.progressCount > 0 && (
              <div className="admin-alert error" style={{ marginBottom: 12, fontSize: 12.5 }}>
                Warning: {confirmDelete.progressCount} student progress record(s) exist on this
                module. Deletion will be blocked — set the module to Draft instead.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                style={{ background: '#dc2626' }}
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? <Loader2 className="spinner" size={14} /> : <Trash2 size={14} />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
