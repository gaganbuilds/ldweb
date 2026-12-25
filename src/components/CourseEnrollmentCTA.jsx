import styles from './CourseDetailsSection.module.css';

export default function CourseEnrollmentCTA({ onStartCourse }) {
  return (
    <div className={styles.ctaStrip}>
      <p className={styles.ctaStripText}>Feels like what you want to learn?</p>
      <button
        type="button"
        className={styles.ctaStripBtn}
        onClick={onStartCourse}
      >
        Start Course for Free
      </button>
    </div>
  );
}
