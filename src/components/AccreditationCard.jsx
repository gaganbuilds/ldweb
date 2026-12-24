import styles from './AccreditationCard.module.css';
import msmeLogo from '../assets/msme.png';
import isoLogo from '../assets/iso.png';

export default function AccreditationCard() {
  return (
    <aside className={styles.card} aria-labelledby="certifications-heading">
      <h3 id="certifications-heading" className={styles.heading}>
        Recognized &amp; Certified
      </h3>

      <div className={styles.entries}>
        <div className={styles.entry}>
          <div className={styles.logoBox}>
            <img
              src={msmeLogo}
              alt="MSME Logo"
              className={styles.logoImage}
              loading="lazy"
            />
          </div>
          <div className={styles.entryText}>
            <p className={styles.entryTitle}>Registered under MSME</p>
            <p className={styles.entrySubtitle}>Government of India</p>
          </div>
        </div>

        <div className={styles.divider} aria-hidden="true" />

        <div className={styles.entry}>
          <div className={styles.logoBox}>
            <img
              src={isoLogo}
              alt="ISO 9001:2015 Logo"
              className={styles.logoImage}
              loading="lazy"
            />
          </div>
          <div className={styles.entryText}>
            <p className={styles.entryTitle}>ISO 9001:2015 Certified</p>
            <p className={styles.entrySubtitle}>Assuring Quality Standards</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
