import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, CheckCheck, ChevronDown, ChevronRight, LogOut, Menu, Search, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { formManagementService } from '../services/formManagementService';
import { getCategoryMeta } from '../data/formRegistry';
import { supabase } from '../services/supabase';

const ROUTE_TITLES = [
  ['/admin/dashboard', 'Dashboard', 'Overview'],
  ['/admin/courses/new', 'Create Course', 'Learning Management'],
  ['/admin/courses', 'Course Catalog', 'Learning Management'],
  ['/admin/resources', 'Resource Library', 'Learning Management'],
  ['/admin/quizzes', 'Quizzes & Assessments', 'Learning Management'],
  ['/admin/assessments', 'Assessments', 'Learning Management'],
  ['/admin/exercises', 'Practical Exercises', 'Learning Management'],
  ['/admin/projects', 'Projects & Assignments', 'Learning Management'],
  ['/admin/project-submissions', 'Project Submissions', 'Learning Management'],
  ['/admin/course-certificates', 'Course Certificates', 'Learning Management'],
  ['/admin/students', 'Student Management', 'Students & Enquiries'],
  ['/admin/form-management/submissions', 'All Submissions', 'Form Management'],
  ['/admin/form-management/university', 'University Enquiries', 'Form Management'],
  ['/admin/form-management/corporate-training', 'Corporate Training', 'Form Management'],
  ['/admin/form-management/hire-with-us', 'Hire With Us', 'Form Management'],
  ['/admin/form-management/partnership', 'Partnership Enquiries', 'Form Management'],
  ['/admin/form-management/other', 'Other Enquiries', 'Form Management'],
  ['/admin/form-management', 'Form Management Overview', 'Form Management'],
  ['/admin/program-enquiries', 'Program Enquiries', 'Lead Management'],
  ['/admin/internship-enquiries', 'Internship Enquiries', 'Lead Management'],
  ['/admin/internship-applications', 'Internship Applications', 'Lead Management'],
  ['/admin/python-bootcamp', 'Python Bootcamp Applications', 'Lead Management'],
  ['/admin/hire-from-us', 'Hire From Us', 'Lead Management'],
  ['/admin/plans', 'Membership Plans', 'Memberships & Plans'],
  ['/admin/membership-enquiries', 'Membership Enquiries', 'Memberships & Plans'],
  ['/admin/jobs', 'Jobs', 'Careers & Hiring'],
  ['/admin/job-categories', 'Job Categories', 'Careers & Hiring'],
  ['/admin/applications', 'Job Applications', 'Careers & Hiring'],
  ['/admin/blogs', 'Blogs', 'CMS & Content'],
  ['/admin/testimonials', 'Testimonials', 'CMS & Content'],
  ['/admin/certificates', 'Legacy Certificates', 'CMS & Content'],
  ['/admin/authors', 'Authors', 'CMS & Content'],
  ['/admin/categories', 'Categories', 'CMS & Content'],
  ['/admin/tags', 'Tags', 'CMS & Content'],
  ['/admin/ads', 'Ad Blocks', 'CMS & Content'],
];

function resolvePageMeta(pathname) {
  if (pathname.includes('/analytics')) return { title: 'Course Analytics', section: 'Learning Management' };
  if (pathname.includes('/builder')) return { title: 'Course Builder', section: 'Learning Management' };
  const match = ROUTE_TITLES.find(([prefix]) => pathname.startsWith(prefix));
  if (match) return { title: match[1], section: match[2] };
  return { title: 'Admin Panel', section: 'LearnDepth Academy' };
}

