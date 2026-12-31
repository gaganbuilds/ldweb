import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  Loader2,
  Save,
  Send,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { phase4Service } from '../../services/phase4Service';
import { getAppUrl } from '../../utils/platformUrls';
import LessonContentRenderer from '../../components/LessonContentRenderer';

export default function ProjectDetailPage({ isPreview = false, previewData = null }) {
  const { projectSlug } = useParams();
  const { user } = useAuth();

  const [detail, setDetail] = useState(previewData);
  const [loading, setLoading] = useState(!isPreview);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [fields, setFields] = useState({
    github_url: '',
    demo_url: '',
    project_description: '',
    implementation_explanation: '',
    challenges_faced: '',
    additional_comments: '',
    file_paths: [],
  });

  const load = async () => {
    if (isPreview && previewData) {
      setDetail(previewData);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await phase4Service.getProjectDetailBySlug(projectSlug, user?.id);
    if (data) {
      setDetail(data);
      if (data.submission) {
        setFields({
          github_url: data.submission.github_url || '',
          demo_url: data.submission.demo_url || '',
          project_description: data.submission.project_description || '',
          implementation_explanation: data.submission.implementation_explanation || '',
          challenges_faced: data.submission.challenges_faced || '',
          additional_comments: data.submission.additional_comments || '',
          file_paths: Array.isArray(data.submission.file_paths) ? data.submission.file_paths : [],
        });
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [projectSlug, user?.id]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id || !detail?.project) return;
    setUploading(true);
    setError('');
    const { fileMeta, error: upErr } = await phase4Service.uploadProjectFile(
      user.id,
      detail.project.id,
      file
    );
    setUploading(false);
    if (upErr) {
      setError(upErr.message || 'File upload failed.');
      return;
    }
    setFields((prev) => ({
      ...prev,
      file_paths: [...prev.file_paths, fileMeta],
    }));
  };

  const handleSaveOrSubmit = async (submitNow) => {
    if (isPreview) {
      setError('Preview Mode: Submissions are disabled in admin preview.');
      return;
    }
    setError('');
    setMessage('');
    const cfg = detail?.project?.submission_config || {};

    if (submitNow) {
      if (cfg.require_github && !fields.github_url.trim()) {
        setError('GitHub repository URL is required for this project.');
        return;
      }
      if (fields.github_url.trim() && !/^https?:\/\//i.test(fields.github_url.trim())) {
        setError('Please enter a valid GitHub URL starting with http:// or https://.');
        return;
      }
      if (cfg.require_demo && !fields.demo_url.trim()) {
        setError('Live demo URL is required for this project.');
        return;
      }
      if (fields.demo_url.trim() && !/^https?:\/\//i.test(fields.demo_url.trim())) {
        setError('Please enter a valid Demo URL starting with http:// or https://.');
        return;
      }
      if (cfg.require_file && fields.file_paths.length === 0) {
        setError('Please upload at least one project file.');
        return;
      }
      if (cfg.require_explanation !== false && !fields.implementation_explanation.trim()) {
        setError('Please provide an implementation explanation.');
        return;
      }
    }

    setSaving(true);
    const { error: saveErr } = await phase4Service.saveProjectSubmission({
      project: detail.project,
      userId: user.id,
      existingSubmission: detail.submission,
      fields,
      submitNow,
    });
    setSaving(false);

    if (saveErr) {
      setError(saveErr.message || 'Could not save submission.');
      return;
    }

    setMessage(submitNow ? 'Project submitted for evaluation!' : 'Draft saved.');
    await load();
  };

  if (loading) {
    return (
      <div className="ld-card" style={{ textAlign: 'center', padding: 48 }}>
        <Loader2 size={24} className="admin-spinner" />
      </div>
    );
  }

  if (!detail?.project) {
    return (
      <div className="ld-card ld-empty-state">
        <FolderKanban size={30} color="#046848" />
        <h4>Project not found</h4>
        <Link to={getAppUrl('/projects')} className="ld-primary-btn" style={{ width: 'auto', textDecoration: 'none' }}>
          Back to Projects
        </Link>
      </div>
    );
  }

  const { project, rubric, submission, scores, history } = detail;
  const canEdit = !submission || ['draft', 'needs_revision'].includes(submission.status);
  const requirements = Array.isArray(project.requirements) ? project.requirements : [];
  const deliverables = Array.isArray(project.deliverables) ? project.deliverables : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <Link to={getAppUrl('/projects')} className="ld-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <ArrowLeft size={14} /> Back to Projects
        </Link>
      </div>

      {/* Header */}
      <section className="ld-card" style={{ background: 'linear-gradient(145deg, #004e35 0%, #00291b 100%)', color: '#fff' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#d5ee69', textTransform: 'uppercase' }}>
          {project.course?.title || 'Practical Project'} · {project.difficulty_level}
        </span>
        <h1 style={{ margin: '8px 0 8px', fontSize: 26, color: '#fff' }}>{project.title}</h1>
        <p style={{ margin: 0, fontSize: 14, color: '#d0e7dc' }}>{project.short_description}</p>
      </section>

      <div className="ld-dash-grid">
        {/* Left: Brief + Submission Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section className="ld-card">
            <h3 style={{ margin: '0 0 10px' }}>Problem Statement</h3>
            <p style={{ margin: '0 0 14px', fontSize: 14, lineHeight: 1.6, color: '#374151', whiteSpace: 'pre-wrap' }}>
              {project.problem_statement || project.instructions}
            </p>

            {project.instructions_rich && (
              <div style={{ marginTop: 12 }}>
                <LessonContentRenderer
                  lesson={{ lesson_type: 'reading', rich_content: project.instructions_rich }}
                  isPreview={false}
                />
              </div>
            )}

            {requirements.length > 0 && (
              <>
                <h4 style={{ margin: '14px 0 8px', fontSize: 14 }}>Requirements</h4>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: '#374151' }}>
                  {requirements.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </>
            )}

            {deliverables.length > 0 && (
              <>
                <h4 style={{ margin: '14px 0 8px', fontSize: 14 }}>Expected Deliverables</h4>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: '#374151' }}>
                  {deliverables.map((d, i) => (
                    <li key={i}>
                      <strong>{typeof d === 'string' ? d : d.title}</strong>
                      {typeof d === 'object' && d.description ? ` — ${d.description}` : ''}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {Array.isArray(project.milestones) && project.milestones.length > 0 && (
              <>
                <h4 style={{ margin: '14px 0 8px', fontSize: 14 }}>Project Milestones</h4>
                <ol style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: '#374151' }}>
                  {project.milestones.map((m, i) => (
                    <li key={m.id || i}>
                      <strong>{m.title}</strong>
                      {m.description ? ` — ${m.description}` : ''}
                    </li>
                  ))}
                </ol>
              </>
            )}

            {project.reference_url && (
              <div style={{ marginTop: 14 }}>
                <a href={project.reference_url} target="_blank" rel="noopener noreferrer" className="ld-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13 }}>
                  Reference Material <ExternalLink size={13} />
                </a>
              </div>
            )}
          </section>

          {/* Evaluation Feedback Banner */}
          {submission && submission.status !== 'draft' && (
            <section className="ld-card" style={{ borderColor: submission.status === 'approved' ? '#86efac' : submission.status === 'needs_revision' ? '#fcd34d' : '#bfdbfe' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 15, textTransform: 'capitalize' }}>
                  Status: {submission.status.replace('_', ' ')} (v{submission.version})
                </strong>
                {submission.overall_score !== null && submission.overall_score !== undefined && (
                  <strong style={{ color: '#046848', fontSize: 15 }}>
                    Score: {submission.overall_score} / {submission.max_possible_score}
                  </strong>
                )}
              </div>
              {submission.student_feedback && (
                <p style={{ margin: '6px 0 0', fontSize: 14, color: '#374151' }}>
                  <strong>Reviewer Feedback:</strong> {submission.student_feedback}
                </p>
              )}

              {scores.length > 0 && (
                <div style={{ marginTop: 12, borderTop: '1px solid var(--ld-border)', paddingTop: 10 }}>
                  {scores.map((s) => (
                    <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                      <span>{s.criterion_name}</span>
                      <strong>{s.awarded_score} / {s.max_score}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Submission Form */}
          <section className="ld-card">
            <h3 style={{ margin: '0 0 14px' }}>
              {submission?.status === 'needs_revision' ? 'Resubmit Project (New Version)' : 'Project Submission'}
            </h3>

            {error && <div className="ld-alert error">{error}</div>}
            {message && <div className="ld-alert success">{message}</div>}

            <div className="ld-two-col-grid">
              <div className="ld-form-group">
                <label>GitHub Repository URL</label>
                <input
                  className="ld-input"
                  placeholder="https://github.com/username/repo"
                  value={fields.github_url}
                  disabled={!canEdit}
                  onChange={(e) => setFields((p) => ({ ...p, github_url: e.target.value }))}
                />
              </div>
              <div className="ld-form-group">
                <label>Live Demo / Deployment URL</label>
                <input
                  className="ld-input"
                  placeholder="https://..."
                  value={fields.demo_url}
                  disabled={!canEdit}
                  onChange={(e) => setFields((p) => ({ ...p, demo_url: e.target.value }))}
                />
              </div>
            </div>

            <div className="ld-form-group">
              <label>Project Summary</label>
              <textarea
                rows={2}
                className="ld-input"
                value={fields.project_description}
                disabled={!canEdit}
                onChange={(e) => setFields((p) => ({ ...p, project_description: e.target.value }))}
              />
            </div>

            <div className="ld-form-group">
              <label>Implementation Explanation</label>
              <textarea
                rows={4}
                className="ld-input"
                placeholder="Explain your architecture, approach, and key decisions..."
                value={fields.implementation_explanation}
                disabled={!canEdit}
                onChange={(e) => setFields((p) => ({ ...p, implementation_explanation: e.target.value }))}
              />
            </div>

            <div className="ld-form-group">
              <label>Challenges Faced & Additional Comments</label>
              <textarea
                rows={2}
                className="ld-input"
                value={fields.challenges_faced}
                disabled={!canEdit}
                onChange={(e) => setFields((p) => ({ ...p, challenges_faced: e.target.value }))}
              />
            </div>

            <div className="ld-form-group">
              <label>Project Files (ZIP, PDF, Code, Notebook — max 25 MB)</label>
              {fields.file_paths.map((f, idx) => (
                <div key={idx} style={{ fontSize: 13, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={14} color="#046848" /> {f.name}
                </div>
              ))}
              {canEdit && (
                <label className="ld-secondary-btn" style={{ cursor: 'pointer', marginTop: 6 }}>
                  <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload File'}
                  <input type="file" onChange={handleFileUpload} style={{ display: 'none' }} />
                </label>
              )}
            </div>

            {canEdit && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                <button
                  type="button"
                  className="ld-secondary-btn"
                  disabled={saving}
                  onClick={() => handleSaveOrSubmit(false)}
                >
                  <Save size={14} /> Save Draft
                </button>
                <button
                  type="button"
                  className="ld-primary-btn"
                  style={{ width: 'auto' }}
                  disabled={saving}
                  onClick={() => handleSaveOrSubmit(true)}
                >
                  <Send size={14} /> {saving ? 'Submitting...' : 'Submit for Review'}
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right: Rubric & History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {rubric.length > 0 && (
            <section className="ld-card">
              <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Evaluation Rubric</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {rubric.map((c) => (
                  <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, paddingBottom: 6, borderBottom: '1px solid #f1f5f3' }}>
                    <span>{c.criterion_name}</span>
                    <strong>{c.max_score} pts</strong>
                  </div>
                ))}
              </div>
            </section>
          )}

          {history.length > 0 && (
            <section className="ld-card">
              <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Submission History</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {history.map((h) => (
                  <div key={h.id} style={{ fontSize: 12, padding: 8, background: '#f8faf9', borderRadius: 8 }}>
                    <strong>v{h.version} · {h.status.replace('_', ' ')}</strong>
                    <div style={{ color: '#5b6b63' }}>{new Date(h.created_at).toLocaleString()}</div>
                    {h.feedback && <div style={{ marginTop: 4 }}>{h.feedback}</div>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
