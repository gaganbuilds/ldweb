import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Archive,
  Copy,
  Edit3,
  Eye,
  Loader2,
  Plus,
  RefreshCcw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  courseProjectService,
  PROJECT_TYPES,
} from '../../../services/courseProjectService';
import { courseMarketplaceService } from '../../../services/courseMarketplaceService';
import '../../styles/admin.css';

export default function AdminProjectList({ embedded = false, fixedCourseId = '' }) {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState({
    totalProjects: 0,
    published: 0,
    drafts: 0,
    archived: 0,
    totalSubmissions: 0,
    pending: 0,
    underReview: 0,
    approved: 0,
    needsRevision: 0,
  });

  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState(fixedCourseId);
  const [status, setStatus] = useState('');
  const [projectType, setProjectType] = useState('');
  const [sortBy, setSortBy] = useState('updated');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const reload = () => setRefreshTick((t) => t + 1);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const [dashRes, courseRes] = await Promise.all([
        courseProjectService.getProjectDashboardData({
          search,
          courseId: fixedCourseId || courseId,
          status,
          projectType,
          sortBy,
        }),
        courseMarketplaceService.adminGetCourses(),
      ]);
      if (!active) return;
      if (dashRes.error) {
        setError(dashRes.error.message || 'Could not load projects.');
      } else {
        setError('');
        setProjects(dashRes.projects);
        setStats(dashRes.stats);
      }
      setCourses(courseRes.data || []);
      setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [search, courseId, fixedCourseId, status, projectType, sortBy, refreshTick]);

  return (
    <div className={embedded ? '' : 'admin-page'}>
      <div className="admin-page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="admin-page-title" style={{ fontSize: embedded ? 20 : undefined }}>
            Projects & Assignments
          </h1>
          <p className="admin-page-subtitle">
            Author real-world projects, deliverables, milestones, and rubrics linked to courses & certification
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link
            to={`/admin/projects/new${fixedCourseId ? `?courseId=${fixedCourseId}` : ''}`}
            className="admin-btn admin-btn-primary"
            style={{ textDecoration: 'none' }}
          >
            <Plus size={15} /> Create Project
          </Link>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={reload}>
            <RefreshCcw size={15} />
          </button>
        </div>
      </div>

      {/* Real DB-Derived Statistics */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: 10,
          marginBottom: 16,
        }}
      >
        {[
          { label: 'Total Projects', val: stats.totalProjects },
          { label: 'Published', val: stats.published },
          { label: 'Drafts', val: stats.drafts },
          { label: 'Archived', val: stats.archived },
          { label: 'Submissions', val: stats.totalSubmissions },
          { label: 'Pending Review', val: stats.pending + stats.underReview },
          { label: 'Approved', val: stats.approved },
          { label: 'Needs Revision', val: stats.needsRevision },
        ].map((k) => (
          <div key={k.label} className="admin-card" style={{ padding: '12px 14px' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>{k.label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#05192d', marginTop: 2 }}>
              {loading ? '—' : k.val}
            </div>
          </div>
        ))}
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 14 }}>{error}</div>}
      {msg && <div className="admin-alert success" style={{ marginBottom: 14 }}>{msg}</div>}

      <div className="admin-card">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
            <input
              className="admin-input"
              style={{ paddingLeft: 30 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
            />
          </div>

          {!fixedCourseId && (
            <select
              className="admin-input"
              style={{ width: 170 }}
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}

          <select
            className="admin-input"
            style={{ width: 170 }}
            value={projectType}
            onChange={(e) => setProjectType(e.target.value)}
          >
            <option value="">All Types</option>
            {PROJECT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            className="admin-input"
            style={{ width: 130 }}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          <select
            className="admin-input"
            style={{ width: 150 }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="updated">Sort: Updated</option>
            <option value="name">Sort: Name</option>
            <option value="submissions">Sort: Submissions</option>
            <option value="created">Sort: Created</option>
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Type</th>
                <th>Course</th>
                <th>Submissions</th>
                <th>Cert. Mandatory</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 30 }}>
                    <Loader2 className="spinner" size={18} /> Loading projects...
                  </td>
                </tr>
              ) : projects.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>
                    No projects found.
                  </td>
                </tr>
              ) : (
                projects.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong
                        style={{ cursor: 'pointer', color: '#05192d' }}
                        onClick={() => navigate(`/admin/projects/${p.id}/edit`)}
                      >
                        {p.title}
                      </strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>/{p.slug}</div>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>
                      {(p.project_type || 'guided').replace('_', ' ')}
                    </td>
                    <td>{p.course?.title || 'Standalone'}</td>
                    <td>{p.submission_count}</td>
                    <td>{p.is_mandatory_for_certificate ? 'Yes' : 'No'}</td>
                    <td>
                      <button
                        type="button"
                        onClick={async () => {
                          const next =
                            p.publication_status === 'published' ? 'draft' : 'published';
                          await courseProjectService.setProjectStatus(p.id, next);
                          reload();
                        }}
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 11,
                          fontWeight: 700,
                          background: p.publication_status === 'published' ? '#dcfce7' : '#f1f5f9',
                          color: p.publication_status === 'published' ? '#15803d' : '#475569',
                          textTransform: 'capitalize',
                        }}
                      >
                        {p.publication_status}
                      </button>
                    </td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => navigate(`/admin/projects/${p.id}/edit`)}
                        title="Edit project"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => navigate(`/admin/projects/${p.id}/edit?tab=preview`)}
                        title="Preview"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={async () => {
                          const { data, error: dupErr } =
                            await courseProjectService.duplicateProject(p.id);
                          if (dupErr) setError(dupErr.message);
                          else if (data) {
                            setMsg(`Duplicated "${p.title}" as "${data.title}".`);
                            reload();
                          }
                        }}
                        title="Duplicate"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={async () => {
                          const next =
                            p.publication_status === 'archived' ? 'draft' : 'archived';
                          await courseProjectService.setProjectStatus(p.id, next);
                          reload();
                        }}
                        title={p.publication_status === 'archived' ? 'Restore' : 'Archive'}
                      >
                        {p.publication_status === 'archived' ? (
                          <RotateCcw size={14} />
                        ) : (
                          <Archive size={14} />
                        )}
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn"
                        style={{ color: '#dc2626' }}
                        onClick={async () => {
                          if (!window.confirm(`Delete "${p.title}"?`)) return;
                          const { error: delErr } =
                            await courseProjectService.safeDeleteProject(p.id);
                          if (delErr) setError(delErr.message);
                          else reload();
                        }}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
