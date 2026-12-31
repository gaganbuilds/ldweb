import { useEffect, useState } from 'react';
import { ExternalLink, Eye, Loader2, RefreshCcw, X } from 'lucide-react';
import { phase4Service } from '../../../services/phase4Service';
import { courseProjectService } from '../../../services/courseProjectService';
import '../../styles/admin.css';

export default function AdminProjectSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [rubricScores, setRubricScores] = useState([]);
  const [decision, setDecision] = useState('approved');
  const [studentFeedback, setStudentFeedback] = useState('');
  const [privateNotes, setPrivateNotes] = useState('');
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [evalError, setEvalError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await phase4Service.adminGetProjectSubmissions({ status: statusFilter });
    setSubmissions(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const openReview = async (sub) => {
    setActive(sub);
    setDecision(sub.status === 'submitted' ? 'approved' : sub.status);
    setStudentFeedback(sub.student_feedback || '');
    setPrivateNotes(sub.private_reviewer_notes || '');
    setStrengths(sub.structured_feedback?.strengths || '');
    setImprovements(sub.structured_feedback?.improvements || '');
    setNextSteps(sub.structured_feedback?.next_steps || '');
    setEvalError('');

    const { rubric } = await phase4Service.adminGetProjectDetail(sub.project_id);
    setRubricScores(
      (rubric || []).map((r) => ({
        criterion_id: r.id,
        criterion_name: r.criterion_name,
        max_score: r.max_score,
        awarded_score: r.max_score,
        comments: '',
      }))
    );
  };

  const handleEvaluate = async (e) => {
    e.preventDefault();
    if (!active) return;
    setEvalError('');
    if ((decision === 'needs_revision' || decision === 'rejected') && !studentFeedback.trim()) {
      setEvalError('Please provide clear feedback explaining the revision or rejection reason.');
      return;
    }
    setSaving(true);
    const { error } = await courseProjectService.evaluateSubmission({
      submissionId: active.id,
      decision,
      scores: rubricScores,
      studentFeedback,
      privateNotes,
      structuredFeedback: {
        strengths: strengths.trim(),
        improvements: improvements.trim(),
        next_steps: nextSteps.trim(),
      },
    });
    setSaving(false);
    if (error) {
      setEvalError(error.message || 'Could not save evaluation.');
      return;
    }
    setActive(null);
    load();
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Project Submissions & Grading</h1>
          <p className="admin-page-subtitle">
            Review student projects, grade rubrics, request revisions, and approve for certification
          </p>
        </div>
        <button className="admin-btn admin-btn-secondary" onClick={load}>
          <RefreshCcw size={15} />
        </button>
      </div>

      <div className="admin-card">
        <div style={{ marginBottom: 14 }}>
          <select className="admin-input" style={{ width: 200 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="needs_revision">Needs Revision</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Project</th>
              <th>Version</th>
              <th>Score</th>
              <th>Status</th>
              <th>Submitted</th>
              <th>Review</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32 }}><Loader2 className="spinner" size={18} /></td></tr>
            ) : submissions.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#6b7280' }}>No project submissions found.</td></tr>
            ) : (
              submissions.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.student?.full_name || 'Student'}</strong>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>{s.student?.email || s.user_id}</div>
                  </td>
                  <td>{s.project?.title || 'Project'}</td>
                  <td>v{s.version}</td>
                  <td>{s.overall_score !== null ? `${s.overall_score}/${s.max_possible_score}` : '—'}</td>
                  <td style={{ textTransform: 'capitalize' }}>{s.status.replace('_', ' ')}</td>
                  <td>{s.submitted_at ? new Date(s.submitted_at).toLocaleDateString() : '—'}</td>
                  <td>
                    <button className="admin-action-btn" onClick={() => openReview(s)}>
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {active && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 2000, display: 'flex', justifyContent: 'flex-end' }}>
          <aside style={{ width: 'min(680px, 100%)', background: '#f8fafc', height: '100%', overflowY: 'auto', padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0 }}>Evaluate Submission · {active.project?.title}</h2>
              <button className="admin-icon-btn" onClick={() => setActive(null)}><X size={20} /></button>
            </div>

            <div className="admin-card" style={{ marginBottom: 14, fontSize: 13 }}>
              {active.github_url && (
                <div style={{ marginBottom: 6 }}>
                  <strong>GitHub:</strong>{' '}
                  <a href={active.github_url} target="_blank" rel="noopener noreferrer">
                    {active.github_url} <ExternalLink size={12} />
                  </a>
                </div>
              )}
              {active.demo_url && (
                <div style={{ marginBottom: 6 }}>
                  <strong>Demo:</strong>{' '}
                  <a href={active.demo_url} target="_blank" rel="noopener noreferrer">
                    {active.demo_url} <ExternalLink size={12} />
                  </a>
                </div>
              )}
              <div style={{ marginTop: 8 }}>
                <strong>Implementation Explanation:</strong>
                <p style={{ margin: '4px 0', whiteSpace: 'pre-wrap' }}>{active.implementation_explanation}</p>
              </div>
              {Array.isArray(active.file_paths) && active.file_paths.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <strong>Files:</strong>
                  {active.file_paths.map((f, i) => (
                    <button
                      key={i}
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      style={{ marginLeft: 8, padding: '4px 10px', fontSize: 12 }}
                      onClick={async () => {
                        const { url } = await phase4Service.getSignedProjectFileUrl(f.path);
                        if (url) window.open(url, '_blank', 'noopener,noreferrer');
                      }}
                    >
                      Download {f.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleEvaluate} className="admin-card">
              <h3 style={{ marginTop: 0 }}>Rubric & Decision</h3>
              {evalError && <div className="admin-alert error" style={{ marginBottom: 10 }}>{evalError}</div>}
              {rubricScores.map((r, idx) => (
                <div key={r.criterion_id} style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: 13 }}>{r.criterion_name} (max {r.max_score})</span>
                  <input
                    type="number"
                    min={0}
                    max={r.max_score}
                    className="admin-input"
                    value={r.awarded_score}
                    onChange={(e) =>
                      setRubricScores((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, awarded_score: Number(e.target.value) } : x))
                      )
                    }
                  />
                </div>
              ))}

              <div style={{ marginTop: 12 }}>
                <label className="admin-label">Decision</label>
                <select className="admin-input" value={decision} onChange={(e) => setDecision(e.target.value)}>
                  <option value="under_review">Under Review</option>
                  <option value="needs_revision">Needs Revision</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div style={{ marginTop: 10 }}>
                <label className="admin-label">Student Feedback</label>
                <textarea rows={3} className="admin-input" value={studentFeedback} onChange={(e) => setStudentFeedback(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
                <div>
                  <label className="admin-label">Strengths</label>
                  <textarea rows={2} className="admin-input" value={strengths} onChange={(e) => setStrengths(e.target.value)} />
                </div>
                <div>
                  <label className="admin-label">Areas for Improvement</label>
                  <textarea rows={2} className="admin-input" value={improvements} onChange={(e) => setImprovements(e.target.value)} />
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <label className="admin-label">Suggested Next Steps</label>
                <input className="admin-input" value={nextSteps} onChange={(e) => setNextSteps(e.target.value)} />
              </div>
              <div style={{ marginTop: 10 }}>
                <label className="admin-label">Private Reviewer Notes</label>
                <textarea rows={2} className="admin-input" value={privateNotes} onChange={(e) => setPrivateNotes(e.target.value)} />
              </div>
              <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto', marginTop: 14 }} disabled={saving}>
                {saving ? 'Saving...' : 'Submit Evaluation'}
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
