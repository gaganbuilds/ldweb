import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, FolderKanban, Loader2 } from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { phase4Service } from '../../services/phase4Service';
import { getAppUrl } from '../../utils/platformUrls';

const SUB_STATUS = {
  draft: { label: 'Draft Saved', bg: '#f1f5f9', color: '#475569' },
  submitted: { label: 'Submitted', bg: '#dbeafe', color: '#1d4ed8' },
  under_review: { label: 'Under Review', bg: '#e0f2fe', color: '#0369a1' },
  needs_revision: { label: 'Needs Revision', bg: '#fef3c7', color: '#b45309' },
  approved: { label: 'Approved', bg: '#dcfce7', color: '#15803d' },
  rejected: { label: 'Rejected', bg: '#fee2e2', color: '#b91c1c' },
};

export default function StudentProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    phase4Service.getStudentProjects(user?.id).then(({ data }) => {
      setProjects(data || []);
      setLoading(false);
    });
  }, [user?.id]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Practical Projects & Assignments</h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--ld-muted)' }}>
          Apply your skills on real-world assignments, submit your work, and receive rubric-based
          feedback.
        </p>
      </div>

      {loading ? (
        <div className="ld-card" style={{ textAlign: 'center', padding: 36 }}>
          <Loader2 size={22} className="admin-spinner" />
        </div>
      ) : projects.length === 0 ? (
        <div className="ld-card ld-empty-state">
          <FolderKanban size={30} color="#046848" />
          <h4>No projects available yet</h4>
          <p>
            Enroll in a course with practical assignments or check back when new projects are
            published.
          </p>
          <Link to={getAppUrl('/courses')} className="ld-primary-btn" style={{ width: 'auto', textDecoration: 'none' }}>
            Explore Courses
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 16,
          }}
        >
          {projects.map((proj) => {
            const sub = proj.submission;
            const st = sub ? SUB_STATUS[sub.status] || SUB_STATUS.draft : null;
            return (
              <article
                key={proj.id}
                className="ld-card"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: '#e6f4ee',
                        color: '#046848',
                        textTransform: 'capitalize',
                      }}
                    >
                      {proj.project_type.replace('_', ' ')}
                    </span>
                    {st ? (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: st.bg,
                          color: st.color,
                        }}
                      >
                        {st.label}
                      </span>
                    ) : (
                      <span style={{ fontSize: 11, color: '#6b7b73', fontWeight: 600 }}>
                        Not Started
                      </span>
                    )}
                  </div>

                  <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>{proj.title}</h3>
                  {proj.course?.title && (
                    <div style={{ fontSize: 12, color: '#046848', fontWeight: 600, marginBottom: 8 }}>
                      {proj.course.title}
                    </div>
                  )}
                  <p style={{ margin: 0, fontSize: 13, color: '#5b6b63', lineHeight: 1.5 }}>
                    {proj.short_description}
                  </p>
                </div>

                <div style={{ borderTop: '1px solid #f1f5f3', paddingTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#5b6b63' }}>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <span>{proj.difficulty_level}</span>
                    {proj.estimated_hours && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} /> {proj.estimated_hours}
                      </span>
                    )}
                    {proj.deadline && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={12} /> {new Date(proj.deadline).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <Link
                    to={getAppUrl(`/projects/${proj.slug}`)}
                    className="ld-link"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    Open <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
