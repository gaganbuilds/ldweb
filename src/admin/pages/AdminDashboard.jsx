import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  ClipboardList,
  FolderGit2,
  Inbox,
  Plus,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabase';
import { AdminPageHeader, AdminStatCard, AdminStatusBadge } from '../components/AdminUI';

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    totalCourses: 0,
    publishedCourses: 0,
    totalStudents: 0,
    totalEnrollments: 0,
    pendingProjects: 0,
    newEnquiries: 0,
    issuedCertificates: 0,
  });
  const [recentSubmissions, setRecentSubmissions] = useState([]);
  const [recentCourses, setRecentCourses] = useState([]);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      const [
        coursesRes,
        profilesRes,
        enrollRes,
        projSubRes,
        formRes,
        certRes,
      ] = await Promise.all([
        supabase.from('courses').select('id, title, slug, publication_status, updated_at').order('updated_at', { ascending: false }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
        supabase.from('student_enrollments').select('id', { count: 'exact', head: true }).neq('status', 'cancelled'),
        supabase.from('project_submissions').select('id', { count: 'exact', head: true }).in('status', ['submitted', 'under_review']),
        supabase.from('form_submissions').select('id, submitter_name, form_category, status, created_at').order('created_at', { ascending: false }).limit(6),
        supabase.from('certificates').select('id', { count: 'exact', head: true }).eq('status', 'issued'),
      ]);

      if (!active) return;
      const courses = coursesRes.data || [];
      const forms = formRes.data || [];

      setMetrics({
        totalCourses: courses.length,
        publishedCourses: courses.filter((c) => c.publication_status === 'published').length,
        totalStudents: profilesRes.count || 0,
        totalEnrollments: enrollRes.count || 0,
        pendingProjects: projSubRes.count || 0,
        newEnquiries: forms.filter((f) => f.status === 'New').length,
        issuedCertificates: certRes.count || 0,
      });
      setRecentCourses(courses.slice(0, 5));
      setRecentSubmissions(forms);
      setLoading(false);
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const displayName = profile?.name || profile?.full_name || 'Admin';

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={`Welcome back, ${displayName}`}
        subtitle="Real-time overview of LearnDepth Academy courses, learners, evaluations, and enquiries."
        actions={
          <>
            <Link to="/admin/courses/new" className="admin-btn admin-btn-primary">
              <Plus size={15} /> New Course
            </Link>
            <Link to="/admin/form-management/submissions" className="admin-btn admin-btn-secondary">
              <Inbox size={15} /> View Enquiries
            </Link>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="admin-dashboard-grid">
        <AdminStatCard
          label="Published Courses"
          value={loading ? '—' : metrics.publishedCourses}
          hint={`${metrics.totalCourses} total in catalog`}
          icon={BookOpen}
        />
        <AdminStatCard
          label="Registered Students"
          value={loading ? '—' : metrics.totalStudents}
          hint={`${metrics.totalEnrollments} active enrollments`}
          icon={Users}
        />
        <AdminStatCard
          label="Pending Project Reviews"
          value={loading ? '—' : metrics.pendingProjects}
          hint="Submitted & awaiting evaluation"
          icon={FolderGit2}
        />
        <AdminStatCard
          label="Certificates Issued"
          value={loading ? '—' : metrics.issuedCertificates}
          hint="Verified course completions"
          icon={Award}
        />
      </div>

      {/* Quick Actions */}
      <div className="admin-card" style={{ padding: '16px 20px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: 12 }}>
          Quick Operations
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/courses" className="admin-btn admin-btn-secondary">
            <BookOpen size={14} /> Manage Courses
          </Link>
          <Link to="/admin/students" className="admin-btn admin-btn-secondary">
            <Users size={14} /> Student Directory
          </Link>
          <Link to="/admin/project-submissions" className="admin-btn admin-btn-secondary">
            <FolderGit2 size={14} /> Grade Project Submissions
          </Link>
          <Link to="/admin/membership-enquiries" className="admin-btn admin-btn-secondary">
            <ClipboardList size={14} /> Membership Enquiries
          </Link>
          <Link to="/admin/course-certificates" className="admin-btn admin-btn-secondary">
            <Award size={14} /> Course Certificates
          </Link>
        </div>
      </div>

      {/* Two-Column Activity Panels */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Recent Courses</h3>
            <Link to="/admin/courses" style={{ fontSize: 12.5, color: '#046848', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
              All Courses <ArrowRight size={13} />
            </Link>
          </div>
          {loading ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>Loading courses...</p>
          ) : recentCourses.length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>No courses created yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentCourses.map((c) => (
                <Link
                  key={c.id}
                  to={`/admin/courses/${c.id}/builder`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    textDecoration: 'none',
                    color: '#0f172a',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{c.title}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>/{c.slug}</div>
                  </div>
                  <AdminStatusBadge status={c.publication_status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Recent Form Submissions</h3>
            <Link to="/admin/form-management/submissions" style={{ fontSize: 12.5, color: '#046848', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
              View All <ArrowRight size={13} />
            </Link>
          </div>
          {loading ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>Loading submissions...</p>
          ) : recentSubmissions.length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>No recent submissions.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentSubmissions.map((s) => (
                <Link
                  key={s.id}
                  to={`/admin/form-management/submissions?id=${s.id}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    textDecoration: 'none',
                    color: '#0f172a',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{s.submitter_name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {s.form_category} · {new Date(s.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <AdminStatusBadge status={s.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
