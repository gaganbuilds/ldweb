import { Check, Flag } from 'lucide-react';
import styles from './CourseDetailsSection.module.css';

export default function LearningOutcomes({ outcomes = [] }) {
  if (!outcomes.length) return null;

  return (
    <div className={styles.outcomesBlock}>
      <div className={styles.outcomesHeader}>
        <Flag size={18} strokeWidth={2.2} className={styles.outcomesHeaderIcon} aria-hidden="true" />
        <h2 className={styles.blockTitle}>What You&apos;ll Learn</h2>
      </div>

      <ul className={styles.outcomesList}>
        {outcomes.map((item, idx) => (
          <li key={idx} className={styles.outcomeItem}>
            <Check size={16} strokeWidth={2.5} className={styles.checkIcon} aria-hidden="true" />
            <span className={styles.outcomeText}>
              {item.verb && <strong className={styles.outcomeVerb}>{item.verb} </strong>}
              {item.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
