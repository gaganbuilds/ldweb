import { GraduationCap } from 'lucide-react';
import styles from './CourseCurriculumSection.module.css';

export default function CourseTopics({ topics = [] }) {
  if (!topics.length) return null;

  return (
    <div className={styles.sidebarCard}>
      <div className={styles.sidebarHeader}>
        <GraduationCap size={16} strokeWidth={2.2} className={styles.sidebarIcon} aria-hidden="true" />
        <h3 className={styles.sidebarTitle}>Topic</h3>
      </div>

      <div className={styles.topicsList}>
        {topics.map((topic) => (
          <span key={topic} className={styles.topicText}>
            {topic}
          </span>
        ))}
      </div>
    </div>
  );
}
