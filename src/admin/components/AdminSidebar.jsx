import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Code2,
  FileText,
  FolderKanban,
  FolderOpen,
  Globe,
  GraduationCap,
  Handshake,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Tag,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const NAV_GROUPS = [
  {
    key: 'learning',
    title: 'Learning Management',
    items: [
      { to: '/admin/courses', label: 'Course Catalog', icon: BookOpen },
      { to: '/admin/resources', label: 'Resource Library', icon: FolderOpen },
      { to: '/admin/quizzes', label: 'Quizzes & Assessments', icon: ClipboardList },
      { to: '/admin/exercises', label: 'Practical Exercises', icon: Code2 },
      { to: '/admin/projects', label: 'Projects & Assignments', icon: FolderKanban },
      { to: '/admin/project-submissions', label: 'Project Submissions', icon: Inbox },
      { to: '/admin/course-certificates', label: 'Course Certificates', icon: Award },
    ],
  },
  {
    key: 'people',
    title: 'Students & Enquiries',
    items: [
      { to: '/admin/students', label: 'Student Management', icon: Users },
      { to: '/admin/form-management', label: 'Form Overview', icon: BarChart3, end: true },
      { to: '/admin/form-management/submissions', label: 'All Submissions', icon: ClipboardList },
      { to: '/admin/form-management/university', label: 'University Enquiries', icon: GraduationCap },
      { to: '/admin/form-management/corporate-training', label: 'Corporate Training', icon: Building2 },
      { to: '/admin/form-management/hire-with-us', label: 'Hire With Us', icon: Briefcase },
      { to: '/admin/form-management/partnership', label: 'Partnership Enquiries', icon: Handshake },
      { to: '/admin/form-management/other', label: 'Other Enquiries', icon: Inbox },
      { to: '/admin/program-enquiries', label: 'Program Enquiries', icon: Inbox },
      { to: '/admin/internship-enquiries', label: 'Internship Enquiries', icon: Inbox },
      { to: '/admin/internship-applications', label: 'Internship Applications', icon: Inbox },
      { to: '/admin/python-bootcamp', label: 'Python Bootcamp', icon: Inbox },
      { to: '/admin/hire-from-us', label: 'Hire From Us', icon: Briefcase },
    ],
  },
  {
    key: 'memberships',
    title: 'Memberships & Plans',
    items: [
      { to: '/admin/plans', label: 'Membership Plans', icon: Tag },
      { to: '/admin/membership-enquiries', label: 'Membership Enquiries', icon: Inbox },
    ],
  },
  {
    key: 'careers',
    title: 'Careers & Hiring',
    items: [
      { to: '/admin/jobs', label: 'Jobs', icon: Briefcase },
      { to: '/admin/job-categories', label: 'Job Categories', icon: FolderOpen },
      { to: '/admin/applications', label: 'Job Applications', icon: Inbox },
    ],
  },
  {
    key: 'cms',
    title: 'CMS & Content',
    items: [
      { to: '/admin/blogs', label: 'Blogs', icon: FileText },
      { to: '/admin/testimonials', label: 'Testimonials', icon: MessageSquare },
      { to: '/admin/certificates', label: 'Legacy Certificates', icon: Award },
      { to: '/admin/authors', label: 'Authors', icon: Users },
      { to: '/admin/categories', label: 'Categories', icon: FolderOpen },
      { to: '/admin/tags', label: 'Tags', icon: Tag },
      { to: '/admin/ads', label: 'Ad Blocks', icon: Megaphone },
    ],
  },
  {
    key: 'seo',
    title: 'SEO & Growth',
    items: [
      { to: '/admin/seo', label: 'SEO Dashboard', icon: Search, end: true },
      { to: '/admin/seo/pages', label: 'SEO Page Manager', icon: Globe },
      { to: '/admin/seo/keywords', label: 'Keyword Mapping', icon: KeyRound },
      { to: '/admin/seo/search-console', label: 'Search Console', icon: BarChart3 },
    ],
  },
];

export default function AdminSidebar({ isOpen, collapsed, onToggleCollapse, onClose }) {
  const { signOut } = useAuth();
  const location = useLocation();

  const [openGroups, setOpenGroups] = useState(() => {
    const initial = { learning: true, people: true, memberships: true, careers: false, cms: false, seo: true };
    NAV_GROUPS.forEach((grp) => {
      if (grp.items.some((it) => location.pathname.startsWith(it.to))) {
        initial[grp.key] = true;
      }
    });
    return initial;
  });

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <>
      <div className={`admin-overlay ${isOpen ? 'open' : ''}`} onClick={onClose} />
      <aside className={`admin-sidebar ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
        <div className="admin-sidebar-logo">
          {!collapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <img
                src="/images/logold.png"
                alt="LearnDepth Academy"
                style={{ height: 28, width: 'auto' }}
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
              <span style={{ fontSize: 13.5, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.01em' }}>
                LearnDepth
              </span>
            </div>
          )}
          <button
            type="button"
            className="admin-sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>

        <nav className="admin-sidebar-nav" aria-label="Admin navigation">
          <div className="admin-nav-group">
            <NavLink
              to="/admin/dashboard"
              title="Dashboard"
              className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <LayoutDashboard size={17} style={{ flexShrink: 0 }} />
              {!collapsed && <span>Dashboard</span>}
            </NavLink>
          </div>

          {NAV_GROUPS.map((group) => {
            const expanded = collapsed ? true : Boolean(openGroups[group.key]);
            return (
              <div key={group.key} className="admin-nav-group">
                {!collapsed && (
                  <button
                    type="button"
                    className="admin-nav-group-btn"
                    onClick={() => toggleGroup(group.key)}
                  >
                    <span>{group.title}</span>
                    {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                )}
                {expanded &&
                  group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={Boolean(item.end)}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={onClose}
                      >
                        <Icon size={16} style={{ flexShrink: 0 }} />
                        {!collapsed && <span>{item.label}</span>}
                      </NavLink>
                    );
                  })}
              </div>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <button
            type="button"
            className="admin-logout-btn"
            onClick={() => signOut()}
            title="Logout"
          >
            <LogOut size={16} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
