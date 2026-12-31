import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  HelpCircle,
  Home,
  Lightbulb,
  Loader2,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  NotebookPen,
  Play,
  Search,
  Share2,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { supabase } from '../../admin/services/supabase';
import { lmsService } from '../../services/lmsService';
import { courseRulesService } from '../../services/courseRulesService';
import { phase4Service } from '../../services/phase4Service';
import { getAppUrl, getPublicUrl } from '../../utils/platformUrls';
import QuizRunner from '../components/QuizRunner';
import LessonContentRenderer from '../../components/LessonContentRenderer';
import StudentExerciseWorkspace from '../components/StudentExerciseWorkspace';

export default function CourseLearningWorkspace() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, isAdmin, signOut } = useAuth();

  const [workspace, setWorkspace] = useState(null);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [openModules, setOpenModules] = useState({});
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(true);
  const [assistantTab, setAssistantTab] = useState('tutor'); // 'tutor' | 'notes' | 'resources'

  const [lessonSearch, setLessonSearch] = useState('');
  const [fontSize, setFontSize] = useState(() => Number(localStorage.getItem('ld-lms-font-size')) || 16);
  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [tutorNotice, setTutorNotice] = useState('');
  const [discussionNotice, setDiscussionNotice] = useState(false);

  const [userNotifs, setUserNotifs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [noteText, setNoteText] = useState('');
  const [noteStatus, setNoteStatus] = useState('Notes are saved automatically');
  const noteTimerRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [markingComplete, setMarkingComplete] = useState(false);
  const [lockStates, setLockStates] = useState({ modules: {}, lessons: {} });

  const centerScrollRef = useRef(null);
  const readingEndRef = useRef(null);
  const completingLessonIdRef = useRef(null);
  const activeLessonIdRef = useRef(null);

  useEffect(() => {
    activeLessonIdRef.current = activeLessonId;
  }, [activeLessonId]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    const { data } = await lmsService.getLearningWorkspace(slug, user?.id, isAdmin);
    if (data) {
      setWorkspace(data);
      const locksRes = await courseRulesService.getCourseLockStates(data.course.id);
      if (locksRes.data) setLockStates(locksRes.data);
      const allLessons = data.modules.flatMap((m) => m.lessons);
      const requestedId = searchParams.get('lesson');
      const resumeId = data.enrollment?.last_lesson_id;
      const firstIncomplete = allLessons.find(
        (l) => data.progressMap[l.id]?.status !== 'completed'
      );
      const initialLesson =
        allLessons.find((l) => l.id === requestedId) ||
        allLessons.find((l) => l.id === resumeId) ||
        firstIncomplete ||
        allLessons[0];

      if (initialLesson) {
        setActiveLessonId(initialLesson.id);
        setNoteText(data.notesMap[initialLesson.id] || '');
        const parentMod = data.modules.find((m) =>
          m.lessons.some((l) => l.id === initialLesson.id)
        );
        if (parentMod) {
          setOpenModules((prev) => ({ ...prev, [parentMod.id]: true }));
        }
      }
    }
    setLoading(false);
  }, [slug, user?.id, isAdmin]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (user?.id) {
      phase4Service.getUserNotifications(user.id).then((res) => {
        setUserNotifs(res.data || []);
        setUnreadCount(res.unreadCount || 0);
      });
    }
  }, [user?.id]);

  const flatLessons = useMemo(() => {
    if (!workspace) return [];
    return workspace.modules.flatMap((m, mIdx) =>
      m.lessons.map((l, lIdx) => ({
        ...l,
        moduleIndex: mIdx + 1,
        lessonIndexInModule: lIdx + 1,
        moduleTitle: m.title,
      }))
    );
  }, [workspace]);

  const activeLesson = useMemo(
    () => flatLessons.find((l) => l.id === activeLessonId) || null,
    [flatLessons, activeLessonId]
  );

  const activeIndex = flatLessons.findIndex((l) => l.id === activeLessonId);
  const prevLesson = activeIndex > 0 ? flatLessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex >= 0 && activeIndex < flatLessons.length - 1 ? flatLessons[activeIndex + 1] : null;

  const selectLesson = async (lesson) => {
    setActiveLessonId(lesson.id);
    setNoteText(workspace?.notesMap?.[lesson.id] || '');
    setNoteStatus('Notes are saved automatically');
    setTutorNotice('');
    setMobileSidebarOpen(false);
    setSearchParams({ lesson: lesson.id }, { replace: true });

    const lessonLock = lockStates?.lessons?.[lesson.id];
    const isLocked = lessonLock && !lessonLock.unlocked && !isAdmin;
    if (isLocked) return;

    if (workspace?.enrollment && workspace.progressMap[lesson.id]?.status !== 'completed') {
      const { data } = await lmsService.saveLessonProgress({
        courseId: workspace.course.id,
        lessonId: lesson.id,
        status: 'in_progress',
        progressPercent: workspace.progressMap[lesson.id]?.progress_percent || 10,
        lastPositionSeconds: workspace.progressMap[lesson.id]?.last_position_seconds || 0,
      });
      if (data) {
        setWorkspace((prev) => ({
          ...prev,
          enrollment: data.enrollment || prev.enrollment,
          progressMap: {
            ...prev.progressMap,
            [lesson.id]: data.lesson_progress,
          },
        }));
      }
    }
  };

  const handleAutoCompleteLesson = useCallback(
    async (lessonIdToComplete, positionSecs = 0) => {
      if (!lessonIdToComplete || !workspace?.enrollment) return;
      if (workspace.progressMap?.[lessonIdToComplete]?.status === 'completed') return;
      if (completingLessonIdRef.current === lessonIdToComplete) return;

      completingLessonIdRef.current = lessonIdToComplete;
      setMarkingComplete(true);
      const { data } = await lmsService.saveLessonProgress({
        courseId: workspace.course.id,
        lessonId: lessonIdToComplete,
        status: 'completed',
        progressPercent: 100,
        lastPositionSeconds: positionSecs,
      });
      if (completingLessonIdRef.current === lessonIdToComplete) {
        completingLessonIdRef.current = null;
      }
      setMarkingComplete(false);

      // Ignore stale completion UI updates if user already navigated elsewhere,
      // though DB persistence succeeded for lessonIdToComplete.
      if (data) {
        const locksRes = await courseRulesService.getCourseLockStates(workspace.course.id);
        if (locksRes.data) setLockStates(locksRes.data);
        setWorkspace((prev) => ({
          ...prev,
          enrollment: data.enrollment || prev.enrollment,
          progressMap: {
            ...prev.progressMap,
            [lessonIdToComplete]: data.lesson_progress,
          },
        }));
      }
    },
    [workspace]
  );

  // Automatic Reading / Document End-of-Content Completion
  useEffect(() => {
    if (!activeLesson || !workspace?.enrollment) return;
    const type = activeLesson.lesson_type;
    if (type !== 'reading' && type !== 'pdf' && type !== 'presentation') return;
    if (workspace.progressMap?.[activeLesson.id]?.status === 'completed') return;

    const lessonLock = lockStates?.lessons?.[activeLesson.id];
    if (lessonLock && !lessonLock.unlocked && !isAdmin) return;

    const targetLessonId = activeLesson.id;
    let cancelled = false;
    let shortTimer = null;
    const openedAt = Date.now();

    const tryComplete = () => {
      if (cancelled || activeLessonIdRef.current !== targetLessonId) return;
      if (document.visibilityState !== 'visible') return;
      handleAutoCompleteLesson(targetLessonId);
    };

    const checkScrollBottom = () => {
      if (cancelled) return;
      const scroller = centerScrollRef.current;
      const sentinel = readingEndRef.current;
      if (!sentinel) return;
      const rect = sentinel.getBoundingClientRect();
      const viewportH = window.innerHeight || document.documentElement.clientHeight;
      const isBottomVisible = rect.top <= viewportH + 24;
      const isLongContent = scroller ? scroller.scrollHeight > scroller.clientHeight + 48 : false;

      if (isBottomVisible) {
        const elapsed = Date.now() - openedAt;
        if (!isLongContent && elapsed < 2500) {
          if (!shortTimer) {
            shortTimer = setTimeout(() => {
              if (!cancelled) tryComplete();
            }, 2500 - elapsed);
          }
        } else if (elapsed >= 800 || isLongContent) {
          tryComplete();
        }
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          checkScrollBottom();
        }
      },
      { threshold: 0.1 }
    );

    if (readingEndRef.current) {
      observer.observe(readingEndRef.current);
    }

    const scroller = centerScrollRef.current;
    scroller?.addEventListener('scroll', checkScrollBottom, { passive: true });
    window.addEventListener('scroll', checkScrollBottom, { passive: true });

    // Initial check after layout settles
    const initCheck = setTimeout(checkScrollBottom, 400);

    return () => {
      cancelled = true;
      clearTimeout(initCheck);
      if (shortTimer) clearTimeout(shortTimer);
      observer.disconnect();
      scroller?.removeEventListener('scroll', checkScrollBottom);
      window.removeEventListener('scroll', checkScrollBottom);
    };
  }, [activeLesson, workspace?.enrollment, workspace?.progressMap, lockStates, isAdmin, handleAutoCompleteLesson]);

  // Automatic Project Lesson Completion Sync
  useEffect(() => {
    if (
      !activeLesson ||
      activeLesson.lesson_type !== 'project' ||
      !activeLesson.project_id ||
      !user?.id ||
      !workspace?.enrollment
    ) {
      return;
    }
    if (workspace.progressMap?.[activeLesson.id]?.status === 'completed') return;

    let active = true;
    supabase
      .from('project_submissions')
      .select('status')
      .eq('project_id', activeLesson.project_id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!active || !data) return;
        const requireApproval = workspace.course?.completion_rules?.require_projects_approved !== false;
        const isSatisfied = requireApproval
          ? data.status === 'approved'
          : ['submitted', 'under_review', 'approved'].includes(data.status);
        if (isSatisfied) {
          handleAutoCompleteLesson(activeLesson.id);
        }
      });

    return () => {
      active = false;
    };
  }, [activeLesson, user?.id, workspace?.enrollment, workspace?.progressMap, workspace?.course?.completion_rules, handleAutoCompleteLesson]);

  const handleToggleBookmark = async () => {
    if (!activeLesson || !workspace || !user?.id) return;
    const isBookmarked = workspace.bookmarkSet.has(activeLesson.id);
    await lmsService.toggleBookmark({
      userId: user.id,
      courseId: workspace.course.id,
      lessonId: activeLesson.id,
      isCurrentlyBookmarked: isBookmarked,
    });
    setWorkspace((prev) => {
      const nextSet = new Set(prev.bookmarkSet);
      if (isBookmarked) nextSet.delete(activeLesson.id);
      else nextSet.add(activeLesson.id);
      return { ...prev, bookmarkSet: nextSet };
    });
  };

  const saveNoteNow = async (valToSave = noteText) => {
    if (!user?.id || !activeLesson?.id || !workspace?.course?.id) return;
    setNoteStatus('Saving...');
    const { error } = await lmsService.saveLessonNote({
      userId: user.id,
      courseId: workspace.course.id,
      lessonId: activeLesson.id,
      content: valToSave,
    });
    setNoteStatus(error ? 'Could not save' : 'Saved');
    setWorkspace((prev) => ({
      ...prev,
      notesMap: { ...prev.notesMap, [activeLesson.id]: valToSave },
    }));
  };

  const handleNoteChange = (val) => {
    setNoteText(val);
    setNoteStatus('Saving...');
    if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
    const lessonId = activeLesson?.id;
    const courseId = workspace?.course?.id;
    noteTimerRef.current = setTimeout(async () => {
      if (!user?.id || !lessonId || !courseId) return;
      const { error } = await lmsService.saveLessonNote({
        userId: user.id,
        courseId,
        lessonId,
        content: val,
      });
      setNoteStatus(error ? 'Could not save' : 'Saved');
      setWorkspace((prev) => ({
        ...prev,
        notesMap: { ...prev.notesMap, [lessonId]: val },
      }));
    }, 800);
  };

  const handleShareLesson = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: activeLesson?.title || workspace?.course?.title, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    navigator.clipboard?.writeText(shareUrl);
    setShareFeedback('Link copied');
    setTimeout(() => setShareFeedback(''), 2000);
  };

  const handleFontSizeChange = (size) => {
    setFontSize(size);
    localStorage.setItem('ld-lms-font-size', String(size));
    setFontMenuOpen(false);
  };

  const handleDownloadResource = async (res) => {
    const { url } = await lmsService.getResourceDownloadUrl(res);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f2f5fb',
        }}
      >
        <Loader2 size={28} className="admin-spinner" />
        <p style={{ color: '#64728a', fontSize: 14 }}>Loading learning workspace...</p>
      </div>
    );
  }

  if (!workspace?.course) {
    return <Navigate to={getAppUrl('/courses')} replace />;
  }

  if (!workspace.hasAccess) {
    return <Navigate to={getAppUrl(`/courses/${slug}`)} replace />;
  }

  const { course, enrollment, modules, progressMap, bookmarkSet, resourcesByLesson } = workspace;
  const coursePercent = enrollment?.progress_percent || 0;
  const isCourseCompleted = enrollment?.status === 'completed' || coursePercent === 100;
  const activeProg = activeLesson ? progressMap[activeLesson.id] : null;
  const isLessonCompleted = activeProg?.status === 'completed';
  const isBookmarked = activeLesson ? bookmarkSet.has(activeLesson.id) : false;
  const activeResources = activeLesson ? resourcesByLesson[activeLesson.id] || [] : [];
  const totalCompletedCount = flatLessons.filter((l) => progressMap[l.id]?.status === 'completed').length;

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Student';
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || '';

  const ringR = 26;
  const ringC = 2 * Math.PI * ringR;
  const ringDash = (coursePercent / 100) * ringC;

  const filteredModules = lessonSearch.trim()
    ? modules
        .map((m) => ({
          ...m,
          lessons: m.lessons.filter((l) =>
            (l.title || '').toLowerCase().includes(lessonSearch.trim().toLowerCase())
          ),
        }))
        .filter((m) => m.lessons.length > 0)
    : modules;

  const learningObjective =
    activeLesson?.content_meta?.learning_objective ||
    activeLesson?.short_description ||
    '';

  return (
    <div className="lms-ref-shell">
      {/* Top White Header */}
      <header className="lms-ref-header">
        <div className="lms-ref-header-left">
          <button
            type="button"
            className="lms-ref-mobile-btn"
            onClick={() => setMobileSidebarOpen((v) => !v)}
            aria-label="Toggle curriculum"
          >
            {mobileSidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <Link to={getAppUrl('/dashboard')} style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
            <img src="/images/logold.png" alt="LearnDepth Academy" style={{ height: 30, width: 'auto' }} />
          </Link>

          <span className="lms-ref-divider" />

          <nav className="lms-ref-breadcrumb" aria-label="Course breadcrumb">
            <Link to={getAppUrl('/my-learning')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#64728a', textDecoration: 'none' }}>
              <Home size={14} />
              <span>My Learning</span>
            </Link>
            <ChevronRight size={14} color="#94a3b8" />
            <strong style={{ color: '#101b34', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 260 }}>
              {course.title}
            </strong>
          </nav>

          <div className="lms-ref-head-progress">
            <div className="lms-ref-progress-track">
              <div className="lms-ref-progress-fill" style={{ width: `${coursePercent}%` }} />
            </div>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#101b34' }}>{coursePercent}%</span>
          </div>
        </div>

        <div className="lms-ref-header-right">
          <div className="lms-ref-search-wrap">
            <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#64728a' }} />
            <input
              type="search"
              placeholder="Search lessons..."
              value={lessonSearch}
              onChange={(e) => setLessonSearch(e.target.value)}
            />
          </div>

          <a
            href={getPublicUrl('/contact')}
            target="_blank"
            rel="noreferrer"
            className="lms-ref-icon-btn"
            title="Help & Support"
          >
            <HelpCircle size={17} />
          </a>

          {/* Notifications */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="lms-ref-icon-btn"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
            >
              <Bell size={17} />
              {unreadCount > 0 && <span className="lms-ref-notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>
            {notifOpen && (
              <div className="lms-ref-popover">
                <div style={{ padding: '10px 14px', borderBottom: '1px solid #dce3ed', fontWeight: 700, fontSize: 13 }}>
                  Notifications ({unreadCount})
                </div>
                <div style={{ maxHeight: 260, overflowY: 'auto' }}>
                  {userNotifs.length === 0 ? (
                    <div style={{ padding: 14, fontSize: 12.5, color: '#64728a' }}>No new notifications.</div>
                  ) : (
                    userNotifs.map((n) => (
                      <div key={n.id} style={{ padding: '9px 14px', borderBottom: '1px solid #f1f5f9', fontSize: 12.5 }}>
                        <strong style={{ display: 'block', color: '#101b34' }}>{n.title}</strong>
                        <span style={{ color: '#64728a' }}>{n.message}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <span style={{ width: 32, height: 32, borderRadius: '50%', background: '#102b65', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
              <ChevronDown size={14} color="#64728a" />
            </button>
            {profileOpen && (
              <div className="lms-ref-popover" style={{ width: 190 }}>
                <Link to={getAppUrl('/dashboard')} className="lms-ref-pop-item" onClick={() => setProfileOpen(false)}>
                  <Home size={14} /> Dashboard
                </Link>
                <Link to={getAppUrl('/profile')} className="lms-ref-pop-item" onClick={() => setProfileOpen(false)}>
                  <User size={14} /> My Profile
                </Link>
                <button
                  type="button"
                  className="lms-ref-pop-item"
                  style={{ color: '#dc2626' }}
                  onClick={async () => {
                    await signOut();
                    navigate(getAppUrl('/signin'), { replace: true });
                  }}
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 3-Column Body */}
      <div className="lms-ref-body">
        {mobileSidebarOpen && (
          <div
            onClick={() => setMobileSidebarOpen(false)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(12, 29, 57, 0.45)', zIndex: 44 }}
          />
        )}

        {/* 1. LEFT CURRICULUM SIDEBAR */}
        <aside className={`lms-ref-left ${mobileSidebarOpen ? 'open' : ''}`}>
          {/* Top Course Card */}
          <div className="lms-ref-course-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 12 }}>
              {course.thumbnail_url ? (
                <img
                  src={course.thumbnail_url}
                  alt={course.title}
                  style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                />
              ) : (
                <div style={{ width: 42, height: 42, borderRadius: 10, background: '#eaf1ff', color: '#2463d8', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <BookOpen size={20} />
                </div>
              )}
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#101b34', lineHeight: 1.3 }}>
                {course.title}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <svg width="62" height="62" viewBox="0 0 62 62" style={{ flexShrink: 0 }}>
                <circle cx="31" cy="31" r={ringR} fill="none" stroke="#dce3ed" strokeWidth="6" />
                <circle
                  cx="31"
                  cy="31"
                  r={ringR}
                  fill="none"
                  stroke="#20a886"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${ringDash} ${ringC - ringDash}`}
                  transform="rotate(-90 31 31)"
                />
                <text x="31" y="35" textAnchor="middle" fontSize="13" fontWeight="800" fill="#101b34">
                  {coursePercent}%
                </text>
              </svg>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#101b34' }}>
                  {totalCompletedCount} of {flatLessons.length} lessons complete
                </div>
                <div className="lms-ref-progress-track" style={{ marginTop: 7, width: '100%' }}>
                  <div className="lms-ref-progress-fill" style={{ width: `${coursePercent}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Curriculum Modules */}
          <div className="lms-ref-curr-scroll">
            {filteredModules.map((mod, mIdx) => {
              const isOpen = lessonSearch.trim() ? true : Boolean(openModules[mod.id]);
              return (
                <div key={mod.id} style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className="lms-ref-mod-btn"
                    onClick={() => setOpenModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {lockStates?.modules?.[mod.id] && !lockStates.modules[mod.id].unlocked && !isAdmin && (
                        <Lock size={13} color="#64728a" />
                      )}
                      <span>
                        Module {mIdx + 1}: {mod.title}
                      </span>
                    </span>
                    {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  </button>

                  {isOpen && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 4 }}>
                      {mod.lessons.map((lesson) => {
                        const done = progressMap[lesson.id]?.status === 'completed';
                        const active = lesson.id === activeLessonId;
                        const lessonLock = lockStates?.lessons?.[lesson.id];
                        const isLocked = lessonLock && !lessonLock.unlocked && !isAdmin;
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => selectLesson(lesson)}
                            className={`lms-ref-lesson-btn ${active ? 'active' : ''}`}
                            title={isLocked ? lessonLock.reason : undefined}
                          >
                            {isLocked ? (
                              <Lock size={15} color="#94a3b8" style={{ flexShrink: 0 }} />
                            ) : done ? (
                              <span className="lms-ref-check-circle">
                                <Check size={11} strokeWidth={3} />
                              </span>
                            ) : active ? (
                              <span className="lms-ref-play-circle">
                                <Play size={10} fill="#ffffff" />
                              </span>
                            ) : (
                              <span className="lms-ref-empty-circle" />
                            )}
                            <span style={{ flex: 1, textAlign: 'left', lineHeight: 1.35 }}>{lesson.title}</span>
                            {(lesson.estimated_duration || lesson.duration) && (
                              <span style={{ fontSize: 11.5, color: '#64728a', whiteSpace: 'nowrap' }}>
                                {lesson.estimated_duration || lesson.duration}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Sidebar Actions */}
          <div className="lms-ref-left-foot">
            <button
              type="button"
              className="lms-ref-foot-btn"
              onClick={() => {
                setAssistantOpen(true);
                setAssistantTab('resources');
                setMobileSidebarOpen(false);
              }}
            >
              <FolderOpen size={15} color="#2463d8" />
              <span>Course Resources</span>
            </button>
            <button
              type="button"
              className="lms-ref-foot-btn"
              onClick={() => setDiscussionNotice((v) => !v)}
            >
              <MessageSquare size={15} color="#64728a" />
              <span>Discussion</span>
            </button>
            {discussionNotice && (
              <div style={{ fontSize: 11.5, color: '#64728a', padding: '4px 8px' }}>
                Course discussions are not enabled for this course yet.
              </div>
            )}
          </div>
        </aside>

        {/* 2. CENTRAL LESSON CONTENT AREA */}
        <main className="lms-ref-center" ref={centerScrollRef}>
          <div className="lms-ref-center-inner">
            {isCourseCompleted && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: '#f0faf6',
                  border: '1px solid #a7f3d0',
                  color: '#065f46',
                  fontSize: 13,
                  marginBottom: 16,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Award size={17} />
                  <strong>Course Completed!</strong>{' '}
                  {course.advanced_settings?.custom_completion_message ||
                    'You are eligible for your LearnDepth Academy certificate.'}
                </span>
                <Link to={getAppUrl('/certificates')} style={{ color: '#046848', fontWeight: 700 }}>
                  View Certificates →
                </Link>
              </div>
            )}

            {!activeLesson ? (
              <div style={{ textAlign: 'center', padding: 48, border: '1px dashed #dce3ed', borderRadius: 14 }}>
                <BookOpen size={30} color="#2463d8" />
                <h3 style={{ margin: '10px 0 6px' }}>Curriculum is being prepared</h3>
                <p style={{ margin: 0, color: '#64728a', fontSize: 14 }}>Check back soon or return to course overview.</p>
              </div>
            ) : lockStates?.lessons?.[activeLesson.id] &&
              !lockStates.lessons[activeLesson.id].unlocked &&
              !isAdmin ? (
              <div style={{ textAlign: 'center', padding: 48, border: '1px dashed #dce3ed', borderRadius: 14 }}>
                <Lock size={32} color="#102b65" />
                <h3 style={{ margin: '10px 0 6px' }}>This Lesson Is Locked</h3>
                <p style={{ margin: '0 0 14px', color: '#64728a', fontSize: 14 }}>
                  {lockStates.lessons[activeLesson.id].reason || 'Complete the prerequisite lesson to unlock.'}
                </p>
                {prevLesson && (
                  <button type="button" className="lms-ref-next-btn" onClick={() => selectLesson(prevLesson)}>
                    Go to Previous Lesson
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Lesson Header + Action Toolbar */}
                <div className="lms-ref-lesson-head">
                  <div>
                    <span className="lms-ref-mod-badge">
                      MODULE {String(activeLesson.moduleIndex || 1).padStart(2, '0')} · LESSON{' '}
                      {String(activeLesson.lessonIndexInModule || 1).padStart(2, '0')}
                    </span>
                    <h1>{activeLesson.title}</h1>
                    {(activeLesson.short_description || activeLesson.description) && (
                      <p className="lms-ref-lesson-sub">
                        {activeLesson.short_description || activeLesson.description}
                      </p>
                    )}
                  </div>

                  <div className="lms-ref-toolbar">
                    {course.experience_settings?.enable_bookmarks !== false && (
                      <button
                        type="button"
                        className="lms-ref-tool-btn"
                        onClick={handleToggleBookmark}
                        title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Lesson'}
                        style={isBookmarked ? { borderColor: '#2463d8', color: '#2463d8', background: '#eaf1ff' } : undefined}
                      >
                        <Bookmark size={15} fill={isBookmarked ? '#2463d8' : 'none'} />
                      </button>
                    )}

                    <button
                      type="button"
                      className="lms-ref-tool-btn"
                      onClick={handleShareLesson}
                      title="Share lesson link"
                    >
                      <Share2 size={15} />
                    </button>

                    <div style={{ position: 'relative' }}>
                      <button
                        type="button"
                        className="lms-ref-tool-btn"
                        onClick={() => setFontMenuOpen((v) => !v)}
                        title="Text appearance"
                        style={{ width: 'auto', padding: '0 10px', gap: 4, fontSize: 12.5, fontWeight: 700 }}
                      >
                        Aa <ChevronDown size={12} />
                      </button>
                      {fontMenuOpen && (
                        <div className="lms-ref-popover" style={{ width: 150, padding: 6 }}>
                          {[
                            { label: 'Compact (14px)', val: 14 },
                            { label: 'Default (16px)', val: 16 },
                            { label: 'Large (18px)', val: 18 },
                          ].map((opt) => (
                            <button
                              key={opt.val}
                              type="button"
                              className="lms-ref-pop-item"
                              style={fontSize === opt.val ? { background: '#eaf1ff', color: '#2463d8', fontWeight: 700 } : undefined}
                              onClick={() => handleFontSizeChange(opt.val)}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {enrollment && (
                      <span
                        className={`lms-ref-status-pill ${
                          isLessonCompleted
                            ? 'done'
                            : markingComplete
                              ? 'completing'
                              : activeProg?.status === 'in_progress'
                                ? 'progress'
                                : 'idle'
                        }`}
                        aria-live="polite"
                      >
                        {isLessonCompleted ? (
                          <>
                            <Check size={13} strokeWidth={2.5} /> Lesson Completed
                          </>
                        ) : markingComplete ? (
                          <>
                            <Loader2 size={13} className="admin-spinner" /> Completing...
                          </>
                        ) : activeProg?.status === 'in_progress' ? (
                          'In Progress'
                        ) : (
                          'Not Started'
                        )}
                      </span>
                    )}

                    <button
                      type="button"
                      className="lms-ref-tool-btn lms-ref-assistant-toggle"
                      onClick={() => setAssistantOpen((v) => !v)}
                      title="Toggle Learning Assistant"
                      style={{ width: 'auto', padding: '0 10px', fontSize: 12, fontWeight: 600 }}
                    >
                      Assistant
                    </button>
                  </div>
                </div>

                {shareFeedback && (
                  <div style={{ fontSize: 12, color: '#169b75', fontWeight: 600, marginBottom: 10 }}>
                    {shareFeedback}
                  </div>
                )}

                {/* Learning Objective Card (only when genuine objective text exists) */}
                {learningObjective && activeLesson.lesson_type === 'reading' && (
                  <div className="lms-ref-objective-card">
                    <div className="lms-ref-obj-icon">
                      <Lightbulb size={18} />
                    </div>
                    <div>
                      <strong>Learning Objective</strong>
                      <p>{learningObjective}</p>
                    </div>
                  </div>
                )}

                {/* Main Content Body */}
                <div style={{ fontSize: `${fontSize}px` }}>
                  {activeLesson.lesson_type === 'quiz' ? (
                    activeLesson.quiz_id ? (
                      <QuizRunner
                        quizId={activeLesson.quiz_id}
                        onPassed={() => handleAutoCompleteLesson(activeLesson.id)}
                      />
                    ) : (
                      <div className="ld-card ld-empty-state">
                        <h4>Quiz assessment is being prepared</h4>
                      </div>
                    )
                  ) : activeLesson.lesson_type === 'exercise' ? (
                    <>
                      {activeLesson.rich_content && (
                        <LessonContentRenderer lesson={activeLesson} resources={activeResources} />
                      )}
                      {activeLesson.exercise_id ? (
                        <StudentExerciseWorkspace
                          exerciseId={activeLesson.exercise_id}
                          onCompleted={() => handleAutoCompleteLesson(activeLesson.id)}
                        />
                      ) : null}
                    </>
                  ) : activeLesson.lesson_type === 'project' ? (
                    <>
                      <LessonContentRenderer lesson={activeLesson} resources={activeResources} />
                      {activeLesson.project?.slug && (
                        <div className="lms-ref-objective-card" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong>Course Project Assignment</strong>
                            <p>Submit and pass the project evaluation to complete this lesson automatically.</p>
                          </div>
                          <Link to={getAppUrl(`/projects/${activeLesson.project.slug}`)} className="lms-ref-next-btn">
                            Open Project <ArrowRight size={14} />
                          </Link>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <LessonContentRenderer
                        lesson={activeLesson}
                        resources={activeResources}
                        videoProps={{
                          initialPositionSeconds: activeProg?.last_position_seconds || 0,
                          onProgressSave: (pct, pos) => {
                            if (!workspace?.enrollment || isLessonCompleted) return;
                            lmsService.saveLessonProgress({
                              courseId: workspace.course.id,
                              lessonId: activeLesson.id,
                              status: 'in_progress',
                              progressPercent: pct,
                              lastPositionSeconds: pos,
                            });
                          },
                          onAutoComplete: (pos) => handleAutoCompleteLesson(activeLesson.id, pos),
                        }}
                        onExternalResourceOpened={(openedLesson) => {
                          if (openedLesson?.content_meta?.complete_on_open === true) {
                            handleAutoCompleteLesson(openedLesson.id);
                          }
                        }}
                      />
                      {(activeLesson.lesson_type === 'reading' ||
                        activeLesson.lesson_type === 'pdf' ||
                        activeLesson.lesson_type === 'presentation') && (
                        <div ref={readingEndRef} style={{ height: 4, width: '100%' }} aria-hidden="true" />
                      )}
                    </>
                  )}
                </div>

                {/* Bottom Lesson Navigation */}
                <div className="lms-ref-bottom-nav">
                  <button
                    type="button"
                    className="lms-ref-prev-btn"
                    disabled={!prevLesson}
                    onClick={() => prevLesson && selectLesson(prevLesson)}
                  >
                    <ArrowLeft size={14} /> Previous Lesson
                  </button>

                  <div className="lms-ref-bottom-progress">
                    <div className="lms-ref-progress-track" style={{ width: '100%', height: 6 }}>
                      <div
                        className="lms-ref-progress-fill"
                        style={{
                          width: `${flatLessons.length > 0 ? Math.round(((activeIndex + 1) / flatLessons.length) * 100) : 0}%`,
                          background: '#2463d8',
                        }}
                      />
                    </div>
                    <span>
                      Lesson {activeIndex + 1} of {flatLessons.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="lms-ref-next-btn"
                    disabled={!nextLesson}
                    onClick={() => nextLesson && selectLesson(nextLesson)}
                  >
                    Next Lesson <ArrowRight size={14} />
                  </button>
                </div>
              </>
            )}
          </div>
        </main>

        {/* 3. RIGHT LEARNING ASSISTANT SIDEBAR */}
        {assistantOpen && (
          <aside className="lms-ref-right">
            <div className="lms-ref-tabs">
              <button
                type="button"
                className={assistantTab === 'tutor' ? 'active' : ''}
                onClick={() => setAssistantTab('tutor')}
              >
                <Sparkles size={13} /> AI Tutor
              </button>
              {course.experience_settings?.enable_notes !== false && (
                <button
                  type="button"
                  className={assistantTab === 'notes' ? 'active' : ''}
                  onClick={() => setAssistantTab('notes')}
                >
                  <NotebookPen size={13} /> My Notes
                </button>
              )}
              <button
                type="button"
                className={assistantTab === 'resources' ? 'active' : ''}
                onClick={() => setAssistantTab('resources')}
              >
                <FolderOpen size={13} /> Resources
              </button>
            </div>

            <div className="lms-ref-right-body">
              {assistantTab === 'tutor' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ textAlign: 'center', paddingTop: 6 }}>
                    <svg viewBox="0 0 110 100" style={{ width: 92, height: 84 }} aria-hidden="true">
                      <circle cx="55" cy="52" r="42" fill="#eaf1ff" />
                      <rect x="33" y="28" width="44" height="36" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
                      <rect x="40" y="37" width="30" height="16" rx="7" fill="#0c1d39" />
                      <circle cx="48" cy="45" r="3" fill="#4ee0b5" />
                      <circle cx="62" cy="45" r="3" fill="#4ee0b5" />
                      <path d="M40 66 C40 60 70 60 70 66 L74 82 L36 82 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
                    </svg>
                    <h3 style={{ margin: '6px 0 4px', fontSize: 15.5, fontWeight: 700, color: '#101b34' }}>
                      Need a hand with this lesson?
                    </h3>
                    <p style={{ margin: 0, fontSize: 12.5, color: '#64728a', lineHeight: 1.45 }}>
                      Ask me anything about <strong>{activeLesson?.title || 'this topic'}</strong>, or get help with the content.
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {['Explain this lesson', 'Give me an example', 'Quiz me'].map((promptLabel) => (
                      <button
                        key={promptLabel}
                        type="button"
                        className="lms-ref-tutor-btn"
                        onClick={() =>
                          setTutorNotice(
                            `AI Tutor is not connected to an AI provider yet for "${activeLesson?.title || 'this lesson'}".`
                          )
                        }
                      >
                        <span>{promptLabel}</span>
                        <ArrowRight size={14} color="#64728a" />
                      </button>
                    ))}
                  </div>

                  {tutorNotice && (
                    <div style={{ padding: 10, borderRadius: 8, background: '#f2f5fb', border: '1px solid #dce3ed', fontSize: 12, color: '#475569' }}>
                      {tutorNotice}
                    </div>
                  )}

                  {/* Quick Notes Preview below AI Tutor matching reference */}
                  {course.experience_settings?.enable_notes !== false && activeLesson && (
                    <div style={{ borderTop: '1px solid #dce3ed', paddingTop: 14, marginTop: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <strong style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6, color: '#101b34' }}>
                          <NotebookPen size={14} color="#2463d8" /> My Notes
                        </strong>
                        <button
                          type="button"
                          onClick={() => saveNoteNow()}
                          style={{
                            padding: '3px 10px',
                            borderRadius: 6,
                            border: '1px solid #dce3ed',
                            background: '#ffffff',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Save
                        </button>
                      </div>
                      <textarea
                        rows={4}
                        className="lms-ref-notes-area"
                        placeholder="Add your notes here..."
                        value={noteText}
                        onChange={(e) => handleNoteChange(e.target.value)}
                      />
                      <div style={{ fontSize: 11, color: '#64728a', marginTop: 5 }}>
                        {noteStatus}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {assistantTab === 'notes' && activeLesson && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 14, color: '#101b34' }}>Private Lesson Notes</strong>
                    <button
                      type="button"
                      onClick={() => saveNoteNow()}
                      style={{ padding: '4px 11px', borderRadius: 6, border: '1px solid #dce3ed', background: '#ffffff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Save
                    </button>
                  </div>
                  <textarea
                    rows={14}
                    className="lms-ref-notes-area"
                    placeholder="Add your notes here..."
                    value={noteText}
                    onChange={(e) => handleNoteChange(e.target.value)}
                  />
                  <div style={{ fontSize: 11.5, color: '#64728a' }}>{noteStatus}</div>
                </div>
              )}

              {assistantTab === 'resources' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <strong style={{ fontSize: 14, color: '#101b34', marginBottom: 4 }}>Lesson Resources</strong>
                  {activeResources.length === 0 ? (
                    <p style={{ fontSize: 12.5, color: '#64728a', margin: 0 }}>
                      No downloadable files attached to this lesson.
                    </p>
                  ) : (
                    activeResources.map((res) => (
                      <div
                        key={res.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          border: '1px solid #dce3ed',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <FileText size={16} color="#2463d8" style={{ flexShrink: 0 }} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#101b34', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {res.title}
                            </div>
                            {res.file_size_bytes ? (
                              <div style={{ fontSize: 11, color: '#64728a' }}>
                                {(res.file_size_bytes / 1024 / 1024).toFixed(2)} MB
                              </div>
                            ) : null}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadResource(res)}
                          style={{ border: '1px solid #dce3ed', background: '#f8fafc', borderRadius: 7, padding: '5px 8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 600 }}
                        >
                          <Download size={12} /> Open
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      <style>{`
        .lms-ref-shell{min-height:100vh;display:flex;flex-direction:column;background:#ffffff;color:#101b34;font-family:'Inter',system-ui,sans-serif}
        .lms-ref-header{height:72px;background:#ffffff;border-bottom:1px solid #dce3ed;padding:0 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;position:sticky;top:0;z-index:40}
        .lms-ref-header-left{display:flex;align-items:center;gap:14px;min-width:0}
        .lms-ref-divider{width:1px;height:24px;background:#dce3ed}
        .lms-ref-breadcrumb{display:flex;align-items:center;gap:8px;font-size:13.5px}
        .lms-ref-head-progress{display:flex;align-items:center;gap:8px;margin-left:6px}
        .lms-ref-progress-track{width:120px;height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden}
        .lms-ref-progress-fill{height:100%;background:#20a886;border-radius:999px;transition:width .3s ease}
        .lms-ref-header-right{display:flex;align-items:center;gap:10px}
        .lms-ref-search-wrap{position:relative;width:210px}
        .lms-ref-search-wrap input{width:100%;height:36px;padding:0 12px 0 32px;border-radius:999px;border:1px solid #dce3ed;background:#f8fafc;font-size:12.5px;outline:none}
        .lms-ref-search-wrap input:focus{border-color:#2463d8;background:#ffffff}
        .lms-ref-icon-btn{width:36px;height:36px;border-radius:999px;border:1px solid #dce3ed;background:#ffffff;color:#101b34;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;position:relative;text-decoration:none}
        .lms-ref-notif-badge{position:absolute;top:-3px;right:-3px;min-width:16px;height:16px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;padding:0 4px}
        .lms-ref-popover{position:absolute;top:calc(100% + 8px);right:0;width:280px;background:#ffffff;border:1px solid #dce3ed;border-radius:12px;box-shadow:0 10px 28px rgba(16,27,52,0.12);z-index:80;overflow:hidden}
        .lms-ref-pop-item{width:100%;display:flex;align-items:center;gap:8px;padding:8px 12px;border:none;background:transparent;font-size:13px;color:#101b34;text-decoration:none;cursor:pointer;text-align:left;border-radius:6px}
        .lms-ref-pop-item:hover{background:#f2f5fb}
        .lms-ref-body{flex:1;display:flex;min-height:calc(100vh - 72px)}
        .lms-ref-left{width:310px;background:#f2f5fb;border-right:1px solid #dce3ed;display:flex;flex-direction:column;height:calc(100vh - 72px);position:sticky;top:72px;flex-shrink:0;z-index:45}
        .lms-ref-course-card{margin:14px;padding:14px;background:#ffffff;border:1px solid #dce3ed;border-radius:12px}
        .lms-ref-curr-scroll{flex:1;overflow-y:auto;padding:0 12px 12px}
        .lms-ref-mod-btn{width:100%;display:flex;align-items:center;justify-content:space-between;padding:8px 8px;background:transparent;border:none;font-size:13px;font-weight:700;color:#101b34;cursor:pointer;text-align:left}
        .lms-ref-lesson-btn{width:100%;display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:9px;border:none;background:transparent;font-size:13px;color:#334155;cursor:pointer;transition:background .15s}
        .lms-ref-lesson-btn:hover{background:rgba(36,99,216,0.06)}
        .lms-ref-lesson-btn.active{background:#eaf1ff;color:#101b34;font-weight:700}
        .lms-ref-check-circle{width:18px;height:18px;border-radius:50%;background:#169b75;color:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
        .lms-ref-play-circle{width:18px;height:18px;border-radius:50%;background:#2463d8;color:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
        .lms-ref-empty-circle{width:17px;height:17px;border-radius:50%;border:1.5px solid #94a3b8;flex-shrink:0}
        .lms-ref-left-foot{padding:10px 14px 14px;border-top:1px solid #dce3ed;display:flex;flex-direction:column;gap:4px}
        .lms-ref-foot-btn{width:100%;display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:8px;border:none;background:#ffffff;border:1px solid #dce3ed;font-size:13px;font-weight:600;color:#101b34;cursor:pointer;text-align:left}
        .lms-ref-center{flex:1;min-width:0;background:#ffffff;padding:28px 34px 40px;overflow-y:auto}
        .lms-ref-center-inner{max-width:820px;margin:0 auto}
        .lms-ref-lesson-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;margin-bottom:20px}
        .lms-ref-mod-badge{display:inline-block;padding:4px 10px;border-radius:999px;background:#eaf1ff;color:#2463d8;font-size:11px;font-weight:800;letter-spacing:.05em;margin-bottom:8px}
        .lms-ref-lesson-head h1{margin:0 0 6px;font-size:clamp(22px,2.4vw,28px);font-weight:800;color:#101b34;line-height:1.2}
        .lms-ref-lesson-sub{margin:0;font-size:14.5px;color:#64728a}
        .lms-ref-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
        .lms-ref-tool-btn{width:36px;height:36px;border-radius:8px;border:1px solid #dce3ed;background:#ffffff;color:#101b34;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
        .lms-ref-status-pill{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;font-size:12.5px;font-weight:700;border:1px solid #dce3ed;background:#f2f5fb;color:#64728a}
        .lms-ref-status-pill.progress{background:#eaf1ff;border-color:#c7d9ff;color:#2463d8}
        .lms-ref-status-pill.completing{background:#fffbeb;border-color:#fde68a;color:#b45309}
        .lms-ref-status-pill.done{background:#f0faf6;border-color:#a7f3d0;color:#169b75}
        .lms-ref-objective-card{background:#eaf1ff;border:1px solid #c7d9ff;border-radius:12px;padding:14px 16px;display:flex;align-items:flex-start;gap:12px;margin-bottom:20px}
        .lms-ref-obj-icon{width:34px;height:34px;border-radius:50%;background:#2463d8;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
        .lms-ref-objective-card strong{display:block;font-size:14px;color:#101b34;margin-bottom:2px}
        .lms-ref-objective-card p{margin:0;font-size:13.5px;color:#334155}
        .lms-ref-bottom-nav{margin-top:28px;padding-top:18px;border-top:1px solid #dce3ed;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
        .lms-ref-prev-btn{display:inline-flex;align-items:center;gap:7px;padding:9px 16px;border-radius:8px;border:1px solid #dce3ed;background:#f2f5fb;color:#101b34;font-size:13px;font-weight:600;cursor:pointer}
        .lms-ref-prev-btn:disabled{opacity:.5;cursor:not-allowed}
        .lms-ref-next-btn{display:inline-flex;align-items:center;gap:7px;padding:9px 18px;border-radius:8px;border:none;background:#102b65;color:#ffffff;font-size:13px;font-weight:700;cursor:pointer;text-decoration:none}
        .lms-ref-next-btn:disabled{opacity:.5;cursor:not-allowed}
        .lms-ref-bottom-progress{flex:1;min-width:160px;max-width:300px;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:#64728a;font-weight:600}
        .lms-ref-right{width:300px;background:#ffffff;border-left:1px solid #dce3ed;display:flex;flex-direction:column;height:calc(100vh - 72px);position:sticky;top:72px;flex-shrink:0}
        .lms-ref-tabs{display:grid;grid-template-columns:repeat(3,1fr);border-bottom:1px solid #dce3ed}
        .lms-ref-tabs button{padding:12px 6px;background:transparent;border:none;border-bottom:2px solid transparent;font-size:12px;font-weight:600;color:#64728a;display:inline-flex;align-items:center;justify-content:center;gap:5px;cursor:pointer}
        .lms-ref-tabs button.active{color:#2463d8;border-bottom-color:#2463d8}
        .lms-ref-right-body{flex:1;overflow-y:auto;padding:16px}
        .lms-ref-tutor-btn{width:100%;display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:9px;border:1px solid #dce3ed;background:#ffffff;font-size:13px;font-weight:600;color:#101b34;cursor:pointer}
        .lms-ref-tutor-btn:hover{background:#f2f5fb;border-color:#2463d8}
        .lms-ref-notes-area{width:100%;padding:10px 12px;border-radius:9px;border:1px solid #dce3ed;font-size:13px;line-height:1.5;resize:vertical;outline:none;font-family:inherit}
        .lms-ref-notes-area:focus{border-color:#2463d8}
        .lms-ref-mobile-btn{display:none;background:none;border:1px solid #dce3ed;border-radius:8px;padding:6px;cursor:pointer;color:#101b34}
        .lms-ref-assistant-toggle{display:none}
        @media(max-width:1180px){
          .lms-ref-right{position:fixed;right:0;top:72px;bottom:0;z-index:45;box-shadow:-8px 0 24px rgba(16,27,52,0.1)}
          .lms-ref-assistant-toggle{display:inline-flex}
        }
        @media(max-width:960px){
          .lms-ref-left{position:fixed;left:0;top:72px;bottom:0;transform:translateX(-100%);transition:transform .22s ease}
          .lms-ref-left.open{transform:translateX(0)}
          .lms-ref-mobile-btn{display:inline-flex}
          .lms-ref-head-progress,.lms-ref-search-wrap,.lms-ref-divider{display:none}
          .lms-ref-center{padding:18px 16px 32px}
        }
        @media(max-width:640px){
          .lms-ref-breadcrumb strong{max-width:130px}
        }
      `}</style>
    </div>
  );
}
