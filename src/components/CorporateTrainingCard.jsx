import { Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import styles from './CourseDetailsSection.module.css';

export default function CorporateTrainingCard() {
  return (
    <div className={`${styles.sidebarCard} ${styles.businessCard}`}>
      <span className={styles.businessRibbon}>FOR BUSINESS</span>

      <div className={styles.businessHeader}>
        <Users size={18} strokeWidth={2.2} className={styles.businessIcon} aria-hidden="true" />
        <h3 className={styles.businessTitle}>Training 2 or more people?</h3>
      </div>

      <p className={styles.businessDesc}>
        Give your team practical technology skills with industry-oriented training from LearnDepth Academy.
      </p>

      <Link to="/hire-from-us" className={styles.businessBtn}>
        LearnDepth Corporate Training
      </Link>

      <p className={styles.businessFooter}>
        For a tailored solution,{' '}
        <Link to="/hire-from-us" className={styles.businessConsultLink}>
          book a consultation
        </Link>
        .
      </p>
    </div>
  );
}
