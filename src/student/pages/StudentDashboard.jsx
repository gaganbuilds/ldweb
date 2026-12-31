import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FolderKanban,
  GraduationCap,
  PlayCircle,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { studentService } from '../../services/studentService';
import { courseMarketplaceService } from '../../services/courseMarketplaceService';
import { lmsService } from '../../services/lmsService';
import { phase4Service } from '../../services/phase4Service';
import { membershipService } from '../../services/membershipService';
import { getAppUrl } from '../../utils/platformUrls';

function formatRelativeTime(iso) {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Recently';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [myEnquiries, setMyEnquiries] = useState([]);
  const [learningSummary, setLearningSummary] = useState({
    completedLessonsCount: 0,
    recentLessons: [],
    recentAttempts: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showAnnouncements, setShowAnnouncements] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const [enrollRes, projRes, certRes, annRes, sumRes, enqRes] = await Promise.all([
          courseMarketplaceService.getMyLearningEnrollments(user?.id),
          phase4Service.getStudentProjects(user?.id),
          phase4Service.getStudentCertificates(user?.id),
          studentService.getPublishedAnnouncements(),
          lmsService.getStudentLearningSummary(user?.id),
          membershipService.getMyMembershipEnquiries(),
        ]);
        if (!mounted) return;
        setEnrollments(enrollRes?.data || []);
        setProjects(projRes?.data || []);
        setCertificates(certRes?.data || []);
        setAnnouncements(annRes?.data || []);
        setLearningSummary(
          sumRes || { completedLessonsCount: 0, recentLessons: [], recentAttempts: [] }
        );
        setMyEnquiries(enqRes?.data || []);
      } catch (err) {
        if (!mounted) return;
        setLoadError(err?.message || 'Unable to load dashboard data right now.');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [user?.id, profile?.email, user?.email]);

  const fullName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Learner';
  const firstName = (fullName.trim().split(/\s+/)[0] || 'Learner').toUpperCase();

  const uniqueEnrollments = useMemo(() => {
    const list = [];
    const seen = new Set();
    for (const e of enrollments) {
      if (e.course_slug && !seen.has(e.course_slug)) {
        seen.add(e.course_slug);
        list.push(e);
      }
    }
    return list;
  }, [enrollments]);

  const inProgressCourses = uniqueEnrollments.filter(
    (e) => e.status === 'enrolled' || e.status === 'in_progress'
  );
  const primaryCourse = inProgressCourses[0] || uniqueEnrollments[0] || null;

  const overallProgress = useMemo(() => {
    if (uniqueEnrollments.length === 0) return 0;
    const sum = uniqueEnrollments.reduce((acc, e) => acc + Number(e.progress_percent || 0), 0);
    return Math.round(sum / uniqueEnrollments.length);
  }, [uniqueEnrollments]);

  const primaryLearnHref = primaryCourse
    ? getAppUrl(
        `/courses/${primaryCourse.course_slug}/learn${
          primaryCourse.last_lesson_id ? `?lesson=${primaryCourse.last_lesson_id}` : ''
        }`
      )
    : getAppUrl('/courses');

  const recentActivities = useMemo(() => {
    const items = [];
    (learningSummary.recentLessons || []).forEach((rl) => {
      items.push({
        id: `les-${rl.id}`,
        type: 'lesson',
        text: `Completed: ${rl.lesson?.title || rl.course?.title || 'Lesson'}`,
        at: rl.completed_at || rl.updated_at,
        color: '#079b7a',
      });
    });
    (learningSummary.recentAttempts || []).forEach((qa) => {
      items.push({
        id: `quiz-${qa.id}`,
        type: 'quiz',
        text: `${qa.passed ? 'Passed' : 'Attempted'} Quiz: ${qa.quiz?.title || 'Assessment'} (${Math.round(qa.score_percent || 0)}%)`,
        at: qa.submitted_at,
        color: '#3478f6',
      });
    });
    (certificates || []).forEach((cert) => {
      items.push({
        id: `cert-${cert.id}`,
        type: 'cert',
        text: `Earned Certificate: ${cert.certificate_title || cert.course?.title || 'Course'}`,
        at: cert.issued_date,
        color: '#f59e0b',
      });
    });
    (projects || []).forEach((p) => {
      if (p.submission?.submitted_at) {
        items.push({
          id: `proj-${p.id}`,
          type: 'project',
          text: `Project (${p.submission.status}): ${p.title}`,
          at: p.submission.submitted_at,
          color: '#8b5cf6',
        });
      }
    });
    return items
      .filter((x) => x.at)
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 4);
  }, [learningSummary, certificates, projects]);

  const pendingEnquiry = myEnquiries.find((enq) =>
    ['new', 'reviewing', 'contacted', 'interested'].includes(enq.status)
  );

  // Circular progress SVG values
  const ringR = 46;
  const ringC = 2 * Math.PI * ringR;
  const ringDash = (overallProgress / 100) * ringC;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {loadError && (
        <div className="ld-alert error" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertCircle size={17} />
          <span>{loadError}</span>
        </div>
      )}

      {pendingEnquiry && (
        <div
          style={{
            padding: '10px 16px',
            borderRadius: 12,
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            fontSize: 13,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span>
            <strong>Membership Enquiry ({pendingEnquiry.enquiry_ref}):</strong> Our team is reviewing your request for{' '}
            <strong>{pendingEnquiry.plan_name_snapshot}</strong>.
          </span>
          <Link to={getAppUrl('/plans')} style={{ color: '#046848', fontWeight: 700, textDecoration: 'underline' }}>
            View Status →
          </Link>
        </div>
      )}

      {/* Main 2-Column Dashboard Grid (70% / 30%) */}
      <div className="ld-dash-ref-grid">
        {/* LEFT COLUMN */}
        <div className="ld-dash-ref-col">
          {/* 1. Welcome Hero Banner */}
          <section className="ld-hero-ref">
            <div>
              <div className="ld-hero-ref-eyebrow">WELCOME BACK, {firstName}!</div>
              <h1>
                Keep Learning,
                <br />
                Keep <span>Growing</span>
              </h1>
              <p>Your journey to become a skilled professional continues here.</p>
              <Link to={primaryLearnHref} className="ld-hero-ref-cta">
                <span>{primaryCourse ? 'Continue Learning' : 'Explore Courses'}</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            {/* Clean Inline EdTech SVG Illustration */}
            <div style={{ display: 'flex', justifyContent: 'center' }} aria-hidden="true">
              <svg viewBox="0 0 240 165" style={{ width: '100%', maxWidth: 230, height: 'auto' }}>
                <defs>
                  <linearGradient id="ldLaptopGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#1e3a5f" />
                    <stop offset="100%" stopColor="#0f2744" />
                  </linearGradient>
                  <linearGradient id="ldScreenGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#079b7a" />
                    <stop offset="100%" stopColor="#4ee0b5" />
                  </linearGradient>
                </defs>
                {/* Laptop Screen */}
                <rect x="44" y="34" width="152" height="92" rx="10" fill="url(#ldLaptopGrad)" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <rect x="54" y="44" width="132" height="72" rx="6" fill="url(#ldScreenGrad)" />
                {/* Play triangle */}
                <circle cx="120" cy="80" r="18" fill="rgba(255,255,255,0.22)" />
                <polygon points="115,71 131,80 115,89" fill="#ffffff" />
                {/* Laptop Base */}
                <path d="M26 128 L214 128 L202 144 L38 144 Z" fill="#1e293b" stroke="rgba(255,255,255,0.18)" />
                {/* Graduation Cap */}
                <polygon points="168,14 210,28 168,42 126,28" fill="#0b1930" stroke="#4ee0b5" strokeWidth="1.5" />
                <rect x="148" y="34" width="40" height="12" rx="4" fill="#14213d" />
                {/* Floating Code Badge */}
                <rect x="16" y="46" width="38" height="24" rx="6" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.28)" />
                <text x="35" y="62" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">&lt;/&gt;</text>
              </svg>
            </div>
          </section>

          {/* 2. My Learning Progress Card */}
          <section className="ld-ref-card">
            <div className="ld-ref-card-head">
              <h2 className="ld-ref-card-title">
                <GraduationCap size={20} color="#079b7a" />
                <span>My Learning Progress</span>
              </h2>
              <Link to={getAppUrl('/my-learning')} className="ld-ref-card-link">
                View Details <ArrowRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div style={{ padding: 20, color: '#64748b', fontSize: 13 }}>Loading your learning progress...</div>
            ) : !primaryCourse ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                <p style={{ margin: 0, fontSize: 13.5, color: '#66758b' }}>
                  You have not enrolled in a course yet. Start a free path to track your progress here.
                </p>
                <Link to={getAppUrl('/courses')} className="ld-card-btn-primary">
                  Explore Courses →
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
                {/* Circular Ring */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                  <svg width="112" height="112" viewBox="0 0 112 112" aria-label={`Overall progress ${overallProgress}%`}>
                    <circle cx="56" cy="56" r={ringR} fill="none" stroke="#e5eaf2" strokeWidth="10" />
                    <circle
                      cx="56"
                      cy="56"
                      r={ringR}
                      fill="none"
                      stroke="#079b7a"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${ringDash} ${ringC - ringDash}`}
                      transform="rotate(-90 56 56)"
                      style={{ transition: 'stroke-dasharray 0.6s ease' }}
                    />
                    <text x="56" y="61" textAnchor="middle" fontSize="22" fontWeight="800" fill="currentColor">
                      {overallProgress}%
                    </text>
                  </svg>
                  <span style={{ fontSize: 11.5, color: '#66758b', fontWeight: 600, marginTop: 2 }}>
                    Overall Progress
                  </span>
                </div>

                {/* Active Course Progress */}
                <div style={{ flex: 1, minWidth: 220, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                      {primaryCourse.course?.thumbnail_url ? (
                        <img
                          src={primaryCourse.course.thumbnail_url}
                          alt={primaryCourse.course_title}
                          style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                        />
                      ) : (
                        <div style={{ width: 46, height: 46, borderRadius: 10, background: '#e6f4ee', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#079b7a' }}>
                          <BookOpen size={20} />
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15, color: '#14213d' }}>
                          {primaryCourse.course_title}
                        </div>
                        <div style={{ fontSize: 12, color: '#66758b', marginTop: 2 }}>
                          {primaryCourse.progress_percent || 0}% completed
                          {primaryCourse.course?.duration ? ` · ${primaryCourse.course.duration}` : ''}
                        </div>
                      </div>
                    </div>
                    <div style={{ height: 8, background: '#e5eaf2', borderRadius: 999, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${primaryCourse.progress_percent || 0}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #079b7a 0%, #4ee0b5 100%)',
                          transition: 'width 0.5s ease',
                        }}
                      />
                    </div>
                  </div>

                  <Link
                    to={primaryLearnHref}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '10px 18px',
                      borderRadius: 10,
                      background: '#006b55',
                      color: '#ffffff',
                      fontSize: 13,
                      fontWeight: 700,
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Continue Learning <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </section>

          {/* 3. Continue Where You Left Off Card */}
          <section className="ld-ref-card">
            <div className="ld-ref-card-head">
              <h2 className="ld-ref-card-title">
                <Star size={19} color="#f59e0b" fill="#f59e0b" />
                <span>Continue Where You Left Off</span>
              </h2>
              <Link to={getAppUrl('/my-learning')} className="ld-ref-card-link">
                View All <ArrowRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div style={{ padding: 14, color: '#64748b', fontSize: 13 }}>Checking recent lessons...</div>
            ) : !primaryCourse ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <p style={{ margin: 0, fontSize: 13.5, color: '#66758b' }}>
                  No recent lesson history yet. Browse our catalog to begin your first lesson.
                </p>
                <Link to={getAppUrl('/courses')} className="ld-card-btn-outline">
                  Browse Courses
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 220 }}>
                  {primaryCourse.course?.thumbnail_url ? (
                    <img
                      src={primaryCourse.course.thumbnail_url}
                      alt={primaryCourse.course_title}
                      style={{ width: 96, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{ width: 96, height: 64, borderRadius: 10, background: '#e6f4ee', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#079b7a', flexShrink: 0 }}>
                      <PlayCircle size={26} />
                    </div>
                  )}
                  <div>
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: '#e0f2fe',
                        color: '#0369a1',
                        marginBottom: 4,
                      }}
                    >
                      {primaryCourse.last_lesson_id ? 'Resume Lesson' : 'Next Up'}
                    </span>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#14213d' }}>
                      {primaryCourse.course_title}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, fontSize: 12, color: '#66758b' }}>
                      {primaryCourse.course?.duration && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} /> {primaryCourse.course.duration}
                        </span>
                      )}
                      <span
                        style={{
                          padding: '1px 7px',
                          borderRadius: 999,
                          background: '#dcfce7',
                          color: '#15803d',
                          fontWeight: 600,
                        }}
                      >
                        {primaryCourse.status === 'completed' ? 'Completed' : 'In Progress'}
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  to={primaryLearnHref}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '10px 18px',
                    borderRadius: 10,
                    background: '#006b55',
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Resume Lesson <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </section>

          {/* 4. Bottom 4 Feature Cards */}
          <div className="ld-feature-ref-grid">
            <Link
              to={getAppUrl('/projects')}
              className="ld-feature-ref-card"
              style={{ background: '#f5f3ff', borderColor: '#e9d5ff' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div className="ld-feature-ref-icon" style={{ background: '#8b5cf6', color: '#ffffff' }}>
                  <FolderKanban size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: '#14213d' }}>My Projects</div>
                  <div style={{ fontSize: 11.5, color: '#66758b' }}>Build real-world projects</div>
                </div>
              </div>
              <ArrowRight size={14} color="#6d28d9" />
            </Link>

            <Link
              to={getAppUrl('/certificates')}
              className="ld-feature-ref-card"
              style={{ background: '#ecfdf5', borderColor: '#bbf7d0' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div className="ld-feature-ref-icon" style={{ background: '#079b7a', color: '#ffffff' }}>
                  <Award size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: '#14213d' }}>Certificates</div>
                  <div style={{ fontSize: 11.5, color: '#66758b' }}>Showcase your skills</div>
                </div>
              </div>
              <ArrowRight size={14} color="#046848" />
            </Link>

            <button
              type="button"
              onClick={() => setShowAnnouncements(true)}
              className="ld-feature-ref-card"
              style={{ background: '#fffbeb', borderColor: '#fde68a', cursor: 'pointer', textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div className="ld-feature-ref-icon" style={{ background: '#f59e0b', color: '#ffffff' }}>
                  <Bell size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: '#14213d' }}>
                    Announcements {announcements.length > 0 ? `(${announcements.length})` : ''}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#66758b' }}>Stay updated</div>
                </div>
              </div>
              <ArrowRight size={14} color="#b45309" />
            </button>

            <Link
              to={getAppUrl('/courses')}
              className="ld-feature-ref-card"
              style={{ background: '#eff6ff', borderColor: '#bfdbfe' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div className="ld-feature-ref-icon" style={{ background: '#3478f6', color: '#ffffff' }}>
                  <BookOpen size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: '#14213d' }}>Course Resources</div>
                  <div style={{ fontSize: 11.5, color: '#66758b' }}>Access study materials</div>
                </div>
              </div>
              <ArrowRight size={14} color="#1d4ed8" />
            </Link>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="ld-dash-ref-col">
          {/* 1. Three Separate Learning Statistics Cards */}
          <div className="ld-stats-ref-row">
            <div className="ld-stat-ref-card">
              <div className="ld-stat-ref-icon" style={{ background: '#e6f7f2', color: '#079b7a' }}>
                <GraduationCap size={19} />
              </div>
              <div className="ld-stat-ref-val">{loading ? '—' : uniqueEnrollments.length}</div>
              <div className="ld-stat-ref-label">Courses Enrolled</div>
            </div>

            <div className="ld-stat-ref-card">
              <div className="ld-stat-ref-icon" style={{ background: '#eff6ff', color: '#3478f6' }}>
                <ClipboardCheck size={19} />
              </div>
              <div className="ld-stat-ref-val">
                {loading ? '—' : learningSummary.completedLessonsCount}
              </div>
              <div className="ld-stat-ref-label">Lessons Completed</div>
            </div>

            <div className="ld-stat-ref-card">
              <div className="ld-stat-ref-icon" style={{ background: '#f5f3ff', color: '#8b5cf6' }}>
                <Award size={19} />
              </div>
              <div className="ld-stat-ref-val">{loading ? '—' : certificates.length}</div>
              <div className="ld-stat-ref-label">Certificates Earned</div>
            </div>
          </div>

          {/* 2. Achievement Card */}
          <section className="ld-achievement-ref-card">
            <svg viewBox="0 0 80 80" style={{ width: 68, height: 68, flexShrink: 0 }} aria-hidden="true">
              <circle cx="40" cy="40" r="36" fill="rgba(245, 158, 11, 0.14)" />
              <path d="M24 22 H56 V36 C56 46 49 53 40 53 C31 53 24 46 24 36 Z" fill="#f59e0b" />
              <path d="M24 26 H17 C17 35 20 40 25 40" fill="none" stroke="#d97706" strokeWidth="3" />
              <path d="M56 26 H63 C63 35 60 40 55 40" fill="none" stroke="#d97706" strokeWidth="3" />
              <rect x="36" y="53" width="8" height="9" fill="#d97706" />
              <rect x="28" y="61" width="24" height="6" rx="3" fill="#b45309" />
              <polygon points="40,28 42.5,33 48,33.8 44,37.6 45,43 40,40.3 35,43 36,37.6 32,33.8 37.5,33" fill="#fef3c7" />
            </svg>
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 800, color: '#14213d' }}>
                {certificates.length > 0 || learningSummary.completedLessonsCount > 0
                  ? "You're doing great!"
                  : 'Start Your Journey!'}
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#475569', lineHeight: 1.45 }}>
                {certificates.length > 0
                  ? `You've earned ${certificates.length} certificate(s) and completed ${learningSummary.completedLessonsCount} lesson(s).`
                  : 'Complete lessons and projects to reach your learning goals and earn certificates.'}
              </p>
              <Link
                to={getAppUrl('/certificates')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 999,
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  color: '#14213d',
                  fontSize: 12,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                View Achievements <ArrowRight size={13} />
              </Link>
            </div>
          </section>

          {/* 3. Recent Activity Card */}
          <section className="ld-ref-card">
            <div className="ld-ref-card-head">
              <h2 className="ld-ref-card-title">
                <Zap size={18} color="#3478f6" />
                <span>Recent Activity</span>
              </h2>
              <Link to={getAppUrl('/my-learning')} className="ld-ref-card-link">
                View All <ArrowRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div style={{ fontSize: 13, color: '#64748b' }}>Loading activity...</div>
            ) : recentActivities.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: '#66758b' }}>
                No learning activity recorded yet. Start a lesson or quiz to see your timeline here.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, position: 'relative' }}>
                {recentActivities.map((act) => (
                  <div key={act.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
                    <span
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        background: act.color,
                        color: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: 1,
                      }}
                    >
                      <CheckCircle2 size={14} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#14213d' }}>{act.text}</div>
                      <div style={{ fontSize: 11.5, color: '#66758b', marginTop: 1 }}>
                        {formatRelativeTime(act.at)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Announcements Modal */}
      {showAnnouncements && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 25, 48, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1200,
            padding: 16,
          }}
        >
          <div className="ld-ref-card" style={{ maxWidth: 480, width: '100%', maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Academy Announcements</h3>
              <button
                type="button"
                onClick={() => setShowAnnouncements(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            {announcements.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>No announcements posted yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {announcements.map((a) => (
                  <div key={a.id} style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#079b7a' }}>{a.title}</div>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#334155' }}>{a.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
