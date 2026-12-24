import { ArrowRight } from 'lucide-react';
import styles from './CatalogMegaMenu.module.css';

export default function CatalogPromotionalBanner({ onNavigate }) {
  return (
    <div className={styles.rightPanel}>
      <div className={styles.promoBanner}>
        <div className={styles.promoGridOverlay} aria-hidden="true" />

        <div className={styles.promoContent}>
          <h3 className={styles.promoHeadline}>
            Upskill Today.
            <br />
            <span className={styles.promoHighlight}>Grow Tomorrow.</span>
          </h3>
          <div className={styles.promoUnderline} aria-hidden="true" />

          <p className={styles.promoSubtext}>
            Start your learning journey with LearnDepth Academy
          </p>

          <a
            href="/#career-paths-heading"
            className={styles.promoCta}
            onClick={() => onNavigate('/#career-paths-heading', false)}
          >
            <span>Explore Learning Paths</span>
            <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
