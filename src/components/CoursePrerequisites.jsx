import { GraduationCap } from 'lucide-react';
import styles from './CourseDetailsSection.module.css';

export default function CoursePrerequisites({ prerequisites }) {
  const displayText = prerequisites || 'There are no prerequisites for this course.';

  return (
    <div className={styles.prereqCard}>
      <p className={styles.prereqLabel}>PREREQUISITES</p>
      <div className={styles.prereqRow}>
        <span className={styles.prereqIconCircle} aria-hidden="true">
          <GraduationCap size={18} strokeWidth={2} />
        </span>
        <p className={styles.prereqText}>{displayText}</p>
      </div>
    </div>
  );
}
