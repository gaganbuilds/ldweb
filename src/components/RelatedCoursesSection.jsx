import { Link } from 'react-router-dom';
import { BarChart2, Clock, ArrowRight } from 'lucide-react';
import { getRelatedCourses } from '../data/courseLandingData';
import styles from './RelatedCoursesSection.module.css';

export default function RelatedCoursesSection({ currentSlug }) {
  const relatedCourses = getRelatedCourses(currentSlug, 4);
  if (!relatedCourses.length) return null;

  return (
    <section className={styles.section} aria-labelledby="related-courses-heading">
      <div className={styles.gridOverlay} aria-hidden="true" />

      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>KEEP LEARNING</p>
          <h2 id="related-courses-heading" className={styles.heading}>
            Continue Your Learning Journey
          </h2>
          <p className={styles.subtitle}>
            Explore related courses and build your skills further.
          </p>
        </header>

        <div className={styles.cardsGrid}>
          {relatedCourses.map((course) => {
            const iconClass =
              course.proPlus?.thumbnailIconClass ||
              course.tools?.[0]?.deviconClass ||
              'devicon-python-plain';

            return (
              <Link
                key={course.slug}
                to={`/courses/${course.slug}`}
                className={styles.card}
              >
                <div className={styles.cardTop}>
                  <div className={styles.thumbBanner}>
                    <div className={styles.thumbGrid} aria-hidden="true" />
                    <span className={styles.categoryTag}>{course.breadcrumbCategory}</span>
                    <div className={styles.thumbIconWrap} aria-hidden="true">
                      <i className={`${iconClass} ${styles.thumbDevicon}`} />
                    </div>
                  </div>

                  <div className={styles.cardBody}>
                    <h3 className={styles.cardTitle}>{course.fullTitle}</h3>

                    <div className={styles.metaRow}>
                      {course.difficulty && (
                        <span className={styles.metaItem}>
                          <BarChart2 size={13} strokeWidth={2.2} className={styles.metaIcon} aria-hidden="true" />
                          <span>{course.difficulty}</span>
                        </span>
                      )}
                      {course.duration && (
                        <span className={styles.metaItem}>
                          <Clock size={13} strokeWidth={2.2} className={styles.metaIcon} aria-hidden="true" />
                          <span>{course.duration}</span>
                        </span>
                      )}
                    </div>

                    <p className={styles.cardDesc}>{course.description}</p>
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <span className={styles.viewCourseText}>
                    <span>View Course</span>
                    <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
