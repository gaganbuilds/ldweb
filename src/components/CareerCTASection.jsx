import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import workplaceImg from '../assets/about_hero.jpg';
import styles from './CareerCTASection.module.css';

export default function CareerCTASection() {
  return (
    <section className={styles.section} aria-labelledby="career-opportunities-heading">
      <div className={styles.container}>
        <div className={styles.contentGrid}>
          {/* Left Side: Compact Career CTA */}
          <div className={styles.ctaCard}>
            <h2 id="career-opportunities-heading" className={styles.heading}>
              Ready to Take the Next Step in Your Career?
            </h2>
            <p className={styles.subtitle}>
              Explore career opportunities, discover exciting roles and take the next step towards building your professional future with LearnDepth.
            </p>
            <Link to="/careers" className={styles.ctaButton}>
              <span>View Open Positions</span>
              <ArrowRight size={15} strokeWidth={2.2} />
            </Link>
          </div>

          {/* Right Side: Compact Workplace Photograph */}
          <div className={styles.imageWrapper}>
            <img
              src={workplaceImg}
              alt="Professionals collaborating in a modern technology workplace"
              className={styles.workplaceImage}
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
