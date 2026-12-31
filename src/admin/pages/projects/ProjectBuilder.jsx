import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileText,
  Layers,
  Loader2,
  Plus,
  Save,
  Settings,
  Trash2,
} from 'lucide-react';
import { useCourseAutosave } from '../../hooks/useCourseAutosave';
import {
  courseProjectService,
  PROJECT_TYPES,
} from '../../../services/courseProjectService';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import { toCourseSlug } from '../../../services/courseBuilderService';
import {
  parseRichContent,
  serializeBlocksContent,
} from '../../../services/lessonContentService';
import RichTextBlockEditor from '../../components/RichTextBlockEditor';
import ProjectDetailPage from '../../../student/pages/ProjectDetailPage';
import '../../styles/admin.css';

export default function ProjectBuilder() {
  const { projectId } = useParams();
  const isNew = !projectId;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCourseId = searchParams.get('courseId') || '';

  const [tab, setTab] = useState(searchParams.get('tab') || 'overview');
  const [loading, setLoading] = useState(!isNew);
  const [courses, setCourses] = useState([]);

  const [project, setProject] = useState({
    title: '',
    slug: '',
    short_description: '',
    problem_statement: '',
    category: '',
    difficulty_level: 'Beginner',
    project_type: 'guided',
    course_id: initialCourseId,
    estimated_hours: '',
    deadline: '',
    learning_objectives: [],
    skills_evaluated: [],
    requirements: [],
    deliverables: [],
    milestones: [],
    instructions_rich: '',
    submission_config: {
      require_github: false,
      require_demo: false,
      require_file: false,
      require_explanation: true,
      allow_links: true,
      allow_drafts: true,
      max_file_mb: 25,
    },
    evaluation_config: {
      passing_score: 60,
      total_marks: 100,
      require_feedback: true,
    },
    max_attempts: 3,
    allow_resubmission: true,
    late_submission_policy: 'allow_with_note',
    is_mandatory_for_certificate: false,
    publication_status: 'draft',
  });

  const [instructionBlocks, setInstructionBlocks] = useState([]);
  const [rubric, setRubric] = useState([]);
  const [newCrit, setNewCrit] = useState({
    criterion_name: '',
    description: '',
    max_score: 20,
    weight_percent: 25,
  });

  const [reqDraft, setReqDraft] = useState('');
  const [delivDraft, setDelivDraft] = useState({ title: '', description: '', required: true, type: 'file_or_link' });
  const [msDraft, setMsDraft] = useState({ title: '', description: '', required: false });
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
      const res = await courseProjectService.getProjectDetail(projectId);
      if (!active) return;
      if (res.error || !res.project) {
        setError(res.error?.message || 'Project not found.');
        setLoading(false);
        return;
      }
      setProject(res.project);
      setRubric(res.rubric || []);
      const parsed = parseRichContent(res.project.instructions_rich || res.project.instructions);
      if (parsed.mode === 'blocks') setInstructionBlocks(parsed.blocks);
      else if (parsed.markdown?.trim()) {
        setInstructionBlocks([{ id: 'blk-init', type: 'rich_text', json: null, text: parsed.markdown }]);
      }
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [isNew, projectId]);

  const persistProject = useCallback(
    async (snapshot) => {
      if (isNew || !snapshot?.title?.trim()) return { ok: false };
      return courseProjectService.saveProject(
        {
          title: snapshot.title.trim(),
          slug: toCourseSlug(snapshot.slug || snapshot.title),
          short_description: snapshot.short_description || '',
          problem_statement: snapshot.problem_statement || '',
          category: snapshot.category || '',
          difficulty_level: snapshot.difficulty_level || 'Beginner',
          project_type: snapshot.project_type || 'guided',
          course_id: snapshot.course_id || null,
          estimated_hours: snapshot.estimated_hours || null,
          deadline: snapshot.deadline || null,
          learning_objectives: snapshot.learning_objectives || [],
          skills_evaluated: snapshot.skills_evaluated || [],
          requirements: snapshot.requirements || [],
          deliverables: snapshot.deliverables || [],
          milestones: snapshot.milestones || [],
          instructions_rich: snapshot.instructions_rich || '',
          submission_config: snapshot.submission_config || {},
          evaluation_config: snapshot.evaluation_config || {},
          max_attempts: Number(snapshot.max_attempts ?? 3),
          allow_resubmission: Boolean(snapshot.allow_resubmission),
          late_submission_policy: snapshot.late_submission_policy || 'allow_with_note',
          is_mandatory_for_certificate: Boolean(snapshot.is_mandatory_for_certificate),
        },
        projectId
      );
    },
    [isNew, projectId]
  );

  const autosave = useCourseAutosave({
    onSave: persistProject,
    scopeKey: projectId || 'new',
    debounceMs: 1600,
    enabled: !isNew,
  });

  const updateField = (field, val) => {
    setProject((prev) => {
      const next = { ...prev, [field]: val };
      if (!isNew) autosave.scheduleAutosave(next);
      return next;
    });
  };

  const handleSaveOrCreate = async (e) => {
    e?.preventDefault();
    setError('');
    setMsg('');
    if (!project.title.trim()) {
      setError('Project title is required.');
      return;
    }

    const payload = {
      title: project.title.trim(),
      slug: toCourseSlug(project.slug || project.title),
      short_description: project.short_description || '',
      problem_statement: project.problem_statement || '',
      category: project.category || '',
      difficulty_level: project.difficulty_level || 'Beginner',
      project_type: project.project_type || 'guided',
      course_id: project.course_id || null,
      estimated_hours: project.estimated_hours || null,
      deadline: project.deadline || null,
      learning_objectives: project.learning_objectives || [],
      skills_evaluated: project.skills_evaluated || [],
      requirements: project.requirements || [],
      deliverables: project.deliverables || [],
      milestones: project.milestones || [],
      instructions_rich:
        instructionBlocks.length > 0
          ? serializeBlocksContent(instructionBlocks)
          : project.instructions_rich || '',
      submission_config: project.submission_config || {},
      evaluation_config: project.evaluation_config || {},
      max_attempts: Number(project.max_attempts ?? 3),
      allow_resubmission: Boolean(project.allow_resubmission),
      late_submission_policy: project.late_submission_policy || 'allow_with_note',
      is_mandatory_for_certificate: Boolean(project.is_mandatory_for_certificate),
      publication_status: project.publication_status || 'draft',
    };

    const { data, error: sErr } = await courseProjectService.saveProject(
      payload,
      isNew ? null : projectId
    );
    if (sErr || !data) {
      setError(sErr?.message || 'Could not save project.');
      return;
    }
    setProject(data);
    setMsg('Project saved.');
    if (isNew) {
      navigate(`/admin/projects/${data.id}/edit`, { replace: true });
    }
  };

  const totalRubricScore = rubric.reduce((acc, r) => acc + Number(r.max_score || 0), 0);

  if (loading) {
    return (
      <div className="admin-page">
        <Loader2 className="spinner" size={18} /> Loading Project Builder...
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
            onClick={() => navigate('/admin/projects')}
          >
            <ArrowLeft size={14} /> Back to Projects
          </button>
          <h1 className="admin-page-title">{isNew ? 'Create Project / Assignment' : project.title}</h1>
          <p className="admin-page-subtitle">
            {isNew
              ? 'Define project overview, instructions, deliverables, milestones, and evaluation rubric.'
              : `Status: ${project.publication_status} · Total Rubric Marks: ${totalRubricScore}`}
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
                  project.publication_status === 'published' ? 'draft' : 'published';
                if (nextStatus === 'published' && rubric.length === 0) {
                  setError('Add at least one rubric criterion before publishing.');
                  return;
                }
                const { data } = await courseProjectService.setProjectStatus(projectId, nextStatus);
                if (data) setProject(data);
              }}
            >
              <CheckCircle2 size={14} />
              <span>{project.publication_status === 'published' ? 'Unpublish' : 'Publish Project'}</span>
            </button>
          </div>
        )}
      </div>

      {!isNew && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          {[
            { key: 'overview', label: '1. Overview & Type', icon: Layers },
            { key: 'instructions', label: '2. Instructions', icon: FileText },
            { key: 'deliverables', label: '3. Deliverables & Milestones', icon: ClipboardList },
            { key: 'rubric', label: '4. Rules & Rubric', icon: Settings },
            { key: 'preview', label: '5. Student Preview', icon: Eye },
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

      {/* TAB 1: OVERVIEW & TYPE */}
      {(tab === 'overview' || isNew) && (
        <form onSubmit={handleSaveOrCreate} className="admin-card" style={{ padding: 22, maxWidth: 880 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label className="admin-label">Project Title *</label>
              <input
                className="admin-input"
                value={project.title}
                onChange={(e) => {
                  updateField('title', e.target.value);
                  if (isNew) updateField('slug', toCourseSlug(e.target.value));
                }}
                required
              />
            </div>
            <div>
              <label className="admin-label">Slug *</label>
              <input
                className="admin-input"
                value={project.slug}
                onChange={(e) => updateField('slug', toCourseSlug(e.target.value))}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 160px', gap: 12, marginBottom: 12 }}>
            <div>
              <label className="admin-label">Project Type</label>
              <select
                className="admin-input"
                value={project.project_type}
                onChange={(e) => updateField('project_type', e.target.value)}
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label">Course Association</label>
              <select
                className="admin-input"
                value={project.course_id || ''}
                onChange={(e) => updateField('course_id', e.target.value)}
              >
                <option value="">Standalone Project</option>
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
                value={project.difficulty_level}
                onChange={(e) => updateField('difficulty_level', e.target.value)}
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label className="admin-label">Short Description</label>
            <textarea
              className="admin-input"
              rows={2}
              value={project.short_description || ''}
              onChange={(e) => updateField('short_description', e.target.value)}
            />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="admin-label">Detailed Problem Statement</label>
            <textarea
              className="admin-input"
              rows={4}
              value={project.problem_statement || ''}
              onChange={(e) => updateField('problem_statement', e.target.value)}
            />
          </div>

          <button type="submit" className="admin-btn admin-btn-primary">
            <Save size={14} /> {isNew ? 'Create Draft Project' : 'Save Overview'}
          </button>
        </form>
      )}

      {/* TAB 2: RICH INSTRUCTIONS */}
      {tab === 'instructions' && !isNew && (
        <RichTextBlockEditor
          lessonId={projectId}
          blocks={instructionBlocks}
          onChange={(next) => {
            setInstructionBlocks(next);
            updateField('instructions_rich', serializeBlocksContent(next));
          }}
        />
      )}

      {/* TAB 3: REQUIREMENTS, DELIVERABLES & MILESTONES */}
      {tab === 'deliverables' && !isNew && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Requirements */}
          <div className="admin-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Project Requirements</h3>
            {(project.requirements || []).map((r, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                <input
                  className="admin-input"
                  value={r}
                  onChange={(e) =>
                    updateField(
                      'requirements',
                      project.requirements.map((x, i) => (i === idx ? e.target.value : x))
                    )
                  }
                />
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() =>
                    updateField(
                      'requirements',
                      project.requirements.filter((_, i) => i !== idx)
                    )
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="admin-input"
                value={reqDraft}
                onChange={(e) => setReqDraft(e.target.value)}
                placeholder="Add requirement..."
              />
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  if (!reqDraft.trim()) return;
                  updateField('requirements', [...(project.requirements || []), reqDraft.trim()]);
                  setReqDraft('');
                }}
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>

          {/* Deliverables */}
          <div className="admin-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Project Deliverables</h3>
            {(project.deliverables || []).map((d, idx) => {
              const title = typeof d === 'string' ? d : d.title;
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    marginBottom: 6,
                  }}
                >
                  <div>
                    <strong>{title}</strong>
                    {typeof d === 'object' && d.description && (
                      <div style={{ fontSize: 12, color: '#64748b' }}>{d.description}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="admin-action-btn"
                    style={{ color: '#dc2626' }}
                    onClick={() =>
                      updateField(
                        'deliverables',
                        project.deliverables.filter((_, i) => i !== idx)
                      )
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 140px auto', gap: 8, marginTop: 8 }}>
              <input
                className="admin-input"
                value={delivDraft.title}
                onChange={(e) => setDelivDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Deliverable title"
              />
              <input
                className="admin-input"
                value={delivDraft.description}
                onChange={(e) => setDelivDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Description"
              />
              <select
                className="admin-input"
                value={delivDraft.type}
                onChange={(e) => setDelivDraft((p) => ({ ...p, type: e.target.value }))}
              >
                <option value="file_or_link">File / Link</option>
                <option value="written">Written</option>
                <option value="url">External URL</option>
              </select>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  if (!delivDraft.title.trim()) return;
                  updateField('deliverables', [...(project.deliverables || []), delivDraft]);
                  setDelivDraft({ title: '', description: '', required: true, type: 'file_or_link' });
                }}
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>

          {/* Milestones */}
          <div className="admin-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Optional Milestones</h3>
            {(project.milestones || []).map((m, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  marginBottom: 6,
                }}
              >
                <div>
                  <strong>
                    {idx + 1}. {m.title}
                  </strong>
                  {m.description && <div style={{ fontSize: 12, color: '#64748b' }}>{m.description}</div>}
                </div>
                <button
                  type="button"
                  className="admin-action-btn"
                  style={{ color: '#dc2626' }}
                  onClick={() =>
                    updateField(
                      'milestones',
                      project.milestones.filter((_, i) => i !== idx)
                    )
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, marginTop: 8 }}>
              <input
                className="admin-input"
                value={msDraft.title}
                onChange={(e) => setMsDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Milestone title (e.g. Initial Design)"
              />
              <input
                className="admin-input"
                value={msDraft.description}
                onChange={(e) => setMsDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Description"
              />
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  if (!msDraft.title.trim()) return;
                  updateField('milestones', [
                    ...(project.milestones || []),
                    { ...msDraft, id: `ms-${Date.now()}` },
                  ]);
                  setMsDraft({ title: '', description: '', required: false });
                }}
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SUBMISSION RULES & RUBRIC */}
      {tab === 'rubric' && !isNew && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="admin-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Submission & Certification Rules</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, marginBottom: 12 }}>
              <div>
                <label className="admin-label">Max Attempts</label>
                <input
                  className="admin-input"
                  type="number"
                  min="1"
                  value={project.max_attempts ?? 3}
                  onChange={(e) => updateField('max_attempts', e.target.value)}
                />
              </div>
              <div>
                <label className="admin-label">Passing Score (%)</label>
                <input
                  className="admin-input"
                  type="number"
                  min="0"
                  max="100"
                  value={project.evaluation_config?.passing_score ?? 60}
                  onChange={(e) =>
                    updateField('evaluation_config', {
                      ...(project.evaluation_config || {}),
                      passing_score: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div>
                <label className="admin-label">Deadline (Optional)</label>
                <input
                  className="admin-input"
                  type="datetime-local"
                  value={project.deadline ? project.deadline.slice(0, 16) : ''}
                  onChange={(e) =>
                    updateField('deadline', e.target.value ? new Date(e.target.value).toISOString() : null)
                  }
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={Boolean(project.is_mandatory_for_certificate)}
                  onChange={(e) => updateField('is_mandatory_for_certificate', e.target.checked)}
                />
                <span>Mandatory for Course Certificate</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={Boolean(project.submission_config?.require_file)}
                  onChange={(e) =>
                    updateField('submission_config', {
                      ...(project.submission_config || {}),
                      require_file: e.target.checked,
                    })
                  }
                />
                <span>Require File Upload</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={Boolean(project.submission_config?.require_github)}
                  onChange={(e) =>
                    updateField('submission_config', {
                      ...(project.submission_config || {}),
                      require_github: e.target.checked,
                    })
                  }
                />
                <span>Require GitHub URL</span>
              </label>
            </div>
          </div>

          <div className="admin-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Evaluation Rubric</h3>
              <strong style={{ color: '#046848' }}>Total Marks: {totalRubricScore}</strong>
            </div>
            {rubric.map((r) => (
              <div
                key={r.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  marginBottom: 8,
                }}
              >
                <div>
                  <strong>{r.criterion_name}</strong> ({r.max_score} marks · {r.weight_percent || 0}% weight)
                  {r.description && <div style={{ fontSize: 12, color: '#64748b' }}>{r.description}</div>}
                </div>
                <button
                  type="button"
                  className="admin-action-btn"
                  style={{ color: '#dc2626' }}
                  onClick={async () => {
                    await courseProjectService.deleteRubricCriterion(r.id);
                    setRubric((p) => p.filter((x) => x.id !== r.id));
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 90px 90px auto', gap: 8, marginTop: 10 }}>
              <input
                className="admin-input"
                value={newCrit.criterion_name}
                onChange={(e) => setNewCrit((p) => ({ ...p, criterion_name: e.target.value }))}
                placeholder="Criterion name"
              />
              <input
                className="admin-input"
                value={newCrit.description}
                onChange={(e) => setNewCrit((p) => ({ ...p, description: e.target.value }))}
                placeholder="Description"
              />
              <input
                className="admin-input"
                type="number"
                min="1"
                value={newCrit.max_score}
                onChange={(e) => setNewCrit((p) => ({ ...p, max_score: e.target.value }))}
                placeholder="Max"
              />
              <input
                className="admin-input"
                type="number"
                min="0"
                max="100"
                value={newCrit.weight_percent}
                onChange={(e) => setNewCrit((p) => ({ ...p, weight_percent: e.target.value }))}
                placeholder="%"
              />
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={async () => {
                  if (!newCrit.criterion_name.trim()) return;
                  const { data } = await courseProjectService.saveRubricCriterion({
                    project_id: projectId,
                    criterion_name: newCrit.criterion_name.trim(),
                    description: newCrit.description.trim(),
                    max_score: Number(newCrit.max_score || 20),
                    weight_percent: Number(newCrit.weight_percent || 0),
                    display_order: rubric.length + 1,
                  });
                  if (data) {
                    setRubric((p) => [...p, data]);
                    setNewCrit({ criterion_name: '', description: '', max_score: 20, weight_percent: 25 });
                  }
                }}
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: STUDENT PREVIEW */}
      {tab === 'preview' && !isNew && (
        <ProjectDetailPage
          isPreview={true}
          previewData={{ project, rubric, submission: null, history: [] }}
        />
      )}
    </div>
  );
}
