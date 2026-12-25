import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import styles from './CourseDetailsSection.module.css';

export default function CourseDescription({ introHeading, detailedDescription }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={styles.descriptionBlock}>
      <h2 className={styles.blockTitle}>Course Description</h2>
      {introHeading && <h3 className={styles.introSubheading}>{introHeading}</h3>}

      <p className={`${styles.descriptionText} ${expanded ? styles.descriptionExpanded : styles.descriptionClamped}`}>
        {detailedDescription}
      </p>

      <button
        type="button"
        className={styles.readMoreBtn}
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
      >
        <span>{expanded ? 'Read Less' : 'Read More'}</span>
        {expanded ? (
          <ChevronUp size={15} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
