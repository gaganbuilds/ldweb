import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import CurriculumLesson from './CurriculumLesson';
import styles from './CourseCurriculumSection.module.css';

export default function CurriculumModule({
  moduleItem,
  defaultExpanded = true,
  onStartCourse
}) {
  const [isModuleOpen, setIsModuleOpen] = useState(defaultExpanded);
  const [showLessonDetails, setShowLessonDetails] = useState(true);

  return (
    <div className={styles.moduleCard}>
      <button
        type="button"
        className={styles.moduleHeaderBtn}
        onClick={() => setIsModuleOpen((prev) => !prev)}
        aria-expanded={isModuleOpen}
      >
        <div className={styles.moduleTitleGroup}>
          <span className={styles.moduleNumberBadge}>{moduleItem.number}</span>
          <h3 className={styles.moduleTitle}>{moduleItem.title}</h3>
        </div>
        {isModuleOpen ? (
          <ChevronUp size={18} strokeWidth={2.2} className={styles.moduleChevron} aria-hidden="true" />
        ) : (
          <ChevronDown size={18} strokeWidth={2.2} className={styles.moduleChevron} aria-hidden="true" />
        )}
      </button>

      {isModuleOpen && (
        <div className={styles.moduleBody}>
          <div className={styles.lessonsList}>
            {moduleItem.lessons.map((lesson, idx) => (
              <CurriculumLesson
                key={lesson.title || idx}
                lesson={lesson}
                showDetails={showLessonDetails}
              />
            ))}
          </div>

          <div className={styles.moduleFooter}>
            <button
              type="button"
              className={styles.detailsToggleBtn}
              onClick={() => setShowLessonDetails((prev) => !prev)}
              aria-expanded={showLessonDetails}
            >
              <span>{showLessonDetails ? 'Hide Details' : 'Show Details'}</span>
              {showLessonDetails ? (
                <ChevronUp size={15} strokeWidth={2.2} aria-hidden="true" />
              ) : (
                <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className={styles.exploreCourseBtn}
              onClick={onStartCourse}
            >
              Explore This Course
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
