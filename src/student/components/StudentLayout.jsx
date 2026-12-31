import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  Crown,
  ExternalLink,
  FolderKanban,
  Headphones,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { computeProfileCompletion, studentService } from '../../services/studentService';
import { phase4Service } from '../../services/phase4Service';
import { getAppUrl, getPublicUrl } from '../../utils/platformUrls';
import '../styles/student.css';

export default function StudentLayout() {
  const { session, user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('ld-student-dark-mode') === '1');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [announcements, setAnnouncements] = useState([]);
  const [userNotifs, setUserNotifs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    studentService.getPublishedAnnouncements().then(({ data }) => {
      setAnnouncements(data || []);
    });
    if (user?.id) {
      phase4Service.getUserNotifications(user.id).then((res) => {
        setUserNotifs(res.data || []);
        setUnreadCount(res.unreadCount || 0);
      });
    }
  }, [user?.id]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('ld-student-dark-mode', next ? '1' : '0');
      return next;
    });
  };

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Student';
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || '';
  const initial = displayName.charAt(0).toUpperCase();
  const completion = computeProfileCompletion(profile)?.percent ?? 0;

  const topNavItems = [
    { to: getAppUrl('/dashboard'), label: 'Home', end: true },
    { to: getAppUrl('/my-learning'), label: 'Learn' },
    { to: getAppUrl('/courses'), label: 'Courses' },
    { to: getAppUrl('/projects'), label: 'Projects' },
    { to: getAppUrl('/certificates'), label: 'Certification' },
  ];

  const sidebarGroups = [
    {
      title: 'MAIN',
      items: [
        { to: getAppUrl('/dashboard'), label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: getAppUrl('/my-learning'), label: 'My Learning', icon: BookOpen },
      ],
    },
    {
      title: 'LEARN',
      items: [
        { to: getAppUrl('/courses'), label: 'Explore Courses', icon: Compass },
        { href: getPublicUrl('/roadmaps'), label: 'Roadmaps', icon: MapIcon, external: true },
      ],
    },
    {
      title: 'APPLY',
      items: [
        { to: getAppUrl('/projects'), label: 'Projects', icon: FolderKanban },
        { to: getAppUrl('/certificates'), label: 'Certifications', icon: Award },
      ],
    },
    {
      title: 'ACCOUNT',
      items: [
        { to: getAppUrl('/plans'), label: 'Membership', icon: Crown },
        { to: getAppUrl('/profile'), label: 'My Profile', icon: User },
        { to: getAppUrl('/settings'), label: 'Settings', icon: Settings },
      ],
    },
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    const target = `${getAppUrl('/courses')}${q ? `?q=${encodeURIComponent(q)}` : ''}`;
    navigate(target);
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    await signOut();
    navigate(getAppUrl('/signin'), { replace: true });
  };

  return (
    <div className={`ld-shell-ref ${darkMode ? 'ld-dark' : ''}`}>
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 25, 48, 0.55)',
            zIndex: 40,
          }}
        />
      )}

      {/* Left Dark Navy Sidebar */}
      <aside className={`ld-sidebar-ref ${sidebarOpen ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="ld-sidebar-ref-head">
          {!sidebarCollapsed && (
            <Link to={getAppUrl('/dashboard')} className="ld-sidebar-ref-brand" onClick={() => setSidebarOpen(false)}>
              <img
                src="/images/logold.png"
                alt="LearnDepth Academy"
                style={{ height: 32, width: 'auto', display: 'block' }}
              />
            </Link>
          )}
          <button
            type="button"
            className="ld-sidebar-ref-toggle"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>

        <nav className="ld-sidebar-ref-scroll" aria-label="Student sidebar navigation">
          {sidebarGroups.map((group) => (
            <div key={group.title}>
              {!sidebarCollapsed && <div className="ld-ref-group-label">{group.title}</div>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  if (item.external) {
                    return (
                      <a
                        key={item.label}
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        className="ld-ref-nav-item"
                        title={sidebarCollapsed ? item.label : undefined}
                        onClick={() => setSidebarOpen(false)}
                      >
                        <Icon size={17} style={{ flexShrink: 0 }} />
                        {!sidebarCollapsed && (
                          <>
                            <span style={{ flex: 1 }}>{item.label}</span>
                            <ExternalLink size={12} style={{ opacity: 0.55 }} />
                          </>
                        )}
                      </a>
                    );
                  }
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={({ isActive }) => `ld-ref-nav-item ${isActive ? 'active' : ''}`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <Icon size={17} style={{ flexShrink: 0 }} />
                      {!sidebarCollapsed && <span>{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="ld-sidebar-ref-foot">
          {!sidebarCollapsed && (
            <div className="ld-ref-promo-card">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#fbbf24', fontSize: 12.5, fontWeight: 700 }}>
                <Crown size={14} /> Pro Membership
              </div>
              <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4, lineHeight: 1.35 }}>
                Unlock all tracks & mentorship
              </div>
              <Link to={getAppUrl('/plans')} className="ld-ref-promo-btn" onClick={() => setSidebarOpen(false)}>
                Upgrade Plan <ChevronRight size={13} />
              </Link>
            </div>
          )}

          <a
            href={getPublicUrl('/contact')}
            target="_blank"
            rel="noreferrer"
            className="ld-ref-nav-item"
            style={{ padding: '7px 8px', fontSize: 12.5 }}
            title="Need Help? Contact Support"
          >
            <Headphones size={16} style={{ flexShrink: 0 }} />
            {!sidebarCollapsed && (
              <div>
                <div style={{ fontWeight: 600, color: '#e2e8f0' }}>Need Help?</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>Contact Support</div>
              </div>
            )}
          </a>

          {!sidebarCollapsed && (
            <div className="ld-ref-dark-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Moon size={14} /> Dark Mode
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={darkMode}
                aria-label="Toggle Dark Mode"
                className={`ld-switch ${darkMode ? 'on' : ''}`}
                onClick={toggleDarkMode}
              >
                <span className="ld-switch-knob" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Right Column: Topbar + Main Workspace */}
      <div className="ld-workspace-ref">
        <header className="ld-topbar-ref">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              type="button"
              className="ld-mobile-menu-trigger"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {sidebarOpen ? <X size={19} /> : <Menu size={19} />}
            </button>

            <nav className="ld-topbar-ref-nav" aria-label="Primary student navigation">
              {topNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `ld-topbar-ref-link ${isActive ? 'active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <form onSubmit={handleSearch} className="ld-topbar-ref-search">
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 13,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
                pointerEvents: 'none',
              }}
            />
            <input
              ref={searchInputRef}
              type="search"
              placeholder="Search courses, lessons and projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search courses, lessons and projects"
            />
            <span className="ld-kbd-badge">Ctrl + K</span>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link to={getAppUrl('/plans')} className="ld-upgrade-pill">
              <Crown size={14} />
              <span>Membership</span>
            </Link>

            {/* Notifications */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setDropdownOpen(false);
                }}
                aria-label="Notifications"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 999,
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  position: 'relative',
                }}
              >
                <Bell size={17} color="#14213d" />
                {(unreadCount > 0 || announcements.length > 0) && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -2,
                      right: -2,
                      minWidth: 17,
                      height: 17,
                      padding: '0 4px',
                      borderRadius: 999,
                      background: '#ef4444',
                      color: '#ffffff',
                      fontSize: 10,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {unreadCount > 0 ? (unreadCount > 9 ? '9+' : unreadCount) : announcements.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="ld-notif-dropdown" role="menu">
                  <div className="ld-notif-head">
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          await phase4Service.markNotificationsRead(user?.id);
                          setUnreadCount(0);
                          setUserNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#079b7a',
                          fontSize: 11.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {userNotifs.length === 0 && announcements.length === 0 ? (
                    <div style={{ padding: 16, textAlign: 'center', fontSize: 12.5, color: '#64748b' }}>
                      No new notifications yet.
                    </div>
                  ) : (
                    <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                      {userNotifs.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            setNotifOpen(false);
                            if (n.link_url) navigate(n.link_url);
                          }}
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid #f1f5f9',
                            background: n.is_read ? '#ffffff' : '#ecfdf5',
                            cursor: n.link_url ? 'pointer' : 'default',
                          }}
                        >
                          <div style={{ fontWeight: 600, fontSize: 12.5, color: '#14213d' }}>{n.title}</div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{n.message}</div>
                        </div>
                      ))}
                      {announcements.map((a) => (
                        <div key={a.id} style={{ padding: '10px 14px', borderBottom: '1px solid #f1f5f9' }}>
                          <div style={{ fontWeight: 600, fontSize: 12.5, color: '#079b7a' }}>{a.title}</div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{a.body}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            {session ? (
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '4px 8px',
                    borderRadius: 999,
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        background: '#006b55',
                        color: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: 12.5,
                      }}
                    >
                      {initial}
                    </span>
                  )}
                  <span className="ld-user-name" style={{ fontSize: 13, fontWeight: 600, color: '#14213d' }}>
                    {displayName}
                  </span>
                  <ChevronDown size={14} color="#64748b" />
                </button>

                {dropdownOpen && (
                  <div className="ld-dropdown" role="menu">
                    <div className="ld-dropdown-head">
                      <strong>{displayName}</strong>
                      <span>{profile?.email || user?.email}</span>
                      <div className="ld-profile-meter">
                        <span>Profile {completion}%</span>
                        <div>
                          <i style={{ width: `${completion}%` }} />
                        </div>
                      </div>
                    </div>
                    <Link to={getAppUrl('/profile')} onClick={() => setDropdownOpen(false)}>
                      <User size={14} /> My Profile
                    </Link>
                    <Link to={getAppUrl('/my-learning')} onClick={() => setDropdownOpen(false)}>
                      <BookOpen size={14} /> My Learning
                    </Link>
                    <Link to={getAppUrl('/plans')} onClick={() => setDropdownOpen(false)}>
                      <Crown size={14} /> Membership Plans
                    </Link>
                    <Link to={getAppUrl('/settings')} onClick={() => setDropdownOpen(false)}>
                      <Settings size={14} /> Settings
                    </Link>
                    <button type="button" onClick={handleLogout} className="ld-dropdown-logout">
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to={getAppUrl('/signin')} className="ld-primary-btn" style={{ width: 'auto', padding: '8px 16px' }}>
                Sign In
              </Link>
            )}
          </div>
        </header>

        <main className="ld-main-ref">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
