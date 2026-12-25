import {
  BarChart2,
  Clock,
  Star,
  Calendar,
  CheckCircle2,
  ArrowRight,
  BookOpen,
  Code2,
  Layers,
  Award,
  ChevronRight
} from 'lucide-react';
import Navbar from './Navbar';
import CourseAccountCard from './CourseAccountCard';
import styles from './CourseHero.module.css';

const HIGHLIGHT_ICONS = [BookOpen, Code2, Layers, Award];

export default function CourseHero({ course, onStartCourse }) {
  return (
    <div className={styles.emeraldHeroWrapper}>
      <div className={styles.gridOverlay} aria-hidden="true" />
      <Navbar variant="home" />

      <section className={styles.heroSection} aria-labelledby="course-hero-title">
        <div className={styles.heroContainer}>
          {/* Left Column */}
          <div className={styles.leftColumn}>
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
              <a href="/" className={styles.breadcrumbLink}>Home</a>
              <ChevronRight size={13} aria-hidden="true" />
              <a href="/courses" className={styles.breadcrumbLink}>Courses</a>
              <ChevronRight size={13} aria-hidden="true" />
              <span className={styles.breadcrumbCurrent}>{course.fullTitle}</span>
            </nav>

            <div className={styles.categoryBadge}>{course.categoryBadge}</div>

            <h1 id="course-hero-title" className={styles.title}>
              {course.titlePrefix}
              <span className={styles.titleHighlight}>{course.titleHighlight}</span>
              {course.titleSuffix}
            </h1>

            <div className={styles.metaRow}>
              {course.difficulty && (
                <span className={styles.metaItem}>
                  <BarChart2 size={15} strokeWidth={2.2} className={styles.metaIcon} aria-hidden="true" />
                  <span>{course.difficulty}</span>
                </span>
              )}

              {course.rating && course.reviewCount && (
                <span className={styles.metaItem}>
                  <Star size={14} fill="#FACC15" color="#FACC15" aria-hidden="true" />
                  <span>{course.rating} ({course.reviewCount} reviews)</span>
                </span>
              )}

              {course.lastUpdated && (
                <span className={styles.metaItem}>
                  <Calendar size={14} aria-hidden="true" />
                  <span>Updated {course.lastUpdated}</span>
                </span>
              )}

              {course.duration && (
                <span className={styles.metaItem}>
                  <Clock size={14} className={styles.metaIcon} aria-hidden="true" />
                  <span>{course.duration}</span>
                </span>
              )}
            </div>

            <p className={styles.description}>{course.description}</p>

            <ul className={styles.highlightsList}>
              {course.highlights.map((item, idx) => {
                const IconComp = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length] || CheckCircle2;
                return (
                  <li key={item} className={styles.highlightItem}>
                    <span className={styles.highlightIconWrap} aria-hidden="true">
                      <IconComp size={15} strokeWidth={2.2} />
                    </span>
                    <span>{item}</span>
                  </li>
                );
              })}
            </ul>

            <div className={styles.ctaRow}>
              <button
                type="button"
                className={styles.primaryCta}
                onClick={onStartCourse}
              >
                <span>Start Course for Free</span>
                <ArrowRight size={17} strokeWidth={2.3} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.techRow} aria-label="Technologies covered">
              {course.technologies.map((tech) => (
                <span key={tech} className={styles.techBadge}>
                  {tech}
                </span>
              ))}
              {course.mode && (
                <span className={styles.modeBadge}>
                  {course.mode}
                </span>
              )}
            </div>
          </div>

          {/* Right Column */}
          <div className={styles.rightColumn}>
            <CourseAccountCard course={course} onStartCourse={onStartCourse} />
          </div>
        </div>
      </section>
    </div>
  );
}
