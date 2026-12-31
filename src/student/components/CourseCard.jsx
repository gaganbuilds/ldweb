import { Link } from 'react-router-dom';
import { BookOpen, Clock, Lock } from 'lucide-react';
import { getAppUrl } from '../../utils/platformUrls';

function LevelIndicator({ level }) {
  const normalized = String(level || '').toLowerCase();
  const activeBars =
    normalized.includes('adv') ? 3 : normalized.includes('inter') ? 2 : 1;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'flex-end',
        gap: 2,
        height: 12,
      }}
      aria-hidden="true"
    >
      {[1, 2, 3].map((bar) => (
        <span
          key={bar}
          style={{
            width: 3,
            height: bar === 1 ? 5 : bar === 2 ? 8 : 11,
            borderRadius: 1,
            background: bar <= activeBars ? '#046848' : '#cbd5e1',
          }}
        />
      ))}
    </span>
  );
}

export default function CourseCard({ course, enrollment = null }) {
  const courseHref = getAppUrl(`/courses/${course.slug}`);
  const learnHref = enrollment
    ? getAppUrl(
        `/courses/${course.slug}/learn${
          enrollment.last_lesson_id ? `?lesson=${enrollment.last_lesson_id}` : ''
        }`
      )
    : courseHref;

  const isEnrolled = Boolean(enrollment);
  const progress = enrollment?.progress_percent || 0;
  const hasInstructor = Boolean(course.instructor_name && course.instructor_name.trim());

  const renderFooterAction = () => {
    if (isEnrolled) {
      return (
        <Link to={learnHref} className="ld-card-btn-primary">
          Continue
        </Link>
      );
    }
    if (course.access_type === 'coming_soon') {
      return (
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: '#64748b',
            padding: '6px 12px',
            borderRadius: 7,
            background: '#f1f5f9',
          }}
        >
          Coming Soon
        </span>
      );
    }
    if (course.access_type === 'paid') {
      return (
        <Link to={courseHref} className="ld-card-btn-outline">
          Enquire
        </Link>
      );
    }
    if (course.access_type === 'membership') {
      return (
        <Link to={courseHref} className="ld-card-btn-outline">
          View Plan
        </Link>
      );
    }
    return (
      <Link to={courseHref} className="ld-card-btn-outline">
        Start
      </Link>
    );
  };

  return (
    <article className="ld-course-card-v2">
      <div className="ld-course-card-body">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 8,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#64748b',
            }}
          >
            COURSE
          </span>
          {course.access_type === 'paid' && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 600,
                color: '#92400e',
              }}
            >
              <Lock size={11} />
              {course.price !== null && course.price !== undefined
                ? `${course.currency || 'INR'} ${course.price}`
                : 'Paid'}
            </span>
          )}
        </div>

        <Link to={courseHref} style={{ textDecoration: 'none', color: 'inherit' }}>
          <h3
            style={{
              margin: '0 0 8px',
              fontSize: 16.5,
              fontWeight: 700,
              lineHeight: 1.35,
              color: '#05192d',
            }}
          >
            {course.title}
          </h3>
        </Link>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            marginBottom: 12,
            fontSize: 12.5,
            fontWeight: 500,
            color: '#475569',
          }}
        >
          <LevelIndicator level={course.difficulty_level} />
          <span>{course.difficulty_level || 'Beginner'}</span>
        </div>

        <p
          style={{
            margin: '0 0 18px',
            fontSize: 13.5,
            color: '#475569',
            lineHeight: 1.55,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            flex: 1,
          }}
        >
          {course.short_description}
        </p>

        {/* Instructor (when available) or neutral category/format metadata */}
        {hasInstructor ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 'auto' }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: '#05192d',
                color: '#d5ee69',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {course.instructor_name.trim().charAt(0).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#1e293b',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {course.instructor_name}
              </div>
              {course.category?.name && (
                <div style={{ fontSize: 11.5, color: '#64748b' }}>{course.category.name}</div>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 'auto',
              fontSize: 12,
              color: '#64748b',
            }}
          >
            {course.category?.name && <span>{course.category.name}</span>}
            {course.category?.name && course.course_format && <span>·</span>}
            {course.course_format && <span>{course.course_format}</span>}
          </div>
        )}
      </div>

      <div className="ld-course-card-foot">
        {isEnrolled ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
            <div
              style={{
                flex: 1,
                maxWidth: 110,
                height: 5,
                background: '#e2e8f0',
                borderRadius: 999,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${progress}%`,
                  height: '100%',
                  background: '#046848',
                  borderRadius: 999,
                }}
              />
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>{progress}%</span>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 12.5,
              color: '#475569',
              fontWeight: 500,
              minWidth: 0,
            }}
          >
            <span
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: '#f1f5f9',
                color: '#05192d',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {course.duration ? <Clock size={12} /> : <BookOpen size={12} />}
            </span>
            <span
              style={{
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {course.duration || course.course_format || 'Self-Paced'}
            </span>
          </div>
        )}

        {renderFooterAction()}
      </div>
    </article>
  );
}
