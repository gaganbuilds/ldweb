import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Calendar, CheckCircle2, Clock } from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { courseMarketplaceService } from '../../services/courseMarketplaceService';
import { getAppUrl } from '../../utils/platformUrls';

const STATUS_TABS = [
  { key: 'all', label: 'All Courses' },
  { key: 'active', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

export default function MyLearningPage() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    courseMarketplaceService.getMyLearningEnrollments(user?.id).then(({ data }) => {
      if (!active) return;
      setEnrollments(data || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const filtered = enrollments.filter((item) => {
    if (activeTab === 'active') return item.status === 'enrolled' || item.status === 'in_progress';
    if (activeTab === 'completed') return item.status === 'completed';
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 14,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>My Learning</h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--ld-muted)' }}>
            Access your enrolled LearnDepth Academy courses and track your learning status.
          </p>
        </div>

        <Link
          to={getAppUrl('/courses')}
          className="ld-secondary-btn"
        >
          Explore More Courses <ArrowRight size={14} />
        </Link>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '8px 16px',
              borderRadius: 999,
              border: '1px solid var(--ld-border)',
              background: activeTab === tab.key ? '#004E35' : '#ffffff',
              color: activeTab === tab.key ? '#ffffff' : '#24362e',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="ld-card" style={{ padding: 32, textAlign: 'center', color: '#5b6b63' }}>
          Loading your enrolled courses...
        </div>
      ) : filtered.length === 0 ? (
        <div className="ld-card ld-empty-state">
          <BookOpen size={30} color="#046848" />
          <h4>
            {enrollments.length === 0
              ? 'You have not enrolled in any courses yet'
              : 'No courses in this tab'}
          </h4>
          <p>
            {enrollments.length === 0
              ? 'Explore our free introductory courses and career tracks to start learning today.'
              : 'Switch tabs or explore more courses to add to your learning list.'}
          </p>
          <Link
            to={getAppUrl('/courses')}
            className="ld-primary-btn"
            style={{ width: 'auto', textDecoration: 'none' }}
          >
            Explore Courses <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 16,
          }}
        >
          {filtered.map((item) => {
            const course = item.course;
            const courseHref = getAppUrl(`/courses/${item.course_slug}`);
            const statusLabel =
              item.status === 'completed'
                ? 'Completed'
                : item.status === 'in_progress'
                  ? 'In Progress'
                  : 'Enrolled';
            return (
              <article
                key={item.id}
                className="ld-card"
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  {course?.thumbnail_url ? (
                    <div style={{ aspectRatio: '16 / 9', overflow: 'hidden', background: '#003d29' }}>
                      <img
                        src={course.thumbnail_url}
                        alt={item.course_title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        aspectRatio: '16 / 9',
                        background: 'linear-gradient(145deg, #004e35 0%, #00291b 100%)',
                        padding: 16,
                        display: 'flex',
                        alignItems: 'flex-end',
                        color: '#d5ee69',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {course?.category?.name || 'LearnDepth Academy'}
                    </div>
                  )}

                  <div style={{ padding: '16px 18px 12px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 8,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: item.status === 'completed' ? '#dcfce7' : '#e6f4ee',
                          color: '#046848',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        {item.status === 'completed' && <CheckCircle2 size={11} />}
                        {statusLabel}
                      </span>

                      {item.access_source && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: item.access_source === 'purchased' ? '#fef3c7' : '#f1f5f3',
                            color: item.access_source === 'purchased' ? '#b45309' : '#24362e',
                            textTransform: 'capitalize',
                          }}
                        >
                          {item.access_source === 'purchased' ? 'Purchased' : item.access_source}
                        </span>
                      )}
                      {item.certificate_eligible && (
                        <Link
                          to={getAppUrl('/certificates')}
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: '#d5ee69',
                            color: '#00291b',
                            textDecoration: 'none',
                          }}
                        >
                          Certificate Eligible →
                        </Link>
                      )}
                      {course?.duration && (
                        <span
                          style={{
                            fontSize: 11,
                            color: '#5b6b63',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Clock size={11} /> {course.duration}
                        </span>
                      )}
                    </div>

                    <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>{item.course_title}</h3>

                    <div
                      style={{
                        fontSize: 12,
                        color: '#5b6b63',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <Calendar size={12} /> Enrolled{' '}
                      {new Date(item.enrolled_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div style={{ padding: '12px 18px 16px', borderTop: '1px solid #f1f5f3' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      marginBottom: 5,
                      color: '#5b6b63',
                    }}
                  >
                    <span>
                      {item.last_lesson_title ? `Last: ${item.last_lesson_title}` : 'Course Progress'}
                    </span>
                    <strong style={{ color: '#046848' }}>{item.progress_percent || 0}%</strong>
                  </div>
                  <div
                    style={{
                      height: 6,
                      background: '#edf2ef',
                      borderRadius: 999,
                      overflow: 'hidden',
                      marginBottom: 12,
                    }}
                  >
                    <div
                      style={{
                        width: `${item.progress_percent || 0}%`,
                        height: '100%',
                        background: '#046848',
                      }}
                    />
                  </div>
                  <Link
                    to={getAppUrl(`/courses/${item.course_slug}/learn`)}
                    className="ld-primary-btn"
                    style={{ textDecoration: 'none', padding: '9px 14px', fontSize: 13 }}
                  >
                    {item.progress_percent > 0 ? 'Continue Learning' : 'Start Learning'}{' '}
                    <ArrowRight size={14} />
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
