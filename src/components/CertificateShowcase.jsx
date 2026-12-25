import CertificatePreview from './CertificatePreview';
import styles from './CourseCurriculumSection.module.css';

export default function CertificateShowcase({ courseName, onEnroll }) {
  return (
    <div className={styles.certShowcaseCard}>
      <div className={styles.certPreviewCol}>
        <CertificatePreview courseName={courseName} />
      </div>

      <div className={styles.certInfoCol}>
        <h3 className={styles.certHeading}>Earn Your LearnDepth Certificate</h3>
        <p className={styles.certDescription}>
          Showcase the practical skills you gain through this course. Add your LearnDepth Academy certificate to your resume, LinkedIn profile and professional portfolio after successful completion.
        </p>
        <button
          type="button"
          className={styles.enrollBtn}
          onClick={onEnroll}
        >
          Enroll Now
        </button>
      </div>
    </div>
  );
}