export default function AdminHeader({ onMenuClick }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);

  const pageMeta = resolvePageMeta(location.pathname);

  const loadNotifications = async () => {
    const res = await formManagementService.getUnreadNotifications(8);
    if (!res.error) {
      setNotifications(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 45000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      const [coursesRes, studentsRes, formsRes] = await Promise.all([
        supabase.from('courses').select('id, title, slug').ilike('title', `%${q}%`).limit(4),
        supabase.from('profiles').select('id, name, email').or(`name.ilike.%${q}%,email.ilike.%${q}%`).limit(4),
        supabase.from('form_submissions').select('id, submitter_name, form_category').ilike('submitter_name', `%${q}%`).limit(4),
      ]);
      setSearchResults({
        courses: coursesRes.data || [],
        students: studentsRes.data || [],
        submissions: formsRes.data || [],
      });
      setSearching(false);
    }, 260);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleOpenNotification = async (item) => {
    setNotifOpen(false);
    await formManagementService.markAsRead(item.id);
    loadNotifications();
    navigate(`/admin/form-management/submissions?id=${item.id}`);
  };

  const handleMarkAllRead = async () => {
    await formManagementService.markAllAsRead();
    loadNotifications();
  };

  const displayName = profile?.name || profile?.full_name || 'Admin';

  return (
    <header className="admin-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
        <button className="admin-mobile-toggle" onClick={onMenuClick} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div className="admin-header-title" style={{ minWidth: 0 }}>
          <div className="admin-header-breadcrumb">
            <span>{pageMeta.section}</span>
            <ChevronRight size={12} />
            <span>{pageMeta.title}</span>
          </div>
          <h1>{pageMeta.title}</h1>
        </div>
      </div>

      <div className="admin-header-right">
        {/* Global Live Search */}
        <div className="admin-global-search-wrap">
          <Search
            size={15}
            style={{ position: 'absolute', left: 11, top: 10.5, color: '#64748b', pointerEvents: 'none' }}
          />
          <input
            type="search"
            className="admin-global-search-input"
            placeholder="Search courses, students, enquiries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchResults && (
            <div className="admin-dropdown-menu" style={{ width: 320, left: 0, right: 'auto', padding: 10 }}>
              {searching ? (
                <div style={{ fontSize: 12, color: '#64748b', padding: 6 }}>Searching...</div>
              ) : searchResults.courses.length === 0 &&
                searchResults.students.length === 0 &&
                searchResults.submissions.length === 0 ? (
                <div style={{ fontSize: 12, color: '#64748b', padding: 6 }}>No matching records found.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
                  {searchResults.courses.map((c) => (
                    <Link
                      key={c.id}
                      to={`/admin/courses/${c.id}/builder`}
                      className="admin-dropdown-item"
                      onClick={() => setSearchQuery('')}
                    >
                      <BookOpen size={13} color="#046848" />
                      <span>Course: {c.title}</span>
                    </Link>
                  ))}
                  {searchResults.students.map((s) => (
                    <Link
                      key={s.id}
                      to="/admin/students"
                      className="admin-dropdown-item"
                      onClick={() => setSearchQuery('')}
                    >
                      <User size={13} color="#046848" />
                      <span>{s.name || s.email}</span>
                    </Link>
                  ))}
                  {searchResults.submissions.map((f) => (
                    <Link
                      key={f.id}
                      to={`/admin/form-management/submissions?id=${f.id}`}
                      className="admin-dropdown-item"
                      onClick={() => setSearchQuery('')}
                    >
                      <Bell size={13} color="#046848" />
                      <span>Enquiry: {f.submitter_name}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="admin-icon-btn"
            aria-label="Enquiry notifications"
            onClick={() => {
              setNotifOpen((v) => !v);
              setDropdownOpen(false);
            }}
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -5,
                  right: -5,
                  background: '#046848',
                  color: '#d5ee69',
                  fontSize: 10,
                  fontWeight: 800,
                  minWidth: 18,
                  height: 18,
                  borderRadius: 999,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px',
                }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="admin-dropdown-menu" style={{ width: 320, padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '10px 14px',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <strong style={{ fontSize: 13 }}>Notifications ({unreadCount})</strong>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#046848',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <CheckCheck size={13} /> Mark all read
                  </button>
                )}
              </div>
              <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: 18, textAlign: 'center', fontSize: 12.5, color: '#64748b' }}>
                    All caught up! No unread enquiries.
                  </div>
                ) : (
                  notifications.map((n) => {
                    const meta = getCategoryMeta(n.form_category);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleOpenNotification(n)}
                        className="admin-dropdown-item"
                        style={{ borderBottom: '1px solid #f1f5f9', borderRadius: 0, flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}
                      >
                        <strong style={{ fontSize: 12.5, color: '#0f172a' }}>{n.submitter_name}</strong>
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>
                          {meta?.label || n.form_category} · {new Date(n.created_at).toLocaleDateString()}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Admin Profile */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="admin-profile-trigger"
            onClick={() => {
              setDropdownOpen((v) => !v);
              setNotifOpen(false);
            }}
          >
            <div className="admin-avatar">{displayName.charAt(0).toUpperCase()}</div>
            <span className="admin-profile-name">{displayName}</span>
            <ChevronDown size={14} color="#64748b" />
          </button>

          {dropdownOpen && (
            <div className="admin-dropdown-menu">
              <div style={{ padding: '6px 10px 8px', borderBottom: '1px solid #f1f5f9', marginBottom: 4 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>{displayName}</div>
                <div style={{ fontSize: 11, color: '#64748b', textTransform: 'capitalize' }}>
                  {profile?.role || 'Administrator'}
                </div>
              </div>
              <Link
                to="/admin/courses"
                className="admin-dropdown-item"
                onClick={() => setDropdownOpen(false)}
              >
                <BookOpen size={14} /> Course Catalog
              </Link>
              <button
                type="button"
                className="admin-dropdown-item"
                style={{ color: '#dc2626' }}
                onClick={() => signOut()}
              >
                <LogOut size={14} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
