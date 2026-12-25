import { Mail, ArrowRight, Award } from 'lucide-react';
import CertificatePreview from './CertificatePreview';
import styles from './CourseAccountCard.module.css';

export default function CourseAccountCard({ course, onStartCourse }) {
  return (
    <div className={styles.card}>
      <h2 className={styles.heading}>Create Your Free Account</h2>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={onStartCourse}
        >
          <span>Start Free</span>
          <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>

        <div className={styles.divider} role="separator">
          <span>or</span>
        </div>

        <button
          type="button"
          className={styles.emailBtn}
          onClick={onStartCourse}
        >
          <Mail size={16} strokeWidth={2} aria-hidden="true" />
          <span>Sign up with Email</span>
        </button>
      </div>

      <p className={styles.termsText}>
        By continuing, you accept our{' '}
        <a href="/terms" className={styles.termsLink}>Terms &amp; Conditions</a>{' '}
        and{' '}
        <a href="/privacy" className={styles.termsLink}>Privacy Policy</a>.
      </p>

      <div className={styles.certSection}>
        <div className={styles.certLabelRow}>
          <Award size={14} strokeWidth={2.2} className={styles.certIcon} aria-hidden="true" />
          <span>Sample Certificate Preview</span>
        </div>
        <CertificatePreview courseName={course.certificate.courseName} />
      </div>
    </div>
  );
}
