import { FileText } from 'lucide-react';
import styles from './CourseCurriculumSection.module.css';

export default function CurriculumLesson({ lesson, showDetails }) {
  return (
    <div className={styles.lessonRow}>
      <div className={styles.lessonHeader}>
        <FileText size={16} strokeWidth={1.9} className={styles.lessonIcon} aria-hidden="true" />
        <span className={styles.lessonTitle}>{lesson.title}</span>
        {lesson.duration && (
          <span className={styles.lessonDuration}>{lesson.duration}</span>
        )}
      </div>

      {showDetails && lesson.description && (
        <p className={styles.lessonDescription}>{lesson.description}</p>
      )}
    </div>
  );
}
