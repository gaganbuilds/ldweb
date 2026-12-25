import { BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import styles from './CourseCurriculumSection.module.css';

export default function CourseResources({ resources = [] }) {
  if (!resources.length) return null;

  return (
    <div className={styles.sidebarCard}>
      <div className={styles.sidebarHeader}>
        <BookOpen size={16} strokeWidth={2.2} className={styles.sidebarIcon} aria-hidden="true" />
        <h3 className={styles.sidebarTitle}>Course Resources</h3>
      </div>

      <ul className={styles.resourcesList}>
        {resources.map((res) => (
          <li key={res.title} className={styles.resourceItem}>
            {res.href ? (
              <Link to={res.href} className={styles.resourceLink}>
                {res.title}
              </Link>
            ) : (
              <span className={styles.resourceTitleStatic}>{res.title}</span>
            )}
            {res.subtitle && (
              <span className={styles.resourceSubtitle}>{res.subtitle}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
