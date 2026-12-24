import styles from './Hero.module.css';
import studentImage from '../assets/hero-student.png';

export default function HeroVisual() {
  return (
    <div className={styles.visualContainer}>
      {/* Upper-middle light floating pill */}
      <div className={`${styles.floatingPill} ${styles.pillTop}`}>
        <span className={styles.pillDotLight} aria-hidden="true" />
        <span>Live Mentorship &amp; Projects</span>
      </div>

      {/* Lower-right yellow/lime floating pill */}
      <div className={`${styles.floatingPill} ${styles.pillBottom}`}>
        <span className={styles.pillDotDark} aria-hidden="true" />
        <span>Industry Internships</span>
      </div>

      <div className={styles.imageWrapper}>
        <img
          src={studentImage}
          alt="LearnDepth Academy Student"
          className={styles.studentImage}
          fetchPriority="high"
        />
      </div>

      {/* Subtle yellow horizontal accent beneath the student */}
      <div className={styles.studentBaseline} aria-hidden="true" />
    </div>
  );
}
