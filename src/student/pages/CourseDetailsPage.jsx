import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Globe,
  Loader2,
  Lock,
  PlayCircle,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { courseMarketplaceService } from '../../services/courseMarketplaceService';
import { courseRulesService } from '../../services/courseRulesService';
import { supabase } from '../../admin/services/supabase';
import { getAppUrl } from '../../utils/platformUrls';
import SEOHead from '../../components/SEOHead';
import { buildCourseSchema } from '../../utils/schemaBuilders';
import ProgramEnquiryModal from '../../components/ProgramEnquiryModal';
import CourseCard from '../components/CourseCard';

export default function CourseDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { session, user, isAdmin } = useAuth();

  const [course, setCourse] = useState(null);
  const [related, setRelated] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [canAccess, setCanAccess] = useState(false);
  const [openModuleIds, setOpenModuleIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [enrollSuccess, setEnrollSuccess] = useState('');
  const [enrollError, setEnrollError] = useState('');
  const [eligibility, setEligibility] = useState(null);
  const [structuredPrereqs, setStructuredPrereqs] = useState([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setEnrollSuccess('');
      setEnrollError('');
      const { data } = await courseMarketplaceService.getCourseBySlug(slug, {
        allowDraftForAdmin: isAdmin,
      });
      if (!active) return;

      setCourse(data);
      if (data?.modules?.length) {
        setOpenModuleIds({ [data.modules[0].id]: true });
      }

      if (data) {
        const [relRes, enrollRes, accessRes, eligRes, prereqRes] = await Promise.all([
          courseMarketplaceService.getRelatedCourses(data, 4),
          user?.id
            ? courseMarketplaceService.getEnrollmentForCourse(user.id, data.id, data.slug)
            : Promise.resolve({ data: null }),
          user?.id
            ? supabase.rpc('can_access_course', { p_course_id: data.id })
            : Promise.resolve({ data: false }),
          courseRulesService.checkEnrollmentEligibility(data.id),
          courseRulesService.listCoursePrerequisites(data.id),
        ]);
        if (!active) return;
        setRelated(relRes.data || []);
        setEnrollment(enrollRes.data || null);
        setCanAccess(Boolean(accessRes.data));
        setEligibility(eligRes.data || null);
        setStructuredPrereqs(prereqRes.data || []);
      }
      setLoading(false);
    };

    load();
    return () => {
      active = false;
    };
  }, [slug, user?.id, isAdmin]);

  const handleFreeEnroll = async () => {
    setEnrollError('');
    setEnrollSuccess('');

    if (!session) {
      const nextTarget = encodeURIComponent(location.pathname + location.search);
      navigate(`${getAppUrl('/signin')}?next=${nextTarget}`);
      return;
    }

    setEnrolling(true);
    const { data, error } = await courseMarketplaceService.enrollInFreeCourse(course.id);
    setEnrolling(false);

    if (error) {
      setEnrollError(error.message || 'Could not complete enrollment. Please try again.');
      return;
    }

    setEnrollment(data);
    setCanAccess(true);
    setEnrollSuccess('You are enrolled! This course is now available in My Learning.');
  };

  const toggleModule = (modId) => {
    setOpenModuleIds((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  if (loading) {
    return (
      <div className="ld-card" style={{ textAlign: 'center', padding: 48 }}>
        <Loader2 size={24} className="admin-spinner" />
        <p style={{ margin: '10px 0 0', color: '#5b6b63' }}>Loading course details...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="ld-card ld-empty-state">
        <BookOpen size={30} color="#046848" />
        <h4>Course not found</h4>
        <p>This course may be unpublished or unavailable.</p>
        <Link to={getAppUrl('/courses')} className="ld-primary-btn" style={{ width: 'auto', textDecoration: 'none' }}>
          Back to Explore Courses
        </Link>
      </div>
    );
  }

  const outcomes = Array.isArray(course.learning_outcomes) ? course.learning_outcomes : [];
  const prerequisites = Array.isArray(course.prerequisites) ? course.prerequisites : [];
  const skills = Array.isArray(course.skills) ? course.skills : [];
  const technologies = Array.isArray(course.technologies) ? course.technologies : [];
  const modules = Array.isArray(course.modules) ? course.modules : [];
  const totalLessons = modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);

  const isPubliclyIndexable =
    course.publication_status === 'published' &&
    (course.visibility || 'public') === 'public';

  const robotsDirective = isPubliclyIndexable
    ? `${course.seo_index !== false ? 'index' : 'noindex'}, ${course.seo_follow !== false ? 'follow' : 'nofollow'}`
    : 'noindex, nofollow';

  const seoTitle =
    (isPubliclyIndexable && course.seo_title?.trim()) ||
    `${course.title} | LearnDepth Academy`;
  const seoDescription =
    (isPubliclyIndexable && course.seo_description?.trim()) ||
    course.short_description ||
    '';
  const seoCanonical =
    (isPubliclyIndexable && course.canonical_url?.trim()) ||
    `https://learndepthacademy.com/courses/${course.slug}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        canonicalUrl={seoCanonical}
        robots={robotsDirective}
        ogTitle={isPubliclyIndexable ? course.og_title?.trim() || seoTitle : seoTitle}
        ogDescription={isPubliclyIndexable ? course.og_description?.trim() || seoDescription : seoDescription}
        ogImage={(isPubliclyIndexable && course.og_image_url?.trim()) || course.thumbnail_url || '/logo.svg'}
        twitterTitle={isPubliclyIndexable ? course.twitter_title?.trim() || course.og_title?.trim() || seoTitle : seoTitle}
        twitterDescription={isPubliclyIndexable ? course.twitter_description?.trim() || course.og_description?.trim() || seoDescription : seoDescription}
        twitterImage={(isPubliclyIndexable && (course.twitter_image_url?.trim() || course.og_image_url?.trim())) || course.thumbnail_url || '/logo.svg'}
        schema={isPubliclyIndexable ? buildCourseSchema(course) : undefined}
      />
      <div>
        <Link
          to={getAppUrl('/courses')}
          className="ld-link"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}
        >
          <ArrowLeft size={14} /> Back to Explore Courses
        </Link>
      </div>

      {/* Hero Section */}
      <section
        style={{
          background:
            'radial-gradient(circle at 85% 20%, rgba(213, 238, 105, 0.16), transparent 45%), linear-gradient(145deg, #004e35 0%, #00291b 100%)',
          color: '#ffffff',
          borderRadius: 16,
          padding: '28px 30px',
          display: 'grid',
          gridTemplateColumns: course.thumbnail_url ? '1.35fr 1fr' : '1fr',
          gap: 24,
          alignItems: 'center',
        }}
        className="ld-course-hero-grid"
      >
        <div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 999,
                background: 'rgba(213, 238, 105, 0.16)',
                color: '#d5ee69',
              }}
            >
              {course.category?.name || 'Course'}
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 999,
                background: 'rgba(255, 255, 255, 0.14)',
                color: '#ffffff',
              }}
            >
              {course.difficulty_level}
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 999,
                background: course.access_type === 'free' ? '#d5ee69' : 'rgba(255,255,255,0.2)',
                color: course.access_type === 'free' ? '#00291b' : '#ffffff',
                textTransform: 'uppercase',
              }}
            >
              {course.access_type === 'coming_soon' ? 'Coming Soon' : course.access_type}
            </span>
          </div>

          <h1 style={{ margin: '0 0 10px', fontSize: 'clamp(24px, 3vw, 32px)', color: '#ffffff' }}>
            {course.title}
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: 15, lineHeight: 1.6, color: '#d0e7dc' }}>
            {course.full_description || course.short_description}
          </p>

          <div
            style={{
              display: 'flex',
              gap: 18,
              flexWrap: 'wrap',
              fontSize: 13,
              color: '#e6f4ee',
              marginBottom: 20,
            }}
          >
            {course.duration && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Clock size={15} color="#d5ee69" /> {course.duration}
              </span>
            )}
            {course.instructor_name && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <User size={15} color="#d5ee69" /> {course.instructor_name}
              </span>
            )}
            {modules.length > 0 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <BookOpen size={15} color="#d5ee69" /> {modules.length} Modules · {totalLessons}{' '}
                Lessons
              </span>
            )}
          </div>

          {enrollError && <div className="ld-alert error">{enrollError}</div>}
          {enrollSuccess && <div className="ld-alert success">{enrollSuccess}</div>}

          {/* Enrollment / Purchase / Membership CTA */}
          {(enrollment || canAccess) ? (
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <Link
                to={getAppUrl(`/courses/${course.slug}/learn`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '11px 22px',
                  borderRadius: 10,
                  background: '#d5ee69',
                  color: '#00291b',
                  fontWeight: 700,
                  fontSize: 14,
                  textDecoration: 'none',
                }}
              >
                <PlayCircle size={17} />{' '}
                {enrollment?.progress_percent > 0 ? 'Continue Learning' : 'Start Learning'}
              </Link>
              <Link
                to={getAppUrl('/my-learning')}
                style={{
                  color: '#e6f4ee',
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: 'underline',
                }}
              >
                Go to My Learning ({enrollment?.progress_percent || 0}%)
              </Link>
            </div>
          ) : course.access_type === 'free' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
              {eligibility && !eligibility.eligible && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'rgba(254, 226, 226, 0.14)',
                    border: '1px solid rgba(254, 202, 202, 0.4)',
                    color: '#fee2e2',
                    fontSize: 13,
                    maxWidth: 520,
                  }}
                >
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Lock size={14} /> {eligibility.reason}
                  </div>
                  {Array.isArray(eligibility.missing_prerequisites) &&
                    eligibility.missing_prerequisites.length > 0 && (
                      <div style={{ marginTop: 6, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {eligibility.missing_prerequisites.map((mp) => (
                          <Link
                            key={mp.course_id}
                            to={getAppUrl(`/courses/${mp.slug}`)}
                            style={{
                              color: '#d5ee69',
                              textDecoration: 'underline',
                              fontWeight: 600,
                              fontSize: 12,
                            }}
                          >
                            {mp.title} ({mp.min_progress_percent}% required)
                          </Link>
                        ))}
                      </div>
                    )}
                </div>
              )}

              <button
                type="button"
                onClick={handleFreeEnroll}
                disabled={enrolling || (eligibility && !eligibility.eligible && Boolean(session))}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '12px 24px',
                  borderRadius: 10,
                  border: 'none',
                  background:
                    eligibility && !eligibility.eligible && session ? 'rgba(255,255,255,0.22)' : '#d5ee69',
                  color: eligibility && !eligibility.eligible && session ? '#e2e8f0' : '#00291b',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: eligibility && !eligibility.eligible && session ? 'not-allowed' : 'pointer',
                }}
              >
                {enrolling ? (
                  <>
                    <Loader2 size={16} /> Enrolling...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} /> Enroll Now — Free
                  </>
                )}
              </button>

              {structuredPrereqs.length > 0 && (
                <div style={{ fontSize: 12, color: '#cfe4da' }}>
                  Prerequisites ({course.prerequisite_mode === 'any' ? 'Any one' : 'All required'}):{' '}
                  {structuredPrereqs.map((sp, i) => (
                    <span key={sp.id}>
                      {i > 0 ? ', ' : ''}
                      <Link
                        to={getAppUrl(`/courses/${sp.prerequisite_course?.slug || ''}`)}
                        style={{ color: '#d5ee69', textDecoration: 'underline' }}
                      >
                        {sp.prerequisite_course?.title}
                      </Link>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : course.access_type === 'paid' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
              {course.price !== null && course.price !== undefined && Number(course.price) > 0 && (
                <div style={{ fontSize: 20, fontWeight: 700, color: '#d5ee69' }}>
                  {course.currency || 'INR'} {course.price}
                </div>
              )}
              <button
                type="button"
                onClick={() => setIsEnquiryOpen(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '12px 24px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#d5ee69',
                  color: '#00291b',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                <Sparkles size={16} /> Enquire About This Course
              </button>
              <span style={{ fontSize: 12, color: '#cfe4da' }}>
                Contact our team to discuss enrollment and payment options.
              </span>
            </div>
          ) : course.access_type === 'membership' ? (
            <Link
              to={getAppUrl('/plans')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '11px 20px',
                borderRadius: 10,
                background: '#d5ee69',
                color: '#00291b',
                fontWeight: 700,
                fontSize: 13,
                textDecoration: 'none',
              }}
            >
              <Lock size={15} /> Included in Membership · View Plans
            </Link>
          ) : (
            <button
              type="button"
              disabled
              style={{
                padding: '11px 20px',
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(255,255,255,0.1)',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              Coming Soon
            </button>
          )}
        </div>

        {course.thumbnail_url && (
          <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.18)' }}>
            <img
              src={course.thumbnail_url}
              alt={course.title}
              style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }}
            />
          </div>
        )}
      </section>

      {/* Main Content + Course Info Sidebar */}
      <div className="ld-dash-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* What You Will Learn */}
          {outcomes.length > 0 && (
            <section className="ld-card">
              <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>What You Will Learn</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
                {outcomes.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14 }}>
                    <CheckCircle2 size={17} color="#046848" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Prerequisites */}
          {prerequisites.length > 0 && (
            <section className="ld-card">
              <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Course Prerequisites</h2>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, color: '#374151' }}>
                {prerequisites.map((req, idx) => (
                  <li key={idx}>{req}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Curriculum */}
          <section className="ld-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Course Curriculum</h2>
              <span style={{ fontSize: 12, color: '#5b6b63' }}>
                {modules.length} Modules · {totalLessons} Lessons
              </span>
            </div>

            {modules.length === 0 ? (
              <div className="ld-empty-state">
                <p style={{ margin: 0 }}>
                  Detailed module syllabus is being finalized and will appear here soon.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {modules.map((mod, idx) => {
                  const isOpen = Boolean(openModuleIds[mod.id]);
                  const lessons = mod.lessons || [];
                  return (
                    <div
                      key={mod.id}
                      style={{
                        border: '1px solid var(--ld-border)',
                        borderRadius: 10,
                        overflow: 'hidden',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleModule(mod.id)}
                        style={{
                          width: '100%',
                          padding: '13px 16px',
                          background: '#f8faf9',
                          border: 'none',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 12,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {isOpen ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
                          <div>
                            <strong style={{ display: 'block', fontSize: 14, color: '#0f1f18' }}>
                              Module {idx + 1}: {mod.title}
                            </strong>
                            {mod.description && (
                              <span style={{ fontSize: 12, color: '#5b6b63' }}>
                                {mod.description}
                              </span>
                            )}
                          </div>
                        </div>
                        <span style={{ fontSize: 12, color: '#5b6b63', whiteSpace: 'nowrap' }}>
                          {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
                        </span>
                      </button>

                      {isOpen && (
                        <div style={{ padding: '10px 16px', background: '#ffffff' }}>
                          {lessons.length === 0 ? (
                            <p style={{ margin: 0, fontSize: 13, color: '#6b7b73' }}>
                              Lessons coming soon.
                            </p>
                          ) : (
                            <ul
                              style={{
                                listStyle: 'none',
                                padding: 0,
                                margin: 0,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 8,
                              }}
                            >
                              {lessons.map((lesson) => (
                                <li
                                  key={lesson.id}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'flex-start',
                                    gap: 10,
                                    padding: '8px 0',
                                    borderBottom: '1px solid #f1f5f3',
                                    fontSize: 13,
                                  }}
                                >
                                  <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                                    {lesson.lesson_type === 'video' ? (
                                      <PlayCircle size={15} color="#046848" style={{ marginTop: 2 }} />
                                    ) : (
                                      <FileText size={15} color="#046848" style={{ marginTop: 2 }} />
                                    )}
                                    <div>
                                      <strong style={{ display: 'block', color: '#0f1f18' }}>
                                        {lesson.title}
                                      </strong>
                                      {lesson.description && (
                                        <span style={{ fontSize: 12, color: '#5b6b63' }}>
                                          {lesson.description}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <span style={{ fontSize: 11, color: '#6b7b73', textTransform: 'capitalize' }}>
                                    {lesson.duration || lesson.lesson_type}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar: Course Information */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section className="ld-card">
            <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>Course Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#5b6b63' }}>Level</span>
                <strong>{course.difficulty_level}</strong>
              </div>
              {course.duration && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#5b6b63' }}>Duration</span>
                  <strong>{course.duration}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#5b6b63' }}>Format</span>
                <strong>{course.course_format || 'Self-Paced'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#5b6b63' }}>Language</span>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Globe size={13} /> {course.language || 'English'}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#5b6b63' }}>Certificate</span>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Award size={13} color="#046848" />{' '}
                  {course.certificate_available && course.certificate_rules?.enabled !== false
                    ? 'Included'
                    : 'Not Included'}
                </strong>
              </div>
            </div>

            {course.certificate_available && course.certificate_rules?.enabled !== false && (
              <div
                style={{
                  marginTop: 14,
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: '#f8faf9',
                  border: '1px solid var(--ld-border)',
                  fontSize: 12.5,
                }}
              >
                <div style={{ fontWeight: 700, color: '#0f1f18', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Award size={14} color="#046848" /> Certificate Eligibility
                </div>
                <ul style={{ margin: 0, paddingLeft: 16, color: '#475569', display: 'grid', gap: 4 }}>
                  <li>
                    Complete at least {course.certificate_rules?.min_progress_percent ?? 100}% of required lessons
                  </li>
                  {(course.completion_rules?.require_quizzes_passed ?? true) && (
                    <li>
                      Pass required quizzes (min {course.certificate_rules?.min_score_percent ?? 60}% score)
                    </li>
                  )}
                  {course.completion_rules?.require_exercises_completed && (
                    <li>Complete all required practical exercises</li>
                  )}
                  {(course.require_project_approval ||
                    course.certificate_rules?.require_project_approval ||
                    course.completion_rules?.require_projects_approved) && (
                    <li>Submit and get approval on required course projects</li>
                  )}
                  <li>
                    Issuance:{' '}
                    {course.certificate_rules?.auto_issue === false
                      ? 'Admin approval after eligibility'
                      : 'Automatic upon eligibility'}
                  </li>
                </ul>
                {enrollment && (
                  <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--ld-border)', fontWeight: 600, color: enrollment.certificate_eligible ? '#046848' : '#5b6b63' }}>
                    {enrollment.certificate_eligible
                      ? course.certificate_rules?.auto_issue === false
                        ? 'Status: Eligible — Pending Admin Approval'
                        : 'Status: Eligible — Claim in Certificates'
                      : `Your Progress: ${enrollment.progress_percent || 0}% completed`}
                  </div>
                )}
              </div>
            )}

            {skills.length > 0 && (
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--ld-border)' }}>
                <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#5b6b63', marginBottom: 8 }}>
                  Skills Covered
                </span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {skills.map((s) => (
                    <span
                      key={s}
                      style={{
                        fontSize: 12,
                        padding: '4px 9px',
                        borderRadius: 999,
                        background: '#f1f5f3',
                        color: '#24362e',
                      }}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {technologies.length > 0 && (
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--ld-border)' }}>
                <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#5b6b63', marginBottom: 8 }}>
                  Technologies
                </span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {technologies.map((t) => (
                    <span
                      key={t}
                      style={{
                        fontSize: 12,
                        padding: '4px 9px',
                        borderRadius: 999,
                        background: '#e6f4ee',
                        color: '#046848',
                        fontWeight: 600,
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Related Courses */}
      {related.length > 0 && (
        <section style={{ marginTop: 8 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 19 }}>Related Courses</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
              gap: 16,
            }}
          >
            {related.map((item) => (
              <CourseCard key={item.id} course={item} />
            ))}
          </div>
        </section>
      )}

      <ProgramEnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        selectedProgramId={course.slug}
        selectedProgramName={course.title}
        programsList={[{ id: course.slug, title: course.title }]}
      />

      <style>{`
        @media (max-width: 820px) {
          .ld-course-hero-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
