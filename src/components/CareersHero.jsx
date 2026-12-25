import { Link } from 'react-router-dom';
import Navbar from './Navbar';
import styles from './CareersHero.module.css';

export default function CareersHero() {
  const scrollToJobs = (e) => {
    const target = document.getElementById('open-positions');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className={styles.emeraldWrapper}>
      <div className={styles.gridOverlay} aria-hidden="true" />
      <Navbar variant="home" />
      <section className={styles.heroSection} aria-labelledby="careers-hero-heading">

      <div className={styles.container}>
        {/* Left Column */}
        <div className={styles.leftColumn}>
          <h1 id="careers-hero-heading" className={styles.heading}>
            Let&apos;s build something great together
          </h1>

          <p className={styles.description}>
            We&apos;re on a mission to bridge the gap between learning and industry by making practical technology skills and meaningful career opportunities accessible to everyone.
          </p>

          <div className={styles.ctaRow}>
            <a
              href="#open-positions"
              onClick={scrollToJobs}
              className={styles.primaryBtn}
            >
              Explore Careers
            </a>

            <Link to="/hire-from-us" className={styles.secondaryBtn}>
              Our Hiring Process
            </Link>
          </div>

          <a
            href="#open-positions"
            onClick={scrollToJobs}
            className={styles.supportingLink}
          >
            Want to become a part of LearnDepth?
          </a>
        </div>

        {/* Right Column: Overlapping Geometric Composition */}
        <div className={styles.rightColumn} aria-hidden="true">
          <div className={styles.geoStage}>
            <div className={styles.geoPurple} />
            <div className={styles.geoCyanLight} />
            <div className={styles.geoCyanDeep} />
          </div>
        </div>
      </div>

      {/* Bottom Seam Overlapping Rectangular Bars */}
      <div className={styles.bottomSeam} aria-hidden="true">
        <div className={styles.seamPink} />
        <div className={styles.seamDark} />
        <div className={styles.seamCream} />
      </div>
      </section>
    </div>
  );
}
